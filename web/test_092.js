// 0.9.1 on screen: book barcodes go to Books (no UPCitemdb), the reading speed in Where your time goes, the game
// play timer (start, the bar on Games, stop and log, the 12 h cap). Fake phone bridge, made-up data. Run: node test_092.js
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
(async () => {
  const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost"] });
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: false });
  await ctx.addInitScript(mock, { ls: {}, files: {} });
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(String(e)));
  await pg.goto(BASE() + "/index.html");
  await pg.waitForFunction(() => window.__app && window.SagaShelf && window.SagaExtras, null, { timeout: 60000 });
  await pg.waitForTimeout(800);
  const text = () => pg.evaluate(() => document.body.innerText + "\n" + ((document.getElementById("overlay") || {}).textContent || ""));
  // 1. a book's barcode: no UPCitemdb, Books searches the ISBN
  await pg.evaluate(() => { window.__http.length = 0; window.SagaShelf.fromCode("9780441013593"); });
  await pg.waitForTimeout(600);
  let r = await pg.evaluate(() => ({ upc: window.__http.filter(u => /upcitemdb/.test(u)).length, sq: window.Kit.mods.books.ui.sq }));
  if (r.upc || r.sq !== "9780441013593") throw new Error("ISBN to books: " + JSON.stringify(r));
  await pg.evaluate(() => { window.__http.length = 0; window.SagaShelf.fromCode("5051889675342"); });
  await pg.waitForTimeout(600);
  r = await pg.evaluate(() => window.__http.filter(u => /upcitemdb/.test(u)).length);
  if (!r) throw new Error("a disc's barcode still goes to the barcode service");
  await pg.evaluate(() => window.Saga.close());
  console.log("ok  shelf: a book's ISBN goes to Books without UPCitemdb; a disc's barcode still uses it");
  // 2. reading speed: hours follow it, the days left don't
  await pg.evaluate(() => {
    const a = window.__app, d = n => Date.now() - n * 864e5;
    const b = a.books.add ? a.books.add({ title: "Long Road", authors: ["A. Writer"], pages: 600 }, "reading") : null;
    const bk = (b && (b.book || b)) || a.books.books.find(x => x.title === "Long Road");
    bk.status = "reading"; bk.currentPage = 100; bk.log = [{ t: d(20), p: 0 }, { t: d(10), p: 50 }, { t: d(1), p: 100 }]; a.books.save();
  });
  const t1 = await pg.evaluate(() => { const x = window.SagaExtras.timeData(); return { read: x.h.tot.read, left: x.left[2][2], pace: x.left[2][3] }; });
  if (!(t1.read > 0)) throw new Error("reading hours: " + JSON.stringify(t1));
  await pg.evaluate(() => { window.Saga.sheet(window.SagaExtras.timeHtml()); }); await pg.waitForTimeout(300);
  if (!/3 min a page/.test(await text())) throw new Error("speed chips shown");
  await pg.evaluate(() => document.querySelector('[data-action="xmpp"][data-v="3"]').click()); await pg.waitForTimeout(300);
  const t2 = await pg.evaluate(() => { const x = window.SagaExtras.timeData(); return { read: x.h.tot.read, left: x.left[2][2], pace: x.left[2][3], on: (document.querySelector('[data-action="xmpp"][aria-pressed="true"]') || {}).dataset }; });
  if (t2.read !== t1.read * 2 || t2.left !== t1.left * 2) throw new Error("hours double at 3 min a page: " + JSON.stringify([t1, t2]));
  if (Math.abs(t2.left / t2.pace - t1.left / t1.pace) > 1e-6) throw new Error("days left unchanged: " + JSON.stringify([t1, t2]));
  if (!t2.on || t2.on.v !== "3") throw new Error("the chip shows the speed chosen");
  await pg.evaluate(() => window.Saga.close());
  console.log("ok  reading speed: 3 min a page doubles the hours, the days left stay the same");
  // 3. the play timer
  const gid = await pg.evaluate(() => { const g = window.__app.games.add({ title: "Clockwork Tower", date: "2021-05-01", hours: 30 }, "backlog").game; window.__app.games.save(); return g.id; });
  await pg.evaluate(id => { window.__app.go("games"); window.Kit.mods.games.act("gopen", { dataset: { id } }); }, gid); await pg.waitForTimeout(300);
  await pg.evaluate(() => document.querySelector('[data-action="gtimerstart"]').click()); await pg.waitForTimeout(300);
  if (!/Timer on since/.test(await text())) throw new Error("timer on in the sheet");
  // 95 minutes later, the app closed and opened again (the timer lives in the settings)
  await pg.evaluate(() => { const t = JSON.parse(window.__app.db.get("gtimer")); t.t -= 95 * 60000; window.__app.db.set("gtimer", JSON.stringify(t)); window.Saga.close(); window.__app.go("games"); window.__app.render(); });
  await pg.waitForTimeout(400);
  let tx = await text();
  if (!/Now playing Clockwork Tower/.test(tx) || !/1 h 35 min/.test(tx)) throw new Error("the bar on Games: " + tx.slice(0, 400));
  await pg.evaluate(() => document.querySelector('.nextbox [data-action="gtimerstop"]').click()); await pg.waitForTimeout(400);
  // 0.9.3: Stop asks the minutes (prefilled with the timer's), then Save
  if ((await pg.evaluate(() => (document.querySelector("[data-gtimermins]") || {}).value)) !== "95") throw new Error("the stop form shows the timer's minutes");
  await pg.evaluate(() => document.querySelector('#overlay [data-action="gtimersave"]').click()); await pg.waitForTimeout(400);
  r = await pg.evaluate(id => { const g = window.__app.games.get(id); return { s: g.sessions, st: g.status, timer: window.__app.db.get("gtimer") }; }, gid);
  if (!r.s || r.s.length !== 1 || r.s[0].mins !== 95 || r.s[0].note !== "timer" || r.st !== "playing" || r.timer !== "null") throw new Error("stop and log: " + JSON.stringify(r));
  if (/Now playing/.test(await text())) throw new Error("the bar goes away");
  // left running for 20 h: 12 h logged
  await pg.evaluate(id => { window.__app.db.set("gtimer", JSON.stringify({ id, t: Date.now() - 20 * 3600e3 })); window.Kit.mods.games.act("gopen", { dataset: { id } }); }, gid); await pg.waitForTimeout(300);
  await pg.evaluate(() => document.querySelector('#overlay [data-action="gtimerstop"]').click()); await pg.waitForTimeout(300);
  // the minutes start at 12 h (the cap); typed minutes win: 90
  if ((await pg.evaluate(() => (document.querySelector("[data-gtimermins]") || {}).value)) !== "720") throw new Error("a 20 h timer offers 12 h");
  await pg.evaluate(() => { document.querySelector("[data-gtimermins]").value = "90"; document.querySelector('#overlay [data-action="gtimersave"]').click(); }); await pg.waitForTimeout(400);
  r = await pg.evaluate(id => window.__app.games.get(id).sessions.map(s => s.mins), gid);
  if (r.join() !== "95,90") throw new Error("typed minutes: " + r);
  // cancel logs nothing
  await pg.evaluate(() => document.querySelector('#overlay [data-action="gtimerstart"]').click()); await pg.waitForTimeout(200);
  await pg.evaluate(() => document.querySelector('#overlay [data-action="gtimercancel"]').click()); await pg.waitForTimeout(200);
  r = await pg.evaluate(id => window.__app.games.get(id).sessions.length, gid);
  if (r !== 2) throw new Error("cancel logged something");
  console.log("ok  play timer: survives a restart, the bar on Games, Stop asks the minutes (95), a 20 h timer offers 12 h and typed minutes win, cancel logs nothing");
  if (errs.length) throw new Error("page errors: " + errs.join(" | "));
  console.log("ALL OK");
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
