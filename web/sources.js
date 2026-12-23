// @ts-check
/* 0.9.1: how the outside services are doing. Every web request Saga makes is counted against the service it goes to:
   the last answer that worked, the last that didn't, and how many failed in a row. Settings › Data › Speed on this
   phone lists them. A service that failed 3 times in a row in the last 6 hours is "paused" for the jobs Saga runs by
   itself (streaming changes, the 4K check), so a broken site isn't asked again and again; what you start yourself
   still goes through. Kept on this phone only (localStorage "saga_sources"): it isn't data, and it isn't backed up. */
(function (root) {
  "use strict";
  /** @type {[string, RegExp][]} */
  const SOURCES = [
    ["IMDb", /(^|\.)imdb\.com$|media-imdb\.com$|media-amazon\.com$/],
    ["JustWatch", /justwatch\.com$/],
    ["blu-ray.com", /blu-ray\.com$/],
    ["UPCitemdb", /upcitemdb\.com$/],
    ["TMDB", /themoviedb\.org$|tmdb\.org$/],
    ["Trakt", /trakt\.tv$/],
    ["TVmaze", /tvmaze\.com$/],
    ["MyAnimeList (Jikan)", /jikan\.moe$/],
    ["Steam", /steampowered\.com$|steamcommunity\.com$/],
    ["HowLongToBeat", /howlongtobeat\.com$/],
    ["IsThereAnyDeal", /isthereanydeal\.com$/],
    ["Google Books", /googleapis\.com$/],
    ["Open Library", /openlibrary\.org$/],
    ["Wikipedia", /wikipedia\.org$|wikidata\.org$/],
    ["Release radar sheet", /docs\.google\.com$|googleusercontent\.com$/],
    ["Your website (Pi)", /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.local$|\.ts\.net$/],
  ];
  const STREAK = 3, PAUSE = 6 * 3600e3, KEY = "saga_sources";
  /** @type {Record<string, {ok: number, fail: number, lastOk: number, lastFail: number, streak: number, why: string, changedN?: number, changedAt?: number, changedWhy?: string, avgMs?: number, maxMs?: number}>} */
  let S = {};
  let loaded = false, saveT = 0;
  const store = () => { try { return root.localStorage || null; } catch (e) { return null; } };
  function load() { if (loaded) return; loaded = true; try { const ls = store(); S = JSON.parse((ls && ls.getItem(KEY)) || "{}") || {}; } catch (e) { S = {}; } }
  function save() { if (saveT) return; saveT = setTimeout(() => { saveT = 0; try { const ls = store(); if (ls) ls.setItem(KEY, JSON.stringify(S)); } catch (e) { /* full */ } }, 3000); }
  function sourceOf(url) {
    let host = ""; try { host = String(url).replace(/^[a-z]+:\/\//i, "").split(/[/?#:]/)[0].toLowerCase(); } catch (e) { return ""; }
    for (const [name, rx] of SOURCES) if (rx.test(host)) return name;
    return "";
  }
  // worked: an answer the service meant (2xx–4xx but 429); failed: nothing (timeout, no connection), 429 or 5xx
  const failed = r => !r || !r.status || r.status === 429 || r.status >= 500;
  function record(url, r, now = Date.now(), ms = 0) {
    const name = sourceOf(url); if (!name) return;
    load();
    const x = S[name] || (S[name] = { ok: 0, fail: 0, lastOk: 0, lastFail: 0, streak: 0, why: "" });
    // 0.9.3: how long answers take (average of the last ones, and the slowest)
    if (ms > 0) { x.avgMs = Math.round(x.avgMs ? x.avgMs * 0.8 + ms * 0.2 : ms); x.maxMs = Math.max(x.maxMs || 0, Math.round(ms)); }
    if (failed(r)) { x.fail++; x.lastFail = now; x.streak++; x.why = !r || !r.status ? String((r && r.error) || "no answer").replace(/^java\.\w+\.\w*\./, "").slice(0, 60) : `answered ${r.status}`; }
    else { x.ok++; x.lastOk = now; x.streak = 0; }
    save();
  }
  // 0.9.2: a parser that got a page it couldn't read says so (the site changed its pages). These answers came back
  // fine (200), so they don't break the failure streak: they have a count of their own, which only a page read
  // properly (parsed) resets. weight: how sure the parser is (a whole batch of unreadable pages counts as 3).
  const entry = name => S[name] || (S[name] = { ok: 0, fail: 0, lastOk: 0, lastFail: 0, streak: 0, why: "" });
  function broken(name, why, now = Date.now(), weight = 1) {
    load(); const x = entry(name);
    x.changedN = (x.changedN || 0) + weight; x.changedAt = now; x.changedWhy = String(why || "a page Saga couldn't read").slice(0, 80); save();
  }
  function parsed(name) { load(); const x = S[name]; if (x && x.changedN) { x.changedN = 0; save(); } }
  const changed = (x, now) => (x.changedN || 0) >= STREAK && now - (x.changedAt || 0) < PAUSE;
  // 0.9.3: you can end a pause (Speed on this phone › Try again)
  function reset(name) { load(); const x = S[name]; if (x) { x.streak = 0; x.changedN = 0; save(); } }
  function down(name, now = Date.now()) { load(); const x = S[name]; return !!x && ((x.streak >= STREAK && now - x.lastFail < PAUSE) || changed(x, now)); }
  function all() { load(); return Object.entries(S).map(([name, x]) => Object.assign({ name }, x)).sort((a, b) => (b.streak - a.streak) || (Math.max(b.lastOk, b.lastFail) - Math.max(a.lastOk, a.lastFail))); }
  const ago = (t, now) => { if (!t) return "never"; const m = Math.round((now - t) / 60000); return m < 2 ? "just now" : m < 120 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function stateOf(x, now) { return changed(x, now) ? "page changed: paused" : down(x.name, now) ? "paused" : x.streak ? `${x.streak} failed in a row` : x.changedN ? "a page it couldn't read" : "working"; }
  function html(now = Date.now()) {
    const l = all(); if (!l.length) return "";
    return `<h3 style="margin:4px 0 0;font-size:15px">Outside services</h3><table class="small" style="width:100%;border-collapse:collapse"><tr class="muted"><td>Service</td><td>Now</td><td>Last worked</td><td>Last failed</td></tr>${l.map(x => `<tr style="border-top:1px solid var(--line)"><td>${esc(x.name)}${x.avgMs ? `<br><span class="muted">${x.avgMs < 1000 ? `${x.avgMs} ms` : `${(x.avgMs / 1000).toFixed(1)} s`}, slowest ${(x.maxMs / 1000).toFixed(1)} s</span>` : ""}</td><td>${esc(stateOf(x, now))}${x.streak || x.changedN ? `<br><button class="btn quiet small" data-action="srcreset" data-v="${esc(x.name)}">Try again</button>` : ""}</td><td>${esc(ago(x.lastOk, now))}</td><td>${x.lastFail ? `${esc(ago(x.lastFail, now))}${x.why ? ` (${esc(x.why)})` : ""}` : "never"}${x.changedN ? `<br>${esc(x.changedWhy || "")}, ${esc(ago(x.changedAt, now))}` : ""}</td></tr>`).join("")}</table><p class="small muted" style="margin:2px 0 8px">After ${STREAK} failures in a row a service is paused for 6 hours for what Saga does by itself; what you start yourself still asks it. The same if 3 pages in a row come back in a shape Saga can't read (the site changed).</p>`;
  }
  function text(now = Date.now()) { const l = all(); return "Outside services:\n" + (l.length ? l.map(x => `${x.name}: ${stateOf(x, now)}, ok ${x.ok}, failed ${x.fail}, last worked ${ago(x.lastOk, now)}, last failed ${ago(x.lastFail, now)}${x.why ? ` (${x.why})` : ""}${x.changedN ? `; couldn't read: ${x.changedWhy} (${ago(x.changedAt, now)})` : ""}${x.avgMs ? `; answers in ${x.avgMs} ms on average, slowest ${x.maxMs} ms` : ""}`).join("\n") : "nothing yet"); }
  function clear() { load(); S = {}; try { const ls = store(); if (ls) ls.removeItem(KEY); } catch (e) { /* none */ } }
  const API = { SOURCES, sourceOf, record, broken, parsed, reset, down, all, html, text, clear, _reset: () => { S = {}; loaded = true; } };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else {
    root.SagaSources = API;
    const reg = () => { if (root.Kit && root.Kit.mods) root.Kit.mods.sources = { title: "", act: (a, el) => { if (a !== "srcreset") return false; reset(el.dataset.v); try { root.__app.render(); } catch (e) { /* none */ } return true; } }; else setTimeout(reg, 20); };
    reg();
  }
})(typeof window !== "undefined" ? window : this);
