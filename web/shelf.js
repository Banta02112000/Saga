// @ts-check
/* 0.9.0: your shelf — discs and boxed games you own, with their format (4K UHD, Blu-ray, DVD, Switch…). Added by
   scanning the barcode (the camera, or the number typed) or by hand; linked to the film, series or game in Saga when
   one matches. A weekly check looks for a 4K release of films you own only on Blu-ray or DVD.
   Kept in the settings file (db "shelf"), so it goes into backups and to your website with the rest. */
(function () {
  "use strict";
  const K = window.Kit, esc = K.esc;
  const A = () => window.__app;
  const FORMATS = ["4K UHD", "Blu-ray", "3D Blu-ray", "DVD", "VHS", "Switch", "Switch 2", "PS5", "PS4", "PS3", "Xbox Series X|S", "Xbox One", "Xbox 360", "Wii U", "3DS", "PC", "Other"];
  const GAME_FMT = new Set(["Switch", "Switch 2", "PS5", "PS4", "PS3", "Xbox Series X|S", "Xbox One", "Xbox 360", "Wii U", "3DS", "PC"]);
  const VIDEO_FMT = new Set(["4K UHD", "Blu-ray", "3D Blu-ray", "DVD", "VHS"]);
  const ui = { q: "", busy: false, found: null };
  /** @returns {ShelfEntry[]} */
  const list = () => { try { return JSON.parse(A().db.get("shelf", "[]")) || []; } catch (e) { return []; } };
  const save = l => { A().db.set("shelf", JSON.stringify(l)); };
  const norm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, "and").replace(/^the\s+/, "").replace(/[^a-z0-9]/g, "");

  // a shop's product name → title, format, year, kind. "Dune: Part Two (4K Ultra HD + Blu-ray) [2024]" → Dune: Part Two, 4K UHD
  function parseProduct(name) {
    let s = String(name || "").replace(/\s+/g, " ").trim();
    const has = rx => rx.test(s);
    const fmt = has(/\b(4k|uhd|ultra ?hd)\b/i) ? "4K UHD" : has(/\b3d\b/i) && has(/blu-?ray/i) ? "3D Blu-ray" : has(/blu-?ray|\bbd\b/i) ? "Blu-ray" : has(/\bdvd\b/i) ? "DVD" : has(/\bvhs\b/i) ? "VHS"
      : has(/switch ?2/i) ? "Switch 2" : has(/nintendo switch|\bswitch\b/i) ? "Switch" : has(/\bps5\b|playstation ?5/i) ? "PS5" : has(/\bps4\b|playstation ?4/i) ? "PS4" : has(/\bps3\b|playstation ?3/i) ? "PS3"
      : has(/xbox series/i) ? "Xbox Series X|S" : has(/xbox one/i) ? "Xbox One" : has(/xbox 360/i) ? "Xbox 360" : has(/wii ?u/i) ? "Wii U" : has(/\b3ds\b/i) ? "3DS" : "";
    const ym = s.match(/[([]\s*((?:19|20)\d\d)\s*[)\]]/) || s.match(/\b((?:19|20)\d\d)\b(?!\s*(?:p\b|x\b))/);
    const year = ym ? +ym[1] : null;
    // the title: what comes before the first bracket or format word; edition words dropped
    s = s.replace(/[([{].*$/, "").replace(/\s[-–|]\s.*$/, "");
    s = s.replace(/\b(4k|uhd|ultra ?hd|blu-?ray|dvd|vhs|3d|steelbook|collector'?s?|limited|special|edition|edizione|import|region free|nintendo switch( 2)?|playstation ?\d|ps\d|xbox (series [xs|/]+|one|360)|wii ?u|3ds|\+|digital( code)?|combo|box ?set)\b/gi, " ")
      .replace(/\s+/g, " ").replace(/[\s:,.-]+$/, "").trim();
    const kind = GAME_FMT.has(fmt) ? "game" : /\b(season|stagione|series|serie)\b/i.test(name) ? "show" : "film";
    return { title: s, fmt, year, kind };
  }
  // the film, series or game in Saga that a shelf entry is
  function linkOf(e) {
    const a = A();
    if (e.kind === "game" && a.games) { const g = a.games.find({ title: e.title, date: e.year ? `${e.year}-01-01` : "" }) || a.games.visible().find(x => norm(x.title) === norm(e.title)); return g ? { game: g.id } : null; }
    const it = a.lib.find({ title: e.title, year: e.year || undefined, type: e.kind === "show" ? "show" : "movie" }) || a.lib.all().find(x => norm(x.title) === norm(e.title) && (!e.year || !x.year || Math.abs(x.year - e.year) <= 1));
    return it ? { lib: it.id } : null;
  }
  const refItem = e => { const a = A(); if (!e.ref) return null; return e.ref.lib ? a.lib.get(e.ref.lib) : e.ref.game && a.games ? a.games.get(e.ref.game) : null; };
  function add(o) {
    const l = list(), e = Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now() }, o);
    e.kind = e.kind || (GAME_FMT.has(e.fmt) ? "game" : "film");
    e.ref = e.ref || linkOf(e);
    // a boxed game you own: its platform goes into the game's Owned, when that's empty
    if (e.ref && e.ref.game) { const g = A().games.get(e.ref.game); if (g && !g.owned) { g.owned = e.fmt; A().games.save(); } }
    if (e.ean && l.some(x => x.ean === e.ean)) return { dup: true, e: l.find(x => x.ean === e.ean) };
    l.unshift(e); save(l); return { e };
  }
  const isBookCode = c => /^97[89]\d{10}$/.test(String(c || "")) && (!window.BooksCore || !window.BooksCore.validIsbn13 || window.BooksCore.validIsbn13(String(c)));
  function toBooks(isbn) {
    const a = A(), m = window.Kit.mods && window.Kit.mods.books;
    try { window.Saga.close(); } catch (e) { /* no sheet */ }
    K.toast("That's a book: looking it up in your books");
    if (!m || !a.go) return;
    a.go("books"); m.ui.sq = isbn; m.ui.res = []; a.render(); m.act("bsearch", {});
  }
  // ---- barcode → product: UPCitemdb's free lookup (100 a day, no key)
  async function lookup(code) {
    const r = await A().Native.http("GET", `https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(code)}`, { headers: { Accept: "application/json" } });
    // 0.9.2: out of lookups for today, or no answer: the scan goes on the waiting list (wait), tried again tomorrow
    if (r.status === 429) throw Object.assign(new Error("The barcode service's free limit for today is used up"), { wait: true });
    if (!r.status || r.status >= 500) throw Object.assign(new Error(`The barcode service didn't answer (${r.status || "no connection"})`), { wait: true });
    if (r.status !== 200) throw new Error(`The barcode service answered ${r.status}: type the title instead.`);
    const j = JSON.parse(r.body || "{}"), it = (j.items || [])[0];
    return it ? Object.assign(parseProduct(it.title), { ean: code, name: it.title }) : null;
  }
  // ---- 4K: films you own on Blu-ray or DVD only, looked for on blu-ray.com's 4K section (once a week, 10 at a time)
  const needs4k = l => l.filter(e => e.kind !== "game" && /Blu-ray|DVD|VHS/.test(e.fmt) && !l.some(x => x !== e && x.fmt === "4K UHD" && (x.ref && e.ref ? JSON.stringify(x.ref) === JSON.stringify(e.ref) : norm(x.title) === norm(e.title))));
  function find4k(html, title, year) {
    // result rows link to /movies/<Title>-4K-Blu-ray/<id>/ ; the title and year sit in the link and next to it
    const out = [], rx = /href="(?:https:\/\/www\.blu-ray\.com)?(\/movies\/([^"/]*4K-Blu-ray)\/(\d+)\/)"[^>]*>([^<]*)<[\s\S]{0,300}?\b((?:19|20)\d\d)\b/gi; let m;
    while ((m = rx.exec(html))) { const name = (m[4] || m[2].replace(/-/g, " ")).replace(/\s*4K( Blu-ray)?\s*$/i, ""); if (norm(name.replace(/4k blu ray/i, "")) === norm(title) && (!year || Math.abs(+m[5] - year) <= 1)) out.push({ url: "https://www.blu-ray.com" + m[1], year: +m[5] }); }
    return out[0] || null;
  }
  async function check4k(now = Date.now()) {
    const a = A(), db = a.db;
    if (now - (+db.get("shelf_4k_at", "0") || 0) < 7 * 864e5) return [];
    db.set("shelf_4k_at", String(now));
    const l = list(), seen = (() => { try { return JSON.parse(db.get("shelf_4k_seen", "{}")) || {}; } catch (e) { return {}; } })(), found = [];
    // 0.9.2/0.9.3: how the week's searches went, for Outside services (a bot check counts 3, pages without the site's
    // search form 2: two such weeks pause the job; a week of searches with no 4K result is fine)
    let pages = 0, readable = 0, blocked = 0;
    for (const e of needs4k(l).sort((p, q) => (seen[p.id] || 0) - (seen[q.id] || 0)).slice(0, 10)) {
      seen[e.id] = now;
      try {
        const r = await a.Native.http("GET", `https://www.blu-ray.com/search/?quicksearch=1&quicksearch_country=all&section=4k&quicksearch_keyword=${encodeURIComponent(e.title)}`, { headers: { Accept: "text/html" } });
        // 0.9.3: a page with blu-ray.com's own search form (quicksearch fields, on every page of the site) is a working
        // page even with no 4K result: only a page without it, or a bot check, is one Saga can't read
        if (r.status === 200) { pages++; const body = r.body || ""; if (/cf-browser-verification|challenge-platform|Just a moment|captcha/i.test(body)) blocked++; else if (/\/movies\/[^"/]+\/\d+\//.test(body) || /name=["']?quicksearch/i.test(body)) readable++; }
        const hit = r.status === 200 ? find4k(r.body || "", e.title, e.year || ((refItem(e) || {}).year)) : null;
        if (hit && !e.k4) { e.k4 = hit.url; found.push(e); }
      } catch (err) { /* next week */ }
      await new Promise(r => setTimeout(r, 800));
    }
    const S = window.SagaSources;
    if (S && pages >= 3) { if (readable) S.parsed("blu-ray.com"); else S.broken("blu-ray.com", blocked ? "a check page in front of the search" : "search pages without the site's search form", now, blocked ? 3 : 2); }
    db.set("shelf_4k_seen", JSON.stringify(seen)); save(l.map(x => found.find(f => f.id === x.id) || x));
    if (found.length && a.Native.notify) a.Native.notify(Math.abs(found.map(x => x.id).join().split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) + 1, found.length === 1 ? `${found[0].title} is out in 4K` : `${found.length} films on your shelf are out in 4K`, found.map(x => `${x.title} (you have ${x.fmt})`).join(" · ").slice(0, 200), "library");
    return found;
  }

  // ---- screens
  function sheetHtml() {
    const l = list(), shown = l;
    const by = new Map(); for (const e of shown) { if (!by.has(e.fmt || "Other")) by.set(e.fmt || "Other", []); by.get(e.fmt || "Other").push(e); }
    const groups = FORMATS.filter(f => by.has(f)).map(f => [f, by.get(f)]);
    const row = e => { const it = refItem(e); return `<div class="item"><img class="thumb" loading="lazy" src="${esc((it && (it.poster || it.cover)) || "")}" alt="" data-fb="ph"><div class="grow" style="min-width:0" ${it ? `data-action="${e.ref.game ? "gopen" : "libopen"}" data-id="${esc(it.id)}" role="button"` : ""}><b class="ell">${esc(e.title)}</b><div class="small muted ell">${esc([e.year, e.edition, it ? "" : "not in Saga yet"].filter(Boolean).join(" · "))}${e.k4 ? ` · <a href="${esc(e.k4)}" target="_blank" rel="noopener">out in 4K</a>` : ""}</div></div>${it ? "" : `<button class="btn quiet small" data-action="shelffind" data-id="${esc(e.id)}">Find</button>`}<button class="iconbtn" data-action="shelfdel" data-id="${esc(e.id)}" aria-label="Remove from your shelf">×</button></div>`; };
    return `<div class="kicker">Your shelf</div><h2 style="margin:4px 0 6px">${l.length ? `${l.length} on your shelf` : "Discs and boxed games you own"}</h2>
      <p class="small muted" style="margin:0 0 10px">${l.length ? groups.map(([f, g]) => `${g.length} ${f}`).join(" · ") : "Scan the barcode on the back, or add one by hand. Films you own on Blu-ray or DVD are looked for in 4K once a week."}</p>
      <div class="row wrap" style="margin-bottom:10px"><button class="btn primary small" data-action="shelfscan">Scan a barcode</button><button class="btn small" data-action="shelfaddform">Add by hand</button></div>
      ${ui.found ? foundHtml() : ""}
      ${waitHtml()}
      ${l.length > 8 ? `<input type="search" data-shelfq="1" value="" placeholder="Filter your shelf" style="width:100%;margin-bottom:8px">` : ""}
      ${groups.map(([f, g]) => `<h4 style="margin:12px 0 4px">${esc(f)} <span class="muted small">· ${g.length}</span></h4><div class="listcard">${g.map(row).join("")}</div>`).join("")}`;
  }
  function formHtml(o = {}) {
    return `<div class="stack" style="margin:6px 0 10px"><label class="field"><span>Title</span><input id="shT" value="${esc(o.title || "")}"></label>
      <div class="row wrap"><label class="field grow"><span>Format</span><select id="shF">${FORMATS.map(f => `<option ${f === (o.fmt || "Blu-ray") ? "selected" : ""}>${esc(f)}</option>`).join("")}</select></label>
      <label class="field" style="width:96px"><span>Year</span><input id="shY" inputmode="numeric" value="${esc(o.year || "")}"></label></div>
      <label class="field"><span>Edition (optional)</span><input id="shE" placeholder="Steelbook, Collector's…" value="${esc(o.edition || "")}"></label>
      ${o.ean ? `<input type="hidden" id="shC" value="${esc(o.ean)}">${o.name ? `<p class="small muted" style="margin:0">From the barcode: ${esc(o.name)}</p>` : ""}` : ""}
      <button class="btn primary" data-action="shelfsave">Put on your shelf</button></div>`;
  }
  const foundHtml = () => formHtml(ui.found);
  let stream = null, timer = null;
  function stopScan() { clearTimeout(timer); if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
  async function scan() {
    window.Saga.sheet(`<div class="kicker">Your shelf</div><div class="scanner"><video playsinline muted style="width:100%;border-radius:18px;background:#000;aspect-ratio:4/3;object-fit:cover"></video>
      <p class="small muted" id="shmsg">Point at the barcode on the back of the box</p>
      <div class="row"><input class="grow" id="shcode" inputmode="numeric" placeholder="…or type the number under it"><button class="btn primary" data-action="shelfcode">Find</button></div></div>`);
    const msg = document.getElementById("shmsg");
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); }
    catch (e) { if (msg) msg.textContent = "The camera isn't available. Type the number under the barcode instead."; return; }
    const video = document.querySelector(".scanner video"); if (!video) return stopScan();
    video.srcObject = stream; try { await video.play(); } catch (e) { /* frames still come */ }
    let det = null; try { if ("BarcodeDetector" in window) det = new BarcodeDetector({ formats: ["ean_13", "upc_a", "ean_8"] }); } catch (e) { det = null; }
    const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true }), dec = window.BooksCore && window.BooksCore.decodeLine;
    const tick = async () => {
      if (!stream || !document.querySelector(".scanner video")) return stopScan();
      let code = null;
      try {
        if (det) { const r = await det.detect(video); code = (r.find(x => /^\d{8,13}$/.test(x.rawValue)) || {}).rawValue || null; }
        if (!code && dec && video.videoWidth) {
          const w = Math.min(1000, video.videoWidth), h = Math.round(video.videoHeight * w / video.videoWidth); cv.width = w; cv.height = h; cx.drawImage(video, 0, 0, w, h);
          for (const f of [0.5, 0.44, 0.56, 0.4, 0.6]) { const y = Math.round(h * f), d = cx.getImageData(0, y, w, 1).data, g = new Array(w); for (let i = 0; i < w; i++) g[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11; const c = dec(g); if (c) { code = c; break; } }
        }
      } catch (e) { /* next frame */ }
      if (code) { stopScan(); if (navigator.vibrate) navigator.vibrate(60); fromCode(code); return; }
      timer = setTimeout(tick, det ? 150 : 220);
    };
    tick();
  }
  // ---- 0.9.2: the waiting list. Scans the barcode service couldn't look up (its limit of 100 a day, or no answer):
  // kept in the settings (shelf_wait), looked up once a day by Changes by itself (job "shelfwait"), up to 20 at a time.
  // Found ones go on your shelf with what the barcode service says; unknown ones stay listed for you to type.
  const waitList = () => { try { const l = JSON.parse(A().db.get("shelf_wait", "[]")); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const waitSave = l => A().db.set("shelf_wait", JSON.stringify(l.slice(0, 200)));
  function waitAdd(code, now = Date.now()) { const l = waitList(); if (l.some(w => w.ean === code)) return false; l.push({ ean: code, at: now }); waitSave(l); return true; }
  async function retryWaiting(now = Date.now(), max = 20) {
    const l = waitList(), done = [], unknown = [];
    let tried = 0;
    for (const w of l) {
      if (w.unknown || w.gaveUp || tried >= max) continue;
      if (list().some(e => e.ean === w.ean)) { done.push(w); continue; }
      tried++;
      let p;
      // 0.9.3: three tries at most (out of lookups doesn't count: it's tried again tomorrow)
      try { p = await lookup(w.ean); } catch (e) { if (e.wait) break; w.tries = (w.tries || 0) + 1; if (w.tries >= 3) w.gaveUp = now; unknown.push(w); continue; }
      if (!p || !p.title) { w.unknown = now; unknown.push(w); continue; }
      const r = add(Object.assign({}, p, { at: w.at, fromWait: true })); done.push(Object.assign(w, { title: r.e.title, fmt: r.e.fmt }));
      await new Promise(res => setTimeout(res, 400));
    }
    waitSave(waitList().filter(w => !done.some(d => d.ean === w.ean)).map(w => unknown.find(u => u.ean === w.ean) || w));
    const a = A();
    if ((done.length || unknown.length) && a.Native && a.Native.notify) {
      const names = done.filter(d => d.title).map(d => `${d.title} (${d.fmt})`);
      a.Native.notify(Math.abs(done.concat(unknown).map(x => x.ean).join().split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 11)) + 3, names.length ? `${names.length} scan${names.length === 1 ? "" : "s"} looked up` : "Scans the barcode service doesn't know",
        [names.length ? `On your shelf now: ${names.slice(0, 4).join(", ")}${names.length > 4 ? ` and ${names.length - 4} more` : ""}.` : "", unknown.length ? `${unknown.length} it doesn't know: type their titles on Your shelf.` : ""].filter(Boolean).join(" "), "home");
    }
    return { done, unknown };
  }
  function waitHtml() {
    const l = waitList(); if (!l.length) return "";
    const day = t => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    return `<h4>Waiting for a lookup <span class="muted small">· ${l.length}</span></h4><p class="small muted" style="margin:0 0 6px">The barcode service couldn't look these up when you scanned them. Saga tries again once a day and tells you what it found.</p>
      <div class="listcard">${l.map(w => `<div class="item"><div class="grow"><b>${esc(w.ean)}</b><div class="small muted">Scanned ${esc(day(w.at))}${w.unknown ? " · the barcode service doesn't know it" : w.gaveUp ? " · tried 3 times: type it" : w.tries ? ` · tried ${w.tries}×` : ""}</div></div>${w.unknown || w.gaveUp ? `<button class="btn small" data-action="shelfwaittype" data-ean="${esc(w.ean)}">Type it</button>` : ""}<button class="btn quiet small" data-action="shelfwaitdel" data-ean="${esc(w.ean)}" aria-label="Remove ${esc(w.ean)}">${K.icon("x")}</button></div>`).join("")}</div>
      <div class="row" style="margin:6px 0 12px"><button class="btn small" data-action="shelfwaittry">Try now</button></div>`;
  }
  async function fromCode(code) {
    code = String(code || "").replace(/\D/g, ""); if (code.length === 13 && code[0] === "0") code = code.slice(1); // UPC-A read as EAN-13
    if (code.length < 8) return K.toast("That's not a barcode number");
    // 0.9.1: a book's barcode (an ISBN, 978/979) goes to your books, found by Google Books / Open Library; it doesn't use up the barcode service's 100 a day
    if (isBookCode(code)) { stopScan(); toBooks(code); return; }
    const have = list().find(e => e.ean === code || e.ean === "0" + code); if (have) { K.toast(`Already on your shelf: ${have.title} (${have.fmt})`); return open(); }
    ui.found = { ean: code }; ui.busy = true; open();
    try { const p = await lookup(code); ui.found = p || { ean: code }; if (!p) K.toast("The barcode service doesn't know it: type the title"); }
    catch (e) {
      if (e.wait) { const fresh = waitAdd(code); ui.found = null; K.toast(`${e.message}: ${fresh ? "saved on the waiting list" : "it's on the waiting list already"}. Saga looks it up tomorrow, or type the title now.`); }
      else K.toast(e.message);
    }
    ui.busy = false; open();
  }
  function open() { stopScan(); try { relink(); } catch (e) { /* as it is */ } window.Saga.sheet(sheetHtml()); }
  // the line on a film's or series' page
  function libLine(it) {
    const mine = list().filter(e => e.ref && e.ref.lib === it.id);
    return `<div class="row wrap small" style="margin:8px 0"><span class="muted">${mine.length ? `On your shelf: ${mine.map(e => esc(e.fmt + (e.edition ? ` (${e.edition})` : ""))).join(", ")}` : "Not on your shelf"}</span><button class="btn quiet small" data-action="shelfaddlib" data-id="${esc(it.id)}">Add a copy</button></div>`;
  }
  function act(a, el) {
    const app = A();
    switch (a) {
      case "shelfopen": ui.found = null; open(); return true;
      case "shelfwaitdel": waitSave(waitList().filter(w => w.ean !== el.dataset.ean)); open(); return true;
      case "shelfwaittype": { const ean = el.dataset.ean; waitSave(waitList().filter(w => w.ean !== ean)); ui.found = { ean, fmt: "Blu-ray" }; open(); return true; }
      case "shelfwaittry": { K.toast("Looking them up…"); retryWaiting(Date.now(), 20).then(r => { K.toast(r.done.length || r.unknown.length ? `${r.done.length} found${r.unknown.length ? `, ${r.unknown.length} unknown` : ""}` : "Nothing yet: the barcode service may still be out of lookups for today"); open(); app.render(); }); return true; }
      case "shelfscan": scan(); return true;
      case "shelfcode": fromCode((document.getElementById("shcode") || {}).value); return true;
      case "shelfaddform": ui.found = { fmt: "Blu-ray" }; open(); return true;
      case "shelfaddlib": { const it = app.lib.get(el.dataset.id); if (!it) return true; ui.found = { title: it.title, year: it.year, fmt: "Blu-ray", libId: it.id }; open(); return true; }
      case "shelfsave": {
        const v = id => ((document.getElementById(id) || {}).value || "").trim();
        if (!v("shT")) { K.toast("Type the title"); return true; }
        const o = { title: v("shT"), fmt: v("shF"), year: +v("shY") || null, edition: v("shE"), ean: v("shC") || (ui.found && ui.found.ean) || "" };
        if (ui.found && ui.found.libId) { o.ref = { lib: ui.found.libId }; o.kind = app.lib.get(ui.found.libId).type === "show" ? "show" : "film"; }
        const r = add(o); ui.found = null;
        K.toast(r.dup ? `Already on your shelf: ${r.e.title}` : r.e.ref ? `${r.e.title} (${r.e.fmt}) is on your shelf` : `${r.e.title} is on your shelf; it isn't in Saga yet (Find)`);
        open(); app.render(); return true;
      }
      case "shelfdel": { if (!K.confirmTap(el, "Remove?")) return true; save(list().filter(e => e.id !== el.dataset.id)); open(); app.render(); return true; }
      case "shelffind": { const e = list().find(x => x.id === el.dataset.id); if (!e) return true; window.Saga.close(); if (e.kind === "game") { app.go("games"); } else if (app.libSearchFor) app.libSearchFor(e.title); return true; }
    }
    return false;
  }
  // the filter hides rows in place (the sheet isn't drawn again, so typing isn't interrupted)
  function input(el) {
    if (!(el.dataset && el.dataset.shelfq)) return false;
    ui.q = el.value; const q = norm(ui.q);
    const box = el.closest(".sheet, #sheet, body") || document;
    for (const r of box.querySelectorAll(".listcard .item")) r.style.display = !q || norm(r.textContent).includes(q) ? "" : "none";
    return false;
  }
  // a film or game added later is linked to its shelf entry the next time the shelf is opened or checked
  function relink() { const l = list(); let n = 0; for (const e of l) if (!e.ref || !refItem(e)) { const r = linkOf(e); if (r) { e.ref = r; n++; } } if (n) save(l); return n; }
  K.mods.shelf = { title: "", act, input };
  window.SagaShelf = { FORMATS, parseProduct, linkOf, add, list, needs4k, find4k, check4k, isBookCode, sheetHtml, libLine, relink, lookup, fromCode, waitList, waitAdd, retryWaiting, count: () => list().length };
})();
