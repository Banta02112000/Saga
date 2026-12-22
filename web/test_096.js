// 0.9.2: tap every button. Every section, every Watch tab, every setting on one page and the main sheets (a film, a
// series, a game, a book, the shelf, Where your time goes): each button is tapped once on a fresh copy of its screen,
// and any page error or new entry in the error log fails the test. Fake phone bridge, made-up data. Run: node test_096.js
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const OUT = process.argv[2] || "/tmp/shots";
fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); const f = path.join(__dirname, u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": { ".html": "text/html", ".js": "application/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const BASE = () => `http://127.0.0.1:${srv.address().port}`;

const mock = (seed) => {
  const LS = localStorage;
  if (!LS.getItem("__seeded")) { LS.setItem("__seeded", "1"); for (const [k, v] of Object.entries(seed.ls || {})) LS.setItem(k, v); for (const [k, v] of Object.entries(seed.files || {})) LS.setItem("f:" + k, v); }
  const push = (k, v) => { const a = JSON.parse(LS.getItem(k) || "[]"); a.push(v); LS.setItem(k, JSON.stringify(a)); };
  const results = {}, bodies = {};
  window.__http = [];
  const reply = (m, url, body) => {
    const J = (o, st) => ({ status: st || 200, body: JSON.stringify(o) });
    if (window.__big) { const b = window.__big(url); if (b) return J(b); }
    if (/api\.trakt\.tv\/users\/banta\/watched\/movies/.test(url)) return J([{ movie: { title: "Heat", year: 1995, ids: { imdb: "tt0113277", tmdb: 949 } }, last_watched_at: "2024-03-01T20:00:00Z" }]);
    if (/api\.trakt\.tv\/users\/banta\/watched\/shows/.test(url)) return J([{ show: { title: "Severance", year: 2022, ids: { imdb: "tt11280740", tmdb: 95396 } }, last_watched_at: "2025-01-20T21:00:00Z", seasons: [{ number: 1, episodes: [{ number: 1, plays: 1, last_watched_at: "2024-12-01T21:00:00Z" }, { number: 2, plays: 1, last_watched_at: "2024-12-02T21:00:00Z" }] }] }]);
    if (/api\.trakt\.tv\/users\/banta\/ratings/.test(url)) return J([]);
    if (/api\.trakt\.tv\/users\/banta\/watchlist/.test(url)) return J([{ type: "movie", movie: { title: "Dune: Part Two", year: 2024, ids: { imdb: "tt15239678" } } }]);
    if (/api\.trakt\.tv\/users\/banta\/lists$|api\.trakt\.tv\/users\/banta\/lists\?/.test(url)) return J([]);
    if (/api\.trakt\.tv\/sync\/history/.test(url)) { window.__pushed = (window.__pushed || []).concat([JSON.parse(body)]); return J({ added: { movies: 1, episodes: 2 } }, 201); }
    if (/api\.trakt\.tv\/sync\/ratings/.test(url)) return J({ added: { movies: 1 } }, 201);
    if (/www\.imdb\.com|m\.imdb\.com|graphql\.imdb/.test(url)) return { status: 0, body: "", error: "java.net.SocketTimeoutException" };
    if (/tvmaze\.com\/lookup\/shows\?imdb=tt11280740/.test(url)) return J({ id: 44933 });
    if (/tvmaze\.com\/shows\/44933/.test(url)) return J({ id: 44933, name: "Severance", premiered: "2022-02-18", status: "Running", externals: { imdb: "tt11280740" }, image: { medium: "" }, _embedded: { episodes: [1, 2, 3, 4].map(e => ({ season: 1, number: e, airdate: `2022-02-${10 + e}`, name: "Episode " + e })) } });
    if (/tvmaze\.com\/search\/shows/.test(url)) return J([{ show: { id: 44933, name: "Severance", premiered: "2022-02-18", status: "Running", externals: { imdb: "tt11280740" } } }]);
    if (/tvmaze\.com\/singlesearch/.test(url)) return J({ id: 1, premiered: "1995-01-01" });
    if (/itunes\.apple\.com/.test(url)) return J({ results: [{ trackId: 7, trackName: "Alien", releaseDate: "1979-05-25T00:00:00Z", trackTimeMillis: 7020000 }] });
    if (/api\.trakt\.tv\/sync\/last_activities/.test(url)) return J({ all: "2026-11-11T10:00:00.000Z" });
    if (/jikan\.moe\/v4\/anime\?q=/.test(url)) return J({ data: [{ mal_id: 52991, title: "Sousou no Frieren", title_english: "Frieren", type: "TV", episodes: 3, status: "Finished Airing", year: 2023, images: { jpg: { large_image_url: "" } } }] });
    if (/jikan\.moe\/v4\/anime\/52991\/episodes/.test(url)) return J({ data: [1, 2, 3].map(e => ({ mal_id: e, title: "E" + e, aired: "2023-10-0" + e + "T00:00:00+00:00" })), pagination: { has_next_page: false } });
    if (/jikan\.moe\/v4\/anime\/52991/.test(url)) return J({ data: { mal_id: 52991, title: "Sousou no Frieren", title_english: "Frieren", type: "TV", episodes: 3, status: "Finished Airing" } });
    if (/jikan\.moe\/v4\/manga\?q=/.test(url)) return J({ data: [{ mal_id: 2, title: "Berserk", type: "Manga", chapters: 380, volumes: 42, status: "Publishing", authors: [{ name: "Miura, Kentarou" }], images: { jpg: { large_image_url: "" } } }] });
    if (/storesearch/.test(url)) return J({ items: [{ id: 1145360, name: "Hades", price: { final: 2450, initial: 2450 } }] });
    if (/appdetails\?appids=1145360&cc=IT&l=/.test(url)) return J({ 1145360: { success: true, data: { release_date: { coming_soon: false, date: "17 Sep, 2020" } } } });
    if (/appdetails/.test(url)) return J({});
    if (/media-imdb\.com\/suggestion\/x\/tt0078748/.test(url)) return J({ d: [{ id: "tt0078748", l: "Alien", y: 1979, q: "feature", i: { imageUrl: "" } }] });
    { const m = url.match(/media-imdb\.com\/suggestion\/x\/(tt\d+)\.json/); if (m) return J({ d: [{ id: m[1], l: "X", i: { imageUrl: `https://m.media-amazon.com/images/M/${m[1]}._V1_.jpg` } }] }); }
    if (/openlibrary\.org\/search\.json\?author=/.test(url)) return J({ docs: [{ key: "/works/A", title: "Dune Messiah", author_name: ["Frank Herbert"], first_publish_year: 1969 }] });
    return { status: 404, body: "" };
  };
  const file = n => (window.__files && n in window.__files ? window.__files[n] : LS.getItem("f:" + n) || "");
  window.Banta = { app: () => "canon", read: n => file(n), write: (n, t) => { LS.setItem("f:" + n, String(t)); return true; }, remove: n => { LS.removeItem("f:" + n); return true; },
    stamp: n => file(n).length + ":" + file(n).slice(-16), post: () => {}, take: () => "", busy: () => {}, paste: () => "", shareTo: () => true, notify: () => {}, widget: () => {} };
  window.Android = { load: file, save: (n, t) => { LS.setItem("f:" + n, t); return true; },
    // 0.5.4.9: background writes (here: done at once), and the stamp the writer left
    saveLater: (n, t) => { window.__files = window.__files || {}; window.__files[n] = t; window.__own = window.__own || {}; window.__own[n] = t.length + ":" + t.slice(-16); return true; },
    bufAdd: (k, t) => { window.__buf = window.__buf || {}; window.__buf[k] = (window.__buf[k] || "") + t; window.__bufCalls = (window.__bufCalls || 0) + 1; }, bufDrop: k => { delete (window.__buf || {})[k]; },
    saveBuf: (n, k) => { const t = (window.__buf || {})[k]; if (t == null) return false; delete window.__buf[k]; window.__files = window.__files || {}; window.__files[n] = t; window.__own = window.__own || {}; window.__own[n] = t.length + ":" + t.slice(-16); return true; },
    appendLater: (n, t) => { window.__files = window.__files || {}; window.__files[n] = (window.__files[n] || "") + t; return true; },
    writeUriBuf: (id, uri, k) => { const t = (window.__buf || {})[k]; delete window.__buf[k]; window.__backupFile = t; setTimeout(() => { results[id] = "true"; window.__saveDone(id); }, 50); },
    ownStamp: n => (window.__own || {})[n] || "", stamp: n => file(n).length + ":" + file(n).slice(-16), take: id => { const r = results[id]; delete results[id]; return r || ""; },
    // like the phone since 0.5.7: the answer's facts as JSON, its body handed over as it is
    http: (id, m, url, h, body) => { window.__http.push(url); setTimeout(() => { const r = Object.assign({ headers: {} }, reply(m, url, body)), b = String(r.body == null ? "" : r.body); bodies[id] = b; delete r.body; r.split = 1; r.len = b.length; results[id] = JSON.stringify(r); window.__httpDone(id); }, 3); },
    takeBody: id => { const b = bodies[id]; delete bodies[id]; return b || ""; },
    takeBodyPart: (id, a, e) => { const b = bodies[id] || ""; const p = b.slice(a, e); if (e >= b.length) delete bodies[id]; return p; },
    browse: (id) => setTimeout(() => { results[id] = JSON.stringify({ status: 0, value: "NETERR:Web page not available", error: "x" }); window.__httpDone(id); }, 3),
    pick: id => setTimeout(() => { results[id] = JSON.stringify(window.__nextPick || []); window.__pickDone(id); }, 3),
    saveAs: (id, name, text) => { window.__saved = { name, text }; setTimeout(() => { results[id] = "true"; window.__saveDone(id); }, 3); },
    writeUri: (u, t) => { window.__backupFile = t; return true; }, pickBackupFile: () => setTimeout(() => window.__backupPicked("content://drive/saga-backup.json"), 3),
    openApp: () => {}, openUrl: u => push("log", "OPEN " + u), copy: t => { window.__copied = t; }, notify: (i, t, x) => push("log", `NOTIFY ${t} | ${x}`), status: () => {}, clearStatus: () => {},
    setBackground: () => true, requestNotifications: () => {}, isBackground: () => false, sha256url: s => s, randomUrl: n => "v".repeat(n), version: () => "5.0", openInApp: () => {} };
};
// things that leave the app, start a whole sync, or wipe everything are tapped by the tests made for them
const SKIP = /^(dismiss|imdbfull|syncnow|dosync|sync|wipe|wipeall|resetall|factory|otaapply|otanow|appupdate|install|hubpick|pickfile|backuppick|restorepick|shelfscan|bscan|scan|camscan|exitapp|reload)$/;
const seed = () => {
  const a = window.__app;
  const f = a.lib.add({ type: "movie", title: "Glass Harbour", year: 2011, runtime: 112, imdb: "tt9000001" }, "watchlist");
  a.lib.add({ type: "movie", title: "Paper Moonrise", year: 1999, runtime: 95, imdb: "tt9000002", rating: 8 }, "watched");
  a.lib.add({ type: "show", title: "The Quiet Line", year: 2018, imdb: "tt9000003", epl: [[1, 1, "2018-01-01", "Pilot", 45], [1, 2, "2018-01-08", "Two", 44], [2, 1, "2019-01-01", "Back", 46]], eps: { "1:1": "2024-01-01" } }, "watching");
  a.lib.save();
  const g = a.games.add({ title: "Stone Quest", date: "2019-03-01", hours: 20, franchise: "Stone" }, "playing").game;
  a.games.add({ title: "Stone Quest Remastered", date: "2023-03-01", hours: 21, franchise: "Stone" }, "backlog");
  a.games.add({ title: "Lantern Run", date: "2015-06-01", hours: 8 }, "done");
  a.games.save();
  if (a.books && a.books.add) { try { a.books.add({ title: "Long Road", authors: ["A. Writer"], pages: 300, isbn13: "9780000000002" }, "reading"); a.books.save(); } catch (e) { /* shape differs */ } }
  try { window.SagaShelf.add({ title: "Glass Harbour", fmt: "4K", year: 2011, ean: "5050000000001", kind: "film" }); } catch (e) { /* optional */ }
  return { film: f && (f.item || f).id, game: g.id };
};
(async () => {
  const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost"] });
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 } });
  await ctx.addInitScript(mock, { ls: {}, files: {} });
  const pg = await ctx.newPage(); const errs = []; let tag = "start";
  pg.on("pageerror", e => errs.push(`${tag}: ${String(e.message || e).slice(0, 200)}`));
  pg.on("dialog", d => d.dismiss().catch(() => {}));
  await pg.goto(BASE() + "/index.html"); await pg.waitForFunction(() => window.__app && window.SagaShelf, null, { timeout: 60000 }); await pg.waitForTimeout(800);
  await pg.evaluate(seed);
  const screens = await pg.evaluate(() => {
    const a = window.__app, l = [];
    for (const s of ["home", "library", "anime", "upcoming", "missing", "stats", "games", "books", "timeline", "deals", "diary", "sync", "year", "settings"]) l.push(["sec", s]);
    return l;
  });
  screens.push(["settings*", "*"], ["sheet", "film"], ["sheet", "show"], ["sheet", "game"], ["sheet", "book"], ["sheet", "shelf"], ["sheet", "time"], ["sheet", "gcheck"]);
  const setup = async (sc, steps = []) => pg.evaluate(async ([[k, v], steps]) => {
    const a = window.__app; try { window.Saga.close(); } catch (e) { /* none */ }
    const click = sel => { const b = document.querySelector(sel); if (b) b.click(); return !!b; };
    if (k === "sec") a.go(v);
    else if (k === "settings*") { a.go("settings"); click('[data-action="setgroup"][data-v="*"]'); }
    else if (v === "film" || v === "show") { a.go("library"); const it = a.lib.all().find(x => x.type === (v === "film" ? "movie" : "show")) || a.lib.all()[0]; if (!it) return []; a.libDetails ? a.libDetails(it.id) : click(`[data-action="libopen"][data-id="${it.id}"]`); }
    else if (v === "game") { a.go("games"); const g = a.games.games.find(g => g.status === "playing") || a.games.games[0]; if (!g) return []; window.Kit.mods.games.act("gopen", { dataset: { id: g.id } }); }
    else if (v === "book") { a.go("books"); click('[data-action="bopen"]'); }
    else if (v === "shelf") { window.SagaShelf.open ? window.SagaShelf.open() : click('[data-action="shelfopen"]'); }
    else if (v === "time") window.Saga.sheet(window.SagaExtras.timeHtml());
    else if (v === "gcheck") { a.go("games"); click('[data-action="gccheck"]'); }
    await new Promise(r => setTimeout(r, 120));
    for (const [act, k] of steps) {
      const r0 = document.querySelector("#overlay .sheet") || document.querySelector("main#view") || document.body;
      const el = [...r0.querySelectorAll(`[data-action="${act}"]`)].filter(e => e.offsetParent || e.getClientRects().length)[k];
      if (!el) return null; el.click(); await new Promise(r => setTimeout(r, 160));
    }
    const root = document.querySelector("#overlay .sheet") || document.querySelector("main#view") || document.body;
    const seen = {};
    return [...root.querySelectorAll("[data-action]")].filter(e => e.offsetParent || e.getClientRects().length).map(e => { const act = e.dataset.action; seen[act] = (seen[act] || 0) + 1; return [act, seen[act] - 1, (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30)]; });
  }, [sc, steps]);
  const sheetKey = () => pg.evaluate(() => { const sh = document.querySelector("#overlay .sheet"); if (!sh) return ""; const h = sh.querySelector("h1,h2,h3,b"); return ((h && h.textContent) || "").trim().slice(0, 40) + "|" + sh.querySelectorAll("[data-action]").length; });
  let taps = 0, skipped = 0, missing = 0; const bad = [];
  const queue = screens.map(sc => [sc, []]), sheetsSeen = new Set();
  let opened = 0;
  while (queue.length) {
    const [sc, steps] = queue.shift();
    if (await pg.evaluate(() => window.__app.lib.all().length < 3 || window.__app.games.games.length < 3)) await pg.evaluate(seed);
    const list = await setup(sc, steps);
    if (!list) { missing++; continue; }
    const before0 = await sheetKey();
    const perAct = {};
    for (const [act, k, label] of list) {
      if (SKIP.test(act)) { skipped++; continue; }
      perAct[act] = (perAct[act] || 0) + 1; if (perAct[act] > 3) continue; // three of a kind is enough (rows of the same button)
      const before = errs.length;
      tag = `${[sc.join(":")].concat(steps.map(s => s[0])).join(" → ")} → ${act} "${label}"`;
      if (!(await setup(sc, steps))) { missing++; continue; }
      const r = await pg.evaluate(([act, k]) => {
        const root = document.querySelector("#overlay .sheet") || document.querySelector("main#view") || document.body;
        const el = [...root.querySelectorAll(`[data-action="${act}"]`)].filter(e => e.offsetParent || e.getClientRects().length)[k];
        if (!el) return "gone";
        window.__n0 = JSON.parse(localStorage.getItem("saga_errors") || "[]").length; el.click(); return "ok";
      }, [act, k]);
      if (r === "gone") { missing++; continue; }
      taps++;
      await pg.waitForTimeout(160);
      const logged = await pg.evaluate(() => { const l = JSON.parse(localStorage.getItem("saga_errors") || "[]"); return l.slice(window.__n0).filter(x => x.k === "error").map(x => x.m.slice(0, 200)); });
      for (const m of logged) bad.push(`${tag}: ${m}`);
      for (const m of errs.slice(before)) bad.push(m);
      errs.length = before;
      // a new sheet opened: crawl it too (one level down from each screen, each sheet once)
      const sk = await sheetKey();
      if (steps.length < 1 && sk && sk !== before0 && !sheetsSeen.has(sk)) { sheetsSeen.add(sk); opened++; queue.push([sc, steps.concat([[act, k]])]); }
    }
  }
  console.log(`tapped ${taps} buttons on ${screens.length} screens and ${opened} sheets they open (${skipped} skipped on purpose, ${missing} gone after an earlier tap)`);
  if (bad.length) { console.error([...new Set(bad)].join("\n")); throw new Error(`${new Set(bad).size} errors`); }
  console.log("ok  no page errors and nothing new in the error log");
  console.log("ALL OK");
  await browser.close(); srv.close();
})().catch(e => { console.error(e.message || e); process.exit(1); });
