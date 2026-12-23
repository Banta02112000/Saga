// @ts-check
/* 0.8.5–0.8.6: Tonight (what fits the time you have), goals, the Doctor Who queue, and exports for Letterboxd and other
   games sites. Uses the app through window.__app (lib, games, books, db…) and Kit. */
(function () {
  "use strict";
  const K = window.Kit, esc = K.esc;
  const A = () => window.__app;
  const fmt = n => Number(n || 0).toLocaleString("en-GB");
  const len = m => (!m ? "" : m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`);
  const today = () => new Date().toISOString().slice(0, 10);
  let tonight = null; // minutes picked
  let filling = false, filled = false; // 0.8.6: looking up the length of watchlist films that have none

  // ---- Tonight: what fits the time you have, one or two per kind. "Something else" sets these aside for 12 hours.
  const skipped = () => { try { const o = JSON.parse(A().db.get("tonight_skip", "{}")) || {}, now = Date.now(); for (const k in o) if (o[k] < now) delete o[k]; return o; } catch (e) { return {}; } };
  const lastWatched = it => Object.values(it.eps || {}).map(String).sort().pop() || "";
  // 0.9.3: an entry that comes after one you haven't seen or finished in its franchise (canon order for films, release
  // order for games, as What next uses) waits: Tonight doesn't offer a sequel before its prequel. Returns the title it
  // waits for, or "".
  function waitsFor(kind, x) {
    try {
      const a = A();
      if (kind === "film") {
        const st = (a.statusNow && a.statusNow()) || []; if (!x.imdb) return "";
        const me = st.find(c => c.imdb === x.imdb); if (!me || !me.franchise) return "";
        const key = c => String(c.date || c.year || "9999");
        const before = st.filter(c => c.franchise === me.franchise && c !== me && !c.have && key(c) < key(me) && !/series/i.test(c.medium || "") && key(c) <= new Date().toISOString().slice(0, 10));
        return before.length ? before.sort((p, q) => key(p).localeCompare(key(q)))[0].title : "";
      }
      if (kind === "game") {
        if (!x.franchise || x.story === false) return "";
        const f = String(x.franchise).toLowerCase(), d = x.date || "9999";
        const before = (a.games ? a.games.visible() : []).filter(g => g !== x && String(g.franchise || "").toLowerCase() === f && g.story !== false && (g.date || "9999") < d && g.status !== "done" && g.status !== "dropped");
        return before.length ? before.sort((p, q) => (p.date || "").localeCompare(q.date || ""))[0].title : "";
      }
    } catch (e) { /* no order known: it doesn't wait */ }
    return "";
  }
  // 0.9.3: what's on your shelf (a disc or cartridge you own), for the Owned filter and the badge on a pick
  const shelfOf = id => { try { if (window.SagaIndex) return window.SagaIndex.shelfOf(id).map(e => e.fmt); return window.SagaShelf ? window.SagaShelf.list().filter(e => e.ref && (e.ref.lib === id || e.ref.game === id)).map(e => e.fmt) : []; } catch (e) { return []; } };
  const badge = id => { const f = shelfOf(id); return f.length ? ` · on your shelf (${f.join(", ")})` : ""; }; // escaped with the rest of the line
  const tFilter = () => A().db.get("tonight_f", "");
  function tonightPicks(mins, skip = skipped()) {
    const a = A(), out = [], t = Date.now(), staleBefore = new Date(t - 120 * 864e5).toISOString().slice(0, 10), f = tFilter();
    // a filter: Owned (on your shelf, games you own), Streaming (on your services) or Rewatch (films you loved)
    const fits = it => (f === "owned" ? shelfOf(it.id).length > 0 : f === "streams" ? !!(a.streamsFor && a.streamsFor(it)) : true);
    // runs of episodes of the series you're watching, the one you watched last first; one you haven't touched in four
    // months only when nothing else fits
    const shows = (f === "rewatch" ? [] : a.lib.all()).filter(it => it.type === "show" && it.status === "watching" && !skip["s:" + it.id] && fits(it)).map(it => ({ it, tl: a.lib.timeLeft(it), last: lastWatched(it) })).filter(x => x.tl && x.tl.eps).sort((p, q) => q.last.localeCompare(p.last));
    const fresh = shows.filter(x => x.last >= staleBefore);
    for (const x of (fresh.length ? fresh : shows)) {
      const per = x.tl.mins ? Math.max(5, Math.round(x.tl.mins / x.tl.eps)) : +x.it.runtime || 45, n = Math.min(x.tl.eps, Math.floor((mins + 5) / per));
      if (n < 1) continue;
      const nx = a.lib.nextEp ? a.lib.nextEp(x.it) : null;
      out.push({ kind: "series", key: "s:" + x.it.id, title: x.it.title, img: x.it.poster, act: `data-action="libopen" data-id="${esc(x.it.id)}"`, why: `${n} episode${n === 1 ? "" : "s"}${nx && nx.s != null ? ` from S${nx.s} E${nx.e}` : ""} · ${len(n * per)}` });
      if (out.length >= 2) break;
    }
    // a film from your watchlist that fits, among the five waiting longest (a different one each day)
    const yearAgo = new Date(t - 365 * 864e5).toISOString().slice(0, 10);
    const films = a.lib.all().filter(it => it.type === "movie" && (f === "rewatch" ? it.status === "watched" && it.rating >= 8 && String((it.watches || []).slice(-1)[0] || "") < yearAgo : it.status === "watchlist" && !waitsFor("film", it)) && +it.runtime && +it.runtime <= mins + 10 && !skip["f:" + it.id] && (f === "rewatch" || fits(it))).sort((p, q) => (p.added || 0) - (q.added || 0));
    if (films.length) { const f = films[Math.floor((t / 864e5) % Math.min(films.length, 5))]; out.push({ kind: "film", key: "f:" + f.id, title: f.title, img: f.poster, act: `data-action="libopen" data-id="${esc(f.id)}"`, why: `${len(+f.runtime)}${f.year ? " · " + f.year : ""} · on your watchlist` }); }
    // the game you're playing (the one you played last), else one on your Next list, for a session
    if (a.games && mins >= 30 && f !== "streams" && f !== "rewatch") {
      const lastS = x => String((x.sessions || []).map(s => s.d).sort().pop() || "");
      const gOk = x => f !== "owned" || !!x.owned || shelfOf(x.id).length > 0;
      const g = a.games.visible().filter(x => x.status === "playing" && !skip["g:" + x.id] && gOk(x)).sort((p, q) => lastS(q).localeCompare(lastS(p)))[0] || a.games.visible().filter(x => x.next && x.status !== "done" && !skip["g:" + x.id] && !waitsFor("game", x))[Math.floor((t / 864e5) % 7)] || a.games.visible().find(x => x.next && x.status !== "done" && !skip["g:" + x.id] && !waitsFor("game", x));
      if (g) { const left = g.hours ? Math.max(0, Math.round(g.hours * 60 - (g.sessions || []).reduce((s, x) => s + (+x.mins || 0), 0))) : 0; out.push({ kind: "game", key: "g:" + g.id, title: g.title, img: g.cover, act: `data-action="gopen" data-id="${esc(g.id)}"`, why: `a ${len(mins)} session${left ? ` · about ${len(left)} to finish` : ""}${g.status !== "playing" ? " · on your Next list" : ""}` }); }
    }
    // the book you're reading
    if (a.books && f !== "streams" && f !== "rewatch") {
      const b = a.books.books.find(x => x.status === "reading" && !skip["b:" + x.id]);
      if (b) { const pages = Math.round(mins * 0.8); out.push({ kind: "book", key: "b:" + b.id, title: b.title, img: b.cover, act: `data-action="bopen" data-id="${esc(b.id)}"`, why: `about ${pages} pages${b.pages ? ` · ${Math.max(0, b.pages - (b.currentPage || 0))} left` : ""}` }); }
    }
    for (const p of out) if (p.kind === "film" || p.kind === "series" || p.kind === "game") p.why += badge(p.key.slice(2));
    return out;
  }
  // watchlist films with no length (IMDb lists don't give one): ask TMDB for up to 15, the ones waiting longest first
  async function fillRuntimes() {
    const a = A(); if (filling || filled || !a.libDetails) return; filling = true;
    try {
      const l = a.lib.all().filter(it => it.type === "movie" && it.status === "watchlist" && !+it.runtime && !it.noRuntime).sort((p, q) => (p.added || 0) - (q.added || 0)).slice(0, 15);
      let n = 0; for (const it of l) { try { if (await a.libDetails(it)) n++; } catch (e) { /* the next one */ } if (!+it.runtime) it.noRuntime = Date.now(); }
      if (l.length && a.libSave) a.libSave();
      filled = !n || l.length < 15;
    } finally { filling = false; if (tonight) a.render(); }
  }
  function tonightHtml() {
    const a = A(), chips = [[30, "30 min"], [60, "1 h"], [120, "2 h"], [180, "3 h+"]].map(([m, l]) => `<button class="chip" data-action="xtonight" data-v="${m}" aria-pressed="${tonight === m}">${l}</button>`).join("");
    const picks = tonight ? tonightPicks(tonight) : [];
    const fchips = tonight ? `<div class="chips" style="margin:0 0 8px">${[["", "Anything"], ["owned", "Owned"], ["streams", "On my services"], ["rewatch", "Rewatch"]].map(([v, l]) => `<button class="chip" data-action="xtonightf" data-v="${v}" aria-pressed="${tFilter() === v}">${l}</button>`).join("")}</div>` : "";
    const noLen = tonight && a.lib.all().some(it => it.type === "movie" && it.status === "watchlist" && !+it.runtime && !it.noRuntime);
    if (noLen && !filled) setTimeout(fillRuntimes, 0);
    return `<section>${K.head("Tonight", tonight && picks.length ? `<button class="btn quiet small" data-action="xtonightskip">Something else</button>` : "")}<p class="small muted" style="margin:-4px 0 8px">How much time do you have? <a href="#" data-action="xtime">Where your time goes</a></p><div class="chips">${chips}</div>${fchips}
      ${tonight ? (picks.length ? K.rail(picks.map(p => K.tile({ title: p.title, img: p.img || "", kind: p.kind === "series" ? "show" : p.kind === "film" ? "movie" : p.kind, attrs: p.act }, p.title, esc(p.why)))) : `<p class="small muted">Nothing on your lists fits ${len(tonight)}.</p>`)
        + (noLen && filling ? `<p class="small muted" style="margin:6px 0 0">Looking up how long your watchlist films are…</p>` : "") : ""}</section>`;
  }

  // ---- goals: { id, kind: films|episodes|games|books|multiverse|series, n, year, mv, id2, by }
  const goals = () => { try { return JSON.parse(A().db.get("goals", "[]")) || []; } catch (e) { return []; } };
  const setGoals = l => { A().db.set("goals", JSON.stringify(l)); };
  function progressOf(gl) {
    const a = A(), y = +gl.year || new Date().getFullYear();
    if (["films", "episodes", "games", "books"].includes(gl.kind)) { const c = a.yearCounts(y); return { done: c[gl.kind] || 0, total: +gl.n || 1 }; }
    if (gl.kind === "multiverse") { const m = a.games.multiverses("date").find(x => x.name === gl.mv); return m ? { done: m.done, total: m.total } : { done: 0, total: 0, gone: true }; }
    if (gl.kind === "series") { const it = a.lib.get(gl.id2); const tl = it && a.lib.timeLeft(it); const all = it && it.epl ? it.epl.filter(x => x[0] > 0).length : 0; return it ? { done: Math.max(0, all - (tl ? tl.eps : 0)), total: all || 1 } : { done: 0, total: 0, gone: true }; }
    return { done: 0, total: 1 };
  }
  const goalName = gl => gl.kind === "multiverse" ? `Finish ${gl.mv}` : gl.kind === "series" ? `Finish ${gl.title || "a series"}` : `${gl.n} ${gl.kind} in ${gl.year}`;
  function paceOf(gl, p) {
    const end = (gl.by ? new Date(gl.by) : new Date(`${gl.year || new Date().getFullYear()}-12-31`)).getTime(), start = (gl.from ? new Date(gl.from) : new Date(`${gl.year || new Date().getFullYear()}-01-01`)).getTime();
    const share = Math.min(1, Math.max(0, (Date.now() - start) / Math.max(1, end - start))), want = Math.round(p.total * share), days = Math.ceil((end - Date.now()) / 864e5);
    if (p.done >= p.total) return "done";
    return `${p.done >= want ? "on track" : `${want - p.done} behind`}${days > 0 ? ` · ${days} days left` : " · past its date"}`;
  }
  function goalsHtml() {
    const l = goals();
    if (!l.length) return `<section class="row"><button class="btn quiet small" data-action="xgoaladd">Set a goal for ${new Date().getFullYear()}…</button></section>`;
    // 0.8.6: what the weekly reminder says (the background check can't count your year itself): kept when Home draws
    const db = A().db, rem = db.get("goal_remind", "1") === "1";
    try { const sum = JSON.stringify(l.map(gl => { const p = progressOf(gl); return { name: goalName(gl), done: p.done, total: p.total, pace: p.gone ? "" : paceOf(gl, p) }; })); if (sum !== db.get("goals_cache", "")) db.set("goals_cache", sum); } catch (e) { /* next time */ }
    return `<section>${K.head("Goals", `<button class="btn quiet small" data-action="xgoalremind" aria-pressed="${rem}" title="A notification on Sunday evenings with how your goals are going">${rem ? "Weekly reminder on" : "Weekly reminder off"}</button><button class="btn quiet small" data-action="xgoaladd">Add</button>`)}<div class="listcard">${l.map(gl => { const p = progressOf(gl), pct = p.total ? Math.min(100, Math.round(100 * p.done / p.total)) : 0;
      return `<div class="item" style="display:block"><div class="row"><b class="grow">${esc(goalName(gl))}</b><span class="small">${fmt(p.done)}/${fmt(p.total)}</span><button class="iconbtn" data-action="xgoaldel" data-id="${esc(gl.id)}" aria-label="Remove goal">×</button></div>
        <div class="mvbar" style="position:static;margin:6px 0 4px;height:6px;border-radius:3px;background:var(--raised)"><i style="display:block;height:100%;border-radius:3px;width:${pct}%;background:var(--action)"></i></div><div class="small muted">${p.gone ? "no longer in your lists" : esc(paceOf(gl, p))}</div></div>`; }).join("")}</div></section>`;
  }
  function goalSheet() {
    const a = A(), mvs = a.games ? a.games.multiverses("size").filter(m => !m.standalone) : [], shows = a.lib.all().filter(it => it.type === "show" && it.status === "watching");
    return `<div class="kicker">New goal</div><h2 style="margin:4px 0 10px">What do you want to get done?</h2>
      <label class="field"><span>Kind</span><select id="xgK"><option value="books">Books read this year</option><option value="films">Films watched this year</option><option value="episodes">Episodes watched this year</option><option value="games">Games finished this year</option>${mvs.length ? `<option value="multiverse">Finish a games multiverse</option>` : ""}${shows.length ? `<option value="series">Finish a series</option>` : ""}</select></label>
      <label class="field"><span>How many (for a count)</span><input id="xgN" type="number" min="1" value="12"></label>
      ${mvs.length ? `<label class="field"><span>Multiverse (for Finish a multiverse)</span><input id="xgM" list="xgML" autocomplete="off"></label><datalist id="xgML">${mvs.map(m => `<option value="${esc(m.name)}">`).join("")}</datalist>` : ""}
      ${shows.length ? `<label class="field"><span>Series (for Finish a series)</span><select id="xgS">${shows.map(it => `<option value="${esc(it.id)}">${esc(it.title)}</option>`).join("")}</select></label>` : ""}
      <label class="field"><span>By (optional; otherwise the end of the year)</span><input id="xgB" type="date"></label>
      <button class="btn block" data-action="xgoalsave">Add the goal</button>`;
  }

  // ---- Doctor Who: the next stories that aren't TV (audio, comics, short stories…), in timeline order
  function dwHtml() {
    const T = K.mods && K.mods.timeline, a = A();
    if (!T || !T.queue || (T.started && !T.started()) || !a.secOn || !a.secOn("timeline") || !window.DW_DATA) return "";
    const q = T.queue(10, ["audio", "comic", "short", "novel", "webcast", "video", "poem"]);
    if (!q.length) return "";
    return `<section>${K.head("Doctor Who: next 10 beyond TV", `<button class="btn quiet small" data-action="go" data-sec="timeline">Timeline</button>`)}<div class="listcard">${q.map((x, i) => `<div class="item" data-action="tlopen" data-k="${esc(x.k)}" role="button"><span class="small muted" style="width:22px">${i + 1}</span><div class="grow" style="min-width:0"><b class="ell">${esc(x.title)}</b><div class="small muted">${esc(x.type)} · ${esc(x.era)}</div></div></div>`).join("")}</div></section>`;
  }

  // ---- 0.9.0: your watchlist on your streaming services (the "streamwatch" job after a sync): leaving soon first,
  // then what arrived and what left in the last two weeks
  function streamHtml(now = Date.now()) {
    let ev = []; try { ev = JSON.parse(A().db.get("sw_events", "[]")) || []; } catch (e) { ev = []; }
    const day = new Date(now).toISOString().slice(0, 10), seenK = new Set();
    ev = ev.filter(e => (e.kind === "leaving" ? e.until >= day : now - e.at < 14 * 864e5) && A().lib.get(e.id) && A().lib.get(e.id).status === "watchlist")
      .filter(e => { const k = e.kind + e.id + e.svc; if (seenK.has(k)) return false; seenK.add(k); return true; })
      .sort((a, b) => (a.kind === "leaving" ? 0 : 1) - (b.kind === "leaving" ? 0 : 1) || (a.kind === "leaving" ? a.until.localeCompare(b.until) : b.at - a.at)).slice(0, 8);
    if (!ev.length) return "";
    const fmtD = d => new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    const what = e => e.kind === "leaving" ? `Leaves ${e.svc} on ${fmtD(e.until)}` : e.kind === "arrived" ? `Now on ${e.svc}` : `Left ${e.svc}`;
    return `<section>${K.head("Your watchlist on your services")}<div class="listcard">${ev.map(e => { const it = A().lib.get(e.id);
      return `<div class="item" data-action="libopen" data-id="${esc(e.id)}" role="button"><img class="thumb" loading="lazy" src="${esc(it.poster || "")}" alt="" data-fb="ph"><div class="grow" style="min-width:0"><b class="ell">${esc(e.title)}</b><div class="small ${e.kind === "leaving" ? "" : "muted"}">${esc(what(e))}</div></div></div>`; }).join("")}</div></section>`;
  }

  // ---- 0.9.0: where your time goes, all time: watching, playing, reading; per month (the last 24) and per universe;
  // and how long what's waiting would take at your pace of the last 90 days
  const H = m => { m = Math.round(m || 0); if (m < 60) return `${m} min`; const h = m / 60; return h >= 100 ? `${fmt(Math.round(h))} h` : `${Math.round(h * 10) / 10} h`; };
  const span = d => !isFinite(d) || d <= 0 ? "" : d < 1.5 ? "about a day" : d < 60 ? `about ${Math.round(d)} days` : d < 730 ? `about ${Math.round(d / 30)} months` : `about ${Math.round(d / 36.5) / 10} years`;
  // 0.9.1: your reading speed, minutes a page (Saga can't time your reading: book logs have pages and days, not minutes)
  const MPP = [1, 1.5, 2, 2.5, 3, 4];
  const mppSet = () => { const v = +(A().db.get("read_mpp", "1.5")); return v >= 0.3 && v <= 10 ? v : 1.5; };
  // 0.9.2: measured from timed reading once there are 3 sessions (books-ui.js timer), otherwise the speed you picked
  const measured = (kind = "prose") => { try { return window.BooksCore && A().books ? window.BooksCore.minPerPage(A().books.books, null, kind) : null; } catch (e) { return null; } };
  // a reading event's own speed: manga's when it's a manga and measured, otherwise the prose one (0.9.3)
  const perPageOf = () => { const B = window.BooksCore, m = measured("manga"), books = new Map(((A().books || {}).books || []).map(b => [b.id, b])); return e => { const b = books.get(e.id) || books.get(String(e.key || "").replace(/^book:/, "")); return b && B && B.isManga(b) && m ? m.mpp : 0; }; };
  const mpp = () => { const m = measured(); return m ? m.mpp : mppSet(); };
  function timeData(now = Date.now()) {
    const a = A(), Act = window.Activity, ev = a.activity(), perPage = mpp();
    // universe of a film or series: its canon franchise (by IMDb id); of a game: its multiverse
    const fr = new Map(); for (const c of a.statusNow() || []) if (c.imdb && c.franchise) fr.set(c.imdb, c.franchise);
    const uni = e => { if (e.app === "watch") { const it = a.lib.get(e.id); return it && it.imdb ? fr.get(it.imdb) || "" : ""; } if (e.app === "games" && a.games) { const g = a.games.get(e.id); return g ? g.multiverse || g.franchise || "" : ""; } return ""; };
    const ppOf = perPageOf(), h = Act.hours(ev, { universeOf: uni, minPerPage: perPage, perPageOf: ppOf });
    // waiting: your watchlist films and the rest of the series you're watching; backlog games; books you want to read
    const wl = a.lib.all().filter(it => it.status === "watchlist" || it.status === "watching");
    let watchLeft = 0, unknown = 0; for (const it of wl) { if (it.type === "movie") { if (+it.runtime) watchLeft += +it.runtime; else unknown++; } else { const tl = a.lib.timeLeft(it); if (tl && tl.mins) watchLeft += tl.mins; else if (tl && tl.eps) watchLeft += tl.eps * (+it.runtime || 45); } }
    const gAll = a.games ? a.games.visible().filter(g => ["backlog", "playing", "paused"].includes(g.status)) : [], gb = gAll.filter(g => g.hours > 0);
    const playLeft = gb.reduce((s, g) => s + Math.max(0, g.hours * 60 - ((window.GamesCore && window.GamesCore.timePlayed ? window.GamesCore.timePlayed(g).mins : 0) || 0)), 0);
    const want0 = a.books ? a.books.books.filter(b => b.status === "want" || b.status === "reading") : [], want = want0.filter(b => b.pages);
    const readLeft = want.reduce((s, b) => s + Math.max(0, (b.pages || 0) - (b.currentPage || 0)), 0) * perPage;
    const pace = k => Act.pace(ev, k, now, 90, k === "read" ? (e => ppOf(e) || perPage) : perPage);
    return { h, left: [["watch", "Watching", watchLeft, pace("watch"), `${fmt(wl.length)} films and series${unknown ? ` (${unknown} films without a length left out)` : ""}`], ["play", "Playing", playLeft, pace("play"), `${fmt(gb.length)} games with a time to beat${gAll.length > gb.length ? ` (${fmt(gAll.length - gb.length)} without one left out)` : ""}`], ["read", "Reading", readLeft, pace("read"), `${fmt(want.length)} books${want0.length > want.length ? ` (${fmt(want0.length - want.length)} without a page count left out)` : ""}`]] };
  }
  function timeHtml() {
    const { h, left } = timeData(), t = h.tot, all = t.watch + t.play + t.read;
    if (!all) return `<div class="kicker">Time spent</div><p class="muted">Nothing dated yet: watch, play or read something and it adds up here.</p>`;
    // the last 24 months as stacked bars (hours): watching, playing, reading
    const now = new Date(), ms = []; for (let i = 23; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 15); ms.push(d.toISOString().slice(0, 7)); }
    const by = new Map(h.months.map(x => [x.m, x])), rows = ms.map(m => by.get(m) || { m, watch: 0, play: 0, read: 0 });
    const max = Math.max(60, ...rows.map(r => r.watch + r.play + r.read)), W = 24 * 14, Hh = 120, col = { watch: "var(--action)", play: "#c9822b", read: "#4f9d69" };
    const bars = rows.map((r, i) => { let y = Hh; return ["watch", "play", "read"].map(k => { const hh = Math.round(r[k] / max * Hh); y -= hh; return hh ? `<rect x="${i * 14 + 2}" y="${y}" width="10" height="${hh}" rx="2" fill="${col[k]}"><title>${r.m}: ${k === "watch" ? "watching" : k === "play" ? "playing" : "reading"} ${H(r[k])}</title></rect>` : ""; }).join(""); }).join("");
    const lab = rows.map((r, i) => r.m.endsWith("-01") || i === 0 ? `<text x="${i * 14 + 2}" y="${Hh + 12}" font-size="9" fill="currentColor" opacity=".6">${r.m.slice(0, 4)}</text>` : "").join("");
    const key = [["watch", "Watching"], ["play", "Playing"], ["read", "Reading"]].map(([k, l]) => `<span class="small" style="margin-right:10px"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${col[k]};margin-right:4px"></i>${l}</span>`).join("");
    const uni = h.universes.slice(0, 10);
    return `<div class="kicker">Time spent</div><h2 style="margin:4px 0 2px">${H(all)} since ${esc(new Date(t.first + "T12:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" }))}</h2>
      <p class="small muted" style="margin:0 0 10px">Watching ${H(t.watch)} (${fmt(t.films)} films, ${fmt(t.episodes)} episodes) · playing ${H(t.play)} · reading about ${H(t.read)}</p>
      <h4 style="margin:10px 0 4px">The last 24 months</h4><div>${key}</div>
      <svg viewBox="0 0 ${W} ${Hh + 16}" style="width:100%;height:auto;display:block;margin:4px 0 10px" role="img" aria-label="Hours a month, last 24 months">${bars}${lab}</svg>
      ${uni.length ? `<h4 style="margin:10px 0 4px">Universes you spent most time in</h4><div class="listcard">${uni.map(u => `<div class="item"><div class="grow" style="min-width:0"><b class="ell">${esc(u.name)}</b><div class="small muted">${[u.watch ? `watching ${H(u.watch)}` : "", u.play ? `playing ${H(u.play)}` : "", u.read ? `reading ${H(u.read)}` : ""].filter(Boolean).join(" · ")}</div></div><b class="small">${H(u.all)}</b></div>`).join("")}</div>` : ""}
      <h4 style="margin:12px 0 4px">What's waiting, at your pace</h4><div class="listcard">${left.map(([k, l, m, p, what]) => `<div class="item"><div class="grow" style="min-width:0"><b>${l}: ${H(m)}</b><div class="small muted">${esc(what)}${p > 0 ? ` · you average ${H(p)} a day` : ""}</div></div><span class="small">${m ? (p > 0 ? esc(span(m / p)) : "no pace yet") : "nothing waiting"}</span></div>`).join("")}</div>
      <p class="small muted" style="margin:8px 0 0">Pace: the last 90 days. Playing counts logged sessions (a game finished without sessions counts its time to beat). Reading is estimated from pages at your speed:</p>
      ${measured() ? `<p class="small" style="margin:4px 0 0"><b>${measured().mpp} min a page</b>, measured from ${measured().sessions} timed reading sessions${measured("manga") ? `; manga <b>${measured("manga").mpp} min a page</b> (${measured("manga").sessions} sessions)` : ""}.</p>` : `<div class="chips" style="margin-top:4px">${MPP.map(v => `<button class="chip" data-action="xmpp" data-v="${v}" aria-pressed="${v === mppSet()}">${v} min a page</button>`).join("")}</div>
      <p class="small muted" style="margin:4px 0 0">Or time your reading on a book's page: after 3 sessions Saga uses your real speed.</p>`}
      <p class="small muted" style="margin:4px 0 0">The days left don't depend on it: they come from the pages a day you've read lately.</p>`;
  }

  // ---- exports
  const csvCell = v => { const x = v == null ? "" : String(v); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
  const csv = rows => rows.map(r => r.map(csvCell).join(",")).join("\n") + "\n";
  // Letterboxd's import: Title, Year, imdbID, WatchedDate, Rating (0.5–5), Rewatch. One row per watch with its date.
  function letterboxdCsv() {
    const rows = [["Title", "Year", "imdbID", "WatchedDate", "Rating", "Rewatch"]];
    for (const it of A().lib.all()) {
      if (it.type !== "movie" || it.status !== "watched") continue;
      const r = it.rating ? Math.max(0.5, Math.round(it.rating) / 2) : "";
      const ws = (it.watches || []).filter(Boolean).map(d => typeof d === "number" ? new Date(d).toISOString().slice(0, 10) : String(d).slice(0, 10)).sort();
      if (!ws.length) rows.push([it.title, it.year || "", it.imdb || "", "", r, ""]);
      ws.forEach((d, i) => rows.push([it.title, it.year || "", it.imdb || "", d, i === ws.length - 1 ? r : "", i ? "Yes" : ""]));
    }
    return { text: csv(rows), n: rows.length - 1 };
  }
  // games: a plain CSV most sites and spreadsheets read (Backloggd, HowLongToBeat, a sheet)
  function gamesCsv() {
    const rows = [["Title", "Platform", "Release Date", "Status", "Rating (1-10)", "Finished", "Hours", "Series", "Multiverse", "Versions"]];
    const st = { done: "Completed", playing: "Playing", paused: "On hold", backlog: "Backlog", wishlist: "Wishlist", dropped: "Abandoned" };
    for (const g of A().games.visible()) rows.push([g.title, g.platform || "", g.date || "", st[g.status] || g.status, g.rating || "", (g.plays || []).slice().sort().pop() || "", g.hours || "", g.franchise || "", g.multiverse || "", (g.versions || []).map(v => `${v.title} (${String(v.date || "").slice(0, 4)})`).join("; ")]);
    return { text: csv(rows), n: rows.length - 1 };
  }
  function exportHtml() {
    return `<section class="stack"><h2>Export to other sites</h2>
      <p class="small muted" style="margin:0">Files other sites import. Letterboxd: Settings › Import & Export › Import your data, pick the file. Games: a CSV with title, platform, status, rating, finished date and hours, for Backloggd, HowLongToBeat or a spreadsheet.</p>
      <div class="row wrap"><button class="btn small" data-action="xexport" data-v="letterboxd">Films for Letterboxd (.csv)</button><button class="btn small" data-action="xexport" data-v="games">Games (.csv)</button></div></section>`;
  }

  function act(a, el) {
    const app = A();
    switch (a) {
      case "xtime": window.Saga.sheet(timeHtml()); return true;
      case "xtonightf": A().db.set("tonight_f", el.dataset.v || ""); A().render(); return true;
      case "rateopen": { const app = el.dataset.app, id = el.dataset.id; if (app === "games") { window.Saga.go("games"); K.mods.games.open(id); } else if (app === "books") { window.Saga.go("books"); K.mods.books.open(id); } else { const bt = document.createElement("button"); bt.dataset.action = "libopen"; bt.dataset.id = id; bt.hidden = true; document.body.appendChild(bt); bt.click(); bt.remove(); } return true; }
      case "rateskip": { const a = A(); let k = {}; try { k = JSON.parse(a.db.get("rate_skip", "{}")) || {}; } catch (e) { k = {}; } k[el.dataset.k] = Date.now(); a.db.set("rate_skip", JSON.stringify(k)); a.render(); return true; }
      case "stalelater": A().db.set("stale_at", String(Date.now())); A().render(); return true;
      case "stalest": staleSet(el.dataset.k, el.dataset.v); K.toast(el.dataset.v === "drop" ? "Dropped" : "Paused"); A().render(); return true;
      case "stalekeep": { const a = A(); let k = {}; try { k = JSON.parse(a.db.get("stale_keep", "{}")) || {}; } catch (e) { k = {}; } k[el.dataset.k] = Date.now(); a.db.set("stale_keep", JSON.stringify(k)); a.render(); return true; }
      case "xmpp": A().db.set("read_mpp", String(+el.dataset.v || 1.5)); window.Saga.sheet(timeHtml()); return true;
      case "xtonight": tonight = tonight === +el.dataset.v ? null : +el.dataset.v; app.render(); return true;
      case "xtonightskip": { const o = skipped(), until = Date.now() + 12 * 3600e3; for (const p of tonightPicks(tonight || 60)) o[p.key] = until; app.db.set("tonight_skip", JSON.stringify(o)); app.render(); return true; }
      case "xgoalremind": { app.db.set("goal_remind", app.db.get("goal_remind", "1") === "1" ? "0" : "1"); app.render(); return true; }
      case "xgoaladd": window.Saga.sheet(goalSheet()); return true;
      case "xgoalsave": {
        const v = id => (document.getElementById(id) || {}).value || "";
        const kind = v("xgK"), gl = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind, year: new Date().getFullYear(), from: today() };
        if (["films", "episodes", "games", "books"].includes(kind)) { gl.n = Math.max(1, +v("xgN") || 1); gl.from = `${gl.year}-01-01`; }
        if (kind === "multiverse") { gl.mv = v("xgM").trim(); if (!gl.mv) { K.toast("Pick a multiverse"); return true; } }
        if (kind === "series") { gl.id2 = v("xgS"); const it = app.lib.get(gl.id2); gl.title = it ? it.title : ""; }
        if (v("xgB")) gl.by = v("xgB");
        setGoals(goals().concat([gl])); window.Saga.close(); app.render(); K.toast("Goal added: on Home"); return true;
      }
      case "xgoaldel": { if (!K.confirmTap(el, "Remove?")) return true; setGoals(goals().filter(g => g.id !== el.dataset.id)); if (!goals().length) app.db.set("goals_cache", "[]"); app.render(); return true; }
      case "xexport": {
        const r = el.dataset.v === "letterboxd" ? letterboxdCsv() : gamesCsv();
        if (!r.n) { K.toast("Nothing to export"); return true; }
        app.Native.saveAs(el.dataset.v === "letterboxd" ? "saga-letterboxd.csv" : "saga-games.csv", r.text).then(ok => K.toast(ok ? `${fmt(r.n)} rows saved` : "Not saved"));
        return true;
      }
    }
    return false;
  }
  // ---- 0.9.3: once a month, what you're watching, playing or reading but haven't touched in 60 days, with Pause, Drop or
  // Keep (kept ones are left alone for 90 days). "Not now" waits a month.
  const DAY = 864e5;
  const tms = d => { if (!d) return 0; if (typeof d === "number") return d; const t = Date.parse(String(d).slice(0, 10)); return isNaN(t) ? 0 : t; };
  // the last thing you did with it; when it was added only if there's nothing else (an import is not activity)
  const lastOr = (times, added) => { const t = times.filter(Boolean); return t.length ? Math.max(...t) : tms(added); };
  function staleList(now = Date.now()) {
    const a = A(), keep = (() => { try { return JSON.parse(a.db.get("stale_keep", "{}")) || {}; } catch (e) { return {}; } })(), out = [];
    const add = (key, app, id, title, what, last) => { if (!last || now - last < 60 * DAY || (keep[key] && now - keep[key] < 90 * DAY)) return; out.push({ key, app, id, title, what, days: Math.round((now - last) / DAY) }); };
    for (const it of (a.lib && a.lib.all ? a.lib.all() : [])) if (it.status === "watching") add("lib:" + it.id, "watch", it.id, it.title, "Watching", lastOr(Object.values(it.eps || {}).map(tms), it.added));
    for (const g of (a.games && a.games.games ? a.games.games : [])) if (g.status === "playing" && !g.hidden) add("game:" + g.id, "games", g.id, g.title, "Playing", lastOr((g.sessions || []).map(x => tms(x.d)).concat((g.plays || []).map(tms)), g.added));
    for (const b of (a.books && a.books.books ? a.books.books : [])) if (b.status === "reading") add("book:" + b.id, "books", b.id, b.title, "Reading", lastOr((b.log || []).map(x => tms(x.t)), b.started));
    return out.sort((p, q) => q.days - p.days);
  }
  function staleHtml(now = Date.now()) {
    const a = A(); if (now - (+a.db.get("stale_at", "0") || 0) < 30 * DAY) return "";
    const l = staleList(now); if (!l.length) return "";
    return `<section>${K.head("Still going?", `<button class="btn quiet small" data-action="stalelater">Not now</button>`)}<p class="small muted" style="margin:0 0 6px">Untouched for two months or more. Pause or drop what you've put down, or keep it as it is.</p>
      <div class="listcard">${l.slice(0, 6).map(x => `<div class="item"><div class="grow"><b>${esc(x.title)}</b><div class="small muted">${x.what} · nothing for ${x.days} days</div></div><button class="btn quiet small" data-action="stalest" data-k="${esc(x.key)}" data-v="paused">Pause</button><button class="btn quiet small" data-action="stalest" data-k="${esc(x.key)}" data-v="drop">Drop</button><button class="btn quiet small" data-action="stalekeep" data-k="${esc(x.key)}">Keep</button></div>`).join("")}</div></section>`;
  }
  function staleSet(key, v) {
    const a = A(), [kind, id] = [key.split(":")[0], key.slice(key.indexOf(":") + 1)];
    if (kind === "lib") { const x = a.lib.get(id); if (x) { a.lib.setStatus(x, v === "drop" ? "dropped" : "paused"); a.lib.save(); } }
    else if (kind === "game") { const g = a.games.get(id); if (g) { window.GamesCore.setStatus(g, v === "drop" ? "dropped" : "paused"); a.games.save(); } }
    else if (kind === "book") { const b = a.books.get(id); if (b) { window.BooksCore.setStatus(b, v === "drop" ? "dnf" : "paused"); a.books.save(); } }
  }
  // ---- 0.9.3: finished lately but not rated. In Saga a rating is what marks a title as watched or finished, so these
  // wait here (last 60 days): films watched, series with every aired episode seen, books at their last page, games
  // finished. "Rate" opens the page; × hides one.
  function unratedList(now = Date.now()) {
    const a = A(), from = now - 60 * DAY, skip = (() => { try { return JSON.parse(a.db.get("rate_skip", "{}")) || {}; } catch (e) { return {}; } })(), out = [];
    const add = (key, app, id, title, what, at) => { if (at >= from && !skip[key]) out.push({ key, app, id, title, what, at }); };
    const today = new Date(now).toISOString().slice(0, 10);
    for (const it of (a.lib && a.lib.all ? a.lib.all() : [])) {
      if (it.rating || it.status === "dropped") continue;
      if (it.type === "movie") { const w = (it.watches || []).map(tms).filter(Boolean); if (w.length) add("lib:" + it.id, "watch", it.id, it.title, "Watched", Math.max(...w)); continue; }
      const aired = (it.epl || []).filter(x => x[0] > 0 && (!x[2] || x[2] <= today)), eps = it.eps || {};
      if (aired.length && aired.every(x => eps[`${x[0]}:${x[1]}`])) add("lib:" + it.id, "watch", it.id, it.title, "Every episode so far", Math.max(0, ...Object.values(eps).map(tms)));
    }
    for (const g of (a.games && a.games.games ? a.games.games : [])) if (!g.rating && !g.hidden && (g.plays || []).length) add("game:" + g.id, "games", g.id, g.title, "Finished", Math.max(0, ...g.plays.map(tms)));
    for (const b of (a.books && a.books.books ? a.books.books : [])) if (!b.rating && b.pages && (b.currentPage >= b.pages || b.status === "read")) add("book:" + b.id, "books", b.id, b.title, b.status === "read" ? "Read" : "At the last page", Math.max(tms(b.finished), ...(b.log || []).map(x => tms(x.t)), 0));
    return out.sort((p, q) => q.at - p.at);
  }
  function unratedHtml(now = Date.now()) {
    const l = unratedList(now); if (!l.length) return "";
    return `<section>${K.head("Rate what you finished")}<div class="listcard">${l.slice(0, 5).map(x => `<div class="item"><div class="grow"><b>${esc(x.title)}</b><div class="small muted">${x.what} · not rated</div></div><button class="btn small" data-action="rateopen" data-app="${x.app}" data-id="${esc(x.id)}">Rate</button><button class="btn quiet small" data-action="rateskip" data-k="${esc(x.key)}" aria-label="Not this one">${K.icon("x")}</button></div>`).join("")}</div>${l.length > 5 ? `<p class="small muted" style="margin:4px 0 0">and ${l.length - 5} more</p>` : ""}</section>`;
  }
  function homeCards() { let out = ""; for (const f of [tonightHtml, () => (window.SagaRadar ? window.SagaRadar.homeHtml() : ""), streamHtml, goalsHtml, dwHtml, unratedHtml, staleHtml]) { try { out += f(); } catch (e) { /* that card only */ } } return out; }
  K.mods.tonight = { title: "", act };
  window.SagaExtras = { waitsFor, unratedList, unratedHtml, staleList, staleHtml, timeData, timeHtml, streamHtml, homeCards, exportHtml, letterboxdCsv, gamesCsv, tonightPicks, progressOf, paceOf, goalSheet };
})();
