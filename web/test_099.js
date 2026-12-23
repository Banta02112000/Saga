// 0.9.3: backup round trip. A rich made-up library (series with episodes and notes, games with sessions and a "not the
// same game" mark, books with reading logs and timed sessions, Italian accents, shelf, goals, radar link) saved as a
// password-locked backup, restored into a fresh install: everything comes back the same. Run: node test_099.js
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
const snap = () => {
  const a = window.__app, S = window.SagaShelf;
  // what a fresh install looks up by itself after a restore (posters) isn't the backup's business
  const strip = o => JSON.parse(JSON.stringify(o, (k, v) => (k === "updated" || k === "_fi" || k === "poster" ? undefined : v)));
  return strip({
    lib: a.lib.all().slice().sort((p, q) => p.title.localeCompare(q.title)),
    games: a.games.games.slice().sort((p, q) => (p.title + p.date).localeCompare(q.title + q.date)), notSame: (a.games.meta || {}).notSame || {},
    books: a.books.books.slice().sort((p, q) => p.title.localeCompare(q.title)),
    shelf: S ? S.list() : [], goals: a.db.get("goals", ""), radar: a.db.get("radar_url", ""), mpp: a.db.get("read_mpp", ""),
  });
};
(async () => {
  const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost"] });
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 412, height: 915 } }); await ctx.addInitScript(mock, { ls: {}, files: {} }); const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(String(e))); await pg.goto(BASE() + "/index.html"); await pg.waitForFunction(() => window.__app && window.SagaShelf, null, { timeout: 60000 }); await pg.waitForTimeout(700); return { ctx, pg, errs }; };
  const A1 = await open();
  await A1.pg.evaluate(() => {
    const a = window.__app;
    const f = a.lib.add({ type: "movie", title: "Città di vetro", year: 2011, runtime: 112, imdb: "tt9000001", rating: 8 }, "watched"); (f.item || f).watches = ["2026-03-01", "2026-11-02"]; (f.item || f).notes = "Vista con Tessa · perché sì";
    const s = a.lib.add({ type: "show", title: "The Quiet Line", year: 2018, imdb: "tt9000003", epl: [[1, 1, "2018-01-01", "Pilot", 45], [1, 2, "2018-01-08", "Due", 44]] }, "watching"); (s.item || s).eps = { "1:1": "2024-01-01" };
    a.lib.save();
    const g1 = a.games.add({ title: "Stone Quest", date: "2019-03-01", hours: 20, platform: "PC", franchise: "Stone" }, "playing").game;
    const g2 = a.games.add({ title: "Stone Quest", date: "1991-05-01", hours: 8, platform: "SNES" }, "done").game;
    window.GamesCore.logSession(g1, 95, "2026-12-01", "timer"); g2.plays = ["2020-02-02"]; g2.rating = 9;
    a.games.meta = a.games.meta || {}; a.games.meta.notSame = Object.assign(a.games.meta.notSame || {}, { [[g1.id, g2.id].sort().join("|")]: Date.now() });
    a.games.save();
    const r = a.books.add({ title: "Lunga strada", authors: ["Ànna Scrittrice"], pages: 300, series: "Strade", isbn13: "9780000000002" }, "reading"); const b = r.book || r;
    window.BooksCore.setPage(b, 40, Date.now() - 864e5 * 3); window.BooksCore.setPage(b, 90, Date.now() - 864e5);
    window.BooksCore.addTimed(b, Date.now() - 3600e3, Date.now() - 1800e3, 90, 110); b.currentPage = 110; a.books.save();
    window.SagaShelf.add({ title: "Città di vetro", fmt: "4K UHD", year: 2011, ean: "5050000000001", kind: "film" });
    a.db.set("goals", JSON.stringify([{ id: "g1", kind: "films", n: 50, year: 2026 }])); a.db.set("radar_url", "https://docs.google.com/spreadsheets/d/1FakeSheetIdForTheTestOnly0123456789abc/edit"); a.db.set("read_mpp", "2");
    a.db.flush && a.db.flush();
  });
  const before = await A1.pg.evaluate(snap);
  if (!Object.keys(before.notSame).length || !before.books[0].timed || !before.shelf.length) throw new Error("seeded: " + JSON.stringify(before).slice(0, 300));
  const locked = await A1.pg.evaluate(async () => window.__app.sealBackup(window.__app.bundle(), "pässwörd ☕"));
  if (!/"iv"/.test(locked) || /Città di vetro/.test(locked)) throw new Error("locked backup: encrypted, no titles in clear");
  console.log(`ok  a password-locked backup of a rich made-up library (${(locked.length / 1024).toFixed(1)} KB, nothing readable in it)`);
  // a fresh install, the password typed in its dialog
  const B1 = await open();
  const empty = await B1.pg.evaluate(() => window.__app.lib.all().length + window.__app.games.games.length + window.__app.books.books.length);
  if (empty) throw new Error("the second install starts empty");
  await B1.pg.evaluate(t => { window.__app.restoreFrom(t); }, locked);
  await B1.pg.waitForSelector("#overlay input[type=password]", { timeout: 5000 });
  await B1.pg.fill("#overlay input[type=password]", "wrong");
  await B1.pg.click("#dlgOk"); await B1.pg.waitForTimeout(700);
  if (await B1.pg.evaluate(() => window.__app.lib.all().length)) throw new Error("a wrong password restored something");
  await B1.pg.evaluate(t => { window.__app.restoreFrom(t); }, locked);
  await B1.pg.waitForSelector("#overlay input[type=password]", { timeout: 5000 });
  await B1.pg.fill("#overlay input[type=password]", "pässwörd ☕");
  await B1.pg.click("#dlgOk");
  await B1.pg.waitForSelector("#dlgOk", { timeout: 8000 }); await B1.pg.waitForTimeout(300);
  await B1.pg.click("#dlgOk"); await B1.pg.waitForTimeout(1500);
  const after = await B1.pg.evaluate(snap);
  const diffs = [];
  const walk = (x, y, path) => {
    if (JSON.stringify(x) === JSON.stringify(y)) return;
    if (x && y && typeof x === "object" && typeof y === "object") { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], path + "." + k); return; }
    diffs.push(`${path}: ${JSON.stringify(x)} → ${JSON.stringify(y)}`);
  };
  walk(before, after, "");
  if (diffs.length) throw new Error("restored differently:\n" + diffs.slice(0, 20).join("\n"));
  console.log("ok  restored into a fresh install with the password (a wrong one restores nothing): films, series with episodes and notes, games with sessions and not-the-same marks, books with logs and timed sessions, shelf, goals, radar link, accents: identical");
  for (const e of A1.errs.concat(B1.errs)) throw new Error("page error: " + e);
  console.log("ALL OK");
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
