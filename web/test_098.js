// 0.9.3: the release radar. A made-up sheet (CSV, columns in a shuffled order) with films, a series, a game, a book, a
// disc edition and a Doctor Who release: read by the daily job, matched by IMDb ID, Steam ID, ISBN or title, shown on
// title, game and book pages and in the Home card; moved dates noticed; the copy buttons for the agents' tabs. Run: node test_098.js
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
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const CSV = (moved) => [
  "Kind,Title,Date,Connected to,Release,Country,Certainty,Service,Trust %,Source,First listed,Last reported,Previous dates,IMDb ID",
  `Film,Glass Harbour,'${moved ? day(9) : day(3)},,Digital,Italy,Confirmed,Apple TV,80,https://example.org/a,'2026-12-01,'2026-12-01,,tt9000001`,
  `Film,Glass Harbour 2,'2027-06,Glass Harbour,Cinema,US,Estimate,,40,,'2026-12-01,'2026-12-01,,tt9000099`,
  `Series,"The Quiet Line, Season 3",'${day(1)},The Quiet Line,Season premiere,UK,Confirmed,BBC,90,,'2026-12-01,'2026-12-01,,tt9000003`,
  `Game,Stone Quest Remake,'${day(12)},Stone Quest,Remake,Worldwide,Confirmed,PS5 · PC,85,,'2026-12-01,'2026-12-01,,steam:4242`,
  `Book,Long Road 2,'${day(20)},Long Road,Next volume,Italy,Confirmed,Mondadori,70,,'2026-12-01,'2026-12-01,,isbn:9780000000019`,
  `Disc,Paper Moonrise,'${day(25)},,4K UHD,Italy,"Confirmed, Italian audio",Plaion,75,,'2026-12-01,'2026-12-01,,tt9000002`,
  `Who,The Silent Archive,'${day(5)},Eighth Doctor · Audio,Audio box set,UK,Confirmed,Big Finish,95,,'2026-12-01,'2026-12-01,,`,
  `Film,Someone Else's Film,'${day(2)},,Cinema,Italy,Confirmed,,60,,'2026-12-01,'2026-12-01,,tt9555555`,
].join("\n");
(async () => {
  const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost"] });
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 } });
  await ctx.addInitScript(mock, { ls: {}, files: {} });
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(String(e)));
  await pg.goto(BASE() + "/index.html");
  await pg.waitForFunction(() => window.__app && window.SagaRadar && window.Kit.mods.radar, null, { timeout: 60000 }); await pg.waitForTimeout(800);
  const text = () => pg.evaluate(() => document.body.innerText + "\n" + ((document.getElementById("overlay") || {}).textContent || ""));
  // made-up library: the film, a series, the disc's film, a game, a book
  const ids = await pg.evaluate(() => {
    const a = window.__app;
    const f = a.lib.add({ type: "movie", title: "Glass Harbour", year: 2011, imdb: "tt9000001" }, "watchlist");
    a.lib.add({ type: "movie", title: "Paper Moonrise", year: 1999, imdb: "tt9000002", rating: 8 }, "watched");
    a.lib.add({ type: "show", title: "The Quiet Line", year: 2018, imdb: "tt9000003" }, "watching"); a.lib.save();
    const g = a.games.add({ title: "Stone Quest", date: "2019-03-01", hours: 20, steam: 777, platform: "PC", franchise: "Stone" }, "done").game; a.games.save();
    const r = a.books.add({ title: "Long Road", authors: ["A. Writer"], pages: 300, series: "Long Road", isbn13: "9780000000002" }, "read"); a.books.save();
    window.SagaShelf.add({ title: "Paper Moonrise", fmt: "Blu-ray", year: 1999, ean: "5050000000001", kind: "film" });
    return { film: (f.item || f).id, game: g.id, book: (r.book || r).id };
  });
  // 1. no link: nothing shows, Settings offers the guide
  if (await pg.evaluate(() => window.SagaRadar.hasLink())) throw new Error("no link in a clean install");
  await pg.evaluate(() => { window.__app.go("settings"); const b = document.querySelector('[data-action="setgroup"][data-v="accounts"]'); if (b) b.click(); }); await pg.waitForTimeout(300);
  if (!/Release radar/.test(await text()) || !/Set up your own radar/.test(await text())) throw new Error("Settings › Accounts: the radar section");
  await pg.evaluate(() => document.querySelector('[data-action="radarguide"]').click()); await pg.waitForTimeout(200);
  if (!/Copy the agent's instructions/.test(await text()) || !/Copy for the Games tab/.test(await text())) throw new Error("the guide");
  console.log("ok  without a link: nothing shown; Settings has the section and the guide (instructions, columns, copy buttons)");
  // 2. a link, read by the daily job (the sheet is answered by a made-up CSV); Settings closed first (leaving it saves its fields)
  await pg.evaluate(() => { window.Saga.close(); window.__app.go("home"); });
  await pg.evaluate(csv => {
    window.__csv = csv; const N = window.__app.Native, h0 = N.http; window.__asked = [];
    N.http = async (m, u, o) => { if (/docs\.google\.com/.test(u)) { window.__asked.push(u); return { status: 200, headers: {}, body: window.__csv }; } return h0(m, u, o); };
    window.__notified = []; N.notify = (id, t, x) => window.__notified.push([t, x]);
    window.__app.db.set("radar_url", "https://docs.google.com/spreadsheets/d/1FakeSheetIdForTheTestOnly0123456789abc/edit#gid=0");
  }, CSV(false));
  await pg.evaluate(() => window.__sagaAuto._jobs.radar());
  let r = await pg.evaluate(() => ({ asked: window.__asked, n: window.SagaRadar.rows().length, kinds: window.SagaRadar.rows().map(x => x.kind).join(",") }));
  if (r.n !== 8 || !/gviz\/tq\?tqx=out:csv&sheet=Releases/.test(r.asked[0] || "") || r.kinds !== "Film,Film,Series,Game,Book,Disc,Who,Film") throw new Error("read by the job: " + JSON.stringify(r));
  console.log("ok  the daily job reads the sheet's Releases tab as CSV: 8 rows, columns found by name in any order, kinds read");
  // 3. title, game and book pages
  await pg.evaluate(id => { window.__app.go("library"); const b = document.createElement("button"); b.dataset.action = "libopen"; b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, ids.film); await pg.waitForTimeout(400);
  let tx = await text();
  if (!/Release dates/.test(tx) || !/Digital · Italy · Apple TV/.test(tx) || !/Glass Harbour 2/.test(tx) || !/June 2027/.test(tx)) throw new Error("film page: " + tx.slice(0, 600));
  await pg.evaluate(() => window.Saga.close());
  const pm = await pg.evaluate(() => { const it = window.__app.lib.all().find(x => x.title === "Paper Moonrise"); return window.SagaRadar.libLine(it); });
  if (!/4K UHD · Italy · Plaion/.test(pm.replace(/<[^>]+>/g, ""))) throw new Error("disc edition on the film's page: " + pm);
  await pg.evaluate(id => { window.__app.go("games"); window.Kit.mods.games.open(id); }, ids.game); await pg.waitForTimeout(300);
  if (!/Stone Quest Remake/.test(await text()) || !/Remake · Worldwide · PS5 · PC/.test(await text())) throw new Error("game page");
  await pg.evaluate(id => { window.Saga.close(); window.__app.go("books"); window.Kit.mods.books.open(id); }, ids.book); await pg.waitForTimeout(300);
  if (!/Long Road 2/.test(await text()) || !/Next volume · Italy · Mondadori/.test(await text())) throw new Error("book page");
  await pg.evaluate(() => window.Saga.close());
  console.log("ok  pages: the film (its date and its sequel's), the disc edition on the film it's for, the game's remake (by series), the book's next volume");
  // 4. the Home card: the next 30 days of what's yours (not a stranger's film), today/tomorrow named
  await pg.evaluate(() => window.__app.go("home")); await pg.waitForTimeout(400);
  tx = await pg.evaluate(() => document.querySelector("main#view").innerText);
  for (const want of ["Release radar", "Glass Harbour", "The Quiet Line, Season 3", "Tomorrow", "Stone Quest Remake", "Long Road 2", "Paper Moonrise"]) if (!tx.includes(want)) throw new Error(`Home card: ${want} missing\n` + tx.slice(0, 900));
  if (tx.includes("Someone Else's Film")) throw new Error("Home card: a film not in the library");
  console.log("ok  Home card: the next 30 days of films, series, games, books and discs of yours; not other films");
  // 5. a date moved: noticed, on the card, notified only when asked
  await pg.evaluate(csv => { window.__csv = csv; window.__app.db.set("radar_at", "0"); }, CSV(true));
  await pg.evaluate(() => window.__sagaAuto._jobs.radar());
  if (await pg.evaluate(() => window.__notified.length)) throw new Error("notified with notifications off");
  await pg.evaluate(csv => { window.__csv = csv; window.__app.db.set("radar_at", "0"); window.__app.db.set("radar_notify", "1"); }, CSV(false));
  await pg.evaluate(() => window.__sagaAuto._jobs.radar());
  r = await pg.evaluate(() => window.__notified.slice(-1)[0]);
  if (!r || !/Glass Harbour: date moved/.test(r[0])) throw new Error("notified when on: " + JSON.stringify(r));
  await pg.evaluate(() => { window.__app.go("home"); window.__app.render(); }); await pg.waitForTimeout(300);
  if (!/moved/.test(await pg.evaluate(() => document.querySelector("main#view").innerText))) throw new Error("moved on the card");
  console.log("ok  a moved date: noticed, on the Home card, notified only with Notify me on");
  // 6. copy for the agents' tabs
  r = await pg.evaluate(() => ({ g: window.SagaRadar.gamesTsv(), b: window.SagaRadar.booksTsv(), s: window.SagaRadar.shelfTsv(), t: window.SagaRadar.titlesTsv() }));
  if (r.g !== "Stone Quest\tPC\t2019\tDone\t3\t777\tStone") throw new Error("games rows: " + JSON.stringify(r.g));
  if (!/^Long Road\tA\. Writer\tLong Road\tRead\t3\t9780000000002\tBook$/.test(r.b)) throw new Error("books rows: " + JSON.stringify(r.b));
  if (r.s !== "Paper Moonrise\tBlu-ray\t1999\ttt9000002\tyes") throw new Error("shelf rows: " + JSON.stringify(r.s));
  if (!/Glass Harbour\tFilm\t2011\tTo watch\t1\ttt9000001/.test(r.t)) throw new Error("titles rows: " + JSON.stringify(r.t));
  console.log("ok  copy for the agents: Games, Books, Shelf and Titles rows, tab-separated in the tabs' column order");
  // 7. a sheet that isn't shared answers with a sign-in page: said plainly
  await pg.evaluate(() => { window.__csv = "<!DOCTYPE html><html><body>Sign in</body></html>"; window.__app.db.set("radar_at", "0"); });
  r = await pg.evaluate(() => window.SagaRadar.fetchNow());
  if (r.ok || !/anyone with the link/.test(r.error)) throw new Error("not shared: " + JSON.stringify(r));
  if (await pg.evaluate(() => window.SagaRadar.rows().length) !== 8) throw new Error("a failed read keeps the rows");
  console.log("ok  a sheet that isn't shared: a plain message, and the last rows are kept");
  if (errs.length) throw new Error("page errors: " + errs.join(" | "));
  console.log("ALL OK");
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
