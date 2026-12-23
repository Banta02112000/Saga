// 0.9.3: Home cards (rate what you finished, still going?), Tonight's filters, shelf badges and sequel order, estimated time
// to beat, Amazon links shared to Saga, shelf and radar in Search everything, Get started without keys, and the AI
// dialog's repair prompt. Fake phone bridge, made-up data. Run: node test_101.js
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
const ago = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
(async () => {
  const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost"] });
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 } });
  await ctx.addInitScript(mock, { ls: {}, files: {} });
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(String(e)));
  await pg.goto(BASE() + "/index.html");
  await pg.waitForFunction(() => window.__app && window.SagaExtras && window.SagaShelf, null, { timeout: 60000 }); await pg.waitForTimeout(900);
  const view = () => pg.evaluate(() => document.querySelector("main#view").innerText);
  const text = () => pg.evaluate(() => document.body.innerText + "\n" + ((document.getElementById("overlay") || {}).textContent || ""));
  // 1. a new install: Get started says a TMDB key is optional and what works without it
  let tx = await text();
  if (!/Add a TMDB key \(optional\)/.test(tx) || !/Without it Saga still works/.test(tx)) throw new Error("Get started: " + tx.slice(0, 300));
  console.log("ok  a new install: Get started says the TMDB key is optional and what works without one");
  // made-up library
  await pg.evaluate(() => {
    const ago = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    const a = window.__app;
    const f = a.lib.add({ type: "movie", title: "Glass Harbour", year: 2011, runtime: 100, imdb: "tt9000001" }, "watched"); (f.item || f).watches = [ago(5)];
    a.lib.add({ type: "movie", title: "Long Ago Film", year: 1990, runtime: 90, imdb: "tt9000004", rating: 9 }, "watched");
    const lf = a.lib.all().find(x => x.title === "Long Ago Film"); lf.watches = ["2019-01-01"];
    const s = a.lib.add({ type: "show", title: "The Quiet Line", year: 2018, imdb: "tt9000003", epl: [[1, 1, "2018-01-01", "P", 45], [1, 2, "2018-01-08", "D", 44]] }, "watching"); (s.item || s).eps = { "1:1": ago(3), "1:2": ago(2) };
    const old = a.lib.add({ type: "show", title: "Dusty Show", year: 2015, imdb: "tt9000005", epl: [[1, 1, "2015-01-01", "P", 45], [1, 2, "2015-01-08", "D", 44]] }, "watching"); (old.item || old).eps = { "1:1": ago(100) };
    a.lib.add({ type: "movie", title: "Owned Film", year: 2001, runtime: 95, imdb: "tt9000006" }, "watchlist");
    a.lib.save();
    const G = window.GamesCore;
    for (let i = 0; i < 6; i++) a.games.add({ title: "Filler " + i, date: "2010-01-01", hours: 10 * (i + 1), platform: "PC" }, "done").game.rating = 7;
    const nh = a.games.add({ title: "No Hours Game", date: "2020-01-01", platform: "PC" }, "backlog").game; nh.next = true;
    const p1 = a.games.add({ title: "Saga Part One", date: "2012-01-01", hours: 10, franchise: "Saga Parts", platform: "PC" }, "backlog").game;
    const p2 = a.games.add({ title: "Saga Part Two", date: "2015-01-01", hours: 10, franchise: "Saga Parts", platform: "PC" }, "backlog").game; p2.next = true; void p1;
    const fin = a.games.add({ title: "Finished Unrated", date: "2016-01-01", hours: 10, platform: "PC" }, "done").game; fin.plays = [ago(4)]; fin.rating = 0;
    a.games.save();
    const r = a.books.add({ title: "Stuck Book", authors: ["A"], pages: 300 }, "reading"); const b = r.book || r; b.log = [{ t: Date.now() - 90 * 864e5, p: 20 }]; b.currentPage = 20; a.books.save();
    window.SagaShelf.add({ title: "Owned Film", fmt: "4K UHD", year: 2001, ean: "5050000000002", kind: "film" });
    const sh = window.SagaShelf.list()[0]; sh.ref = { lib: a.lib.all().find(x => x.title === "Owned Film").id }; a.db.set("shelf", JSON.stringify(window.SagaShelf.list()));
  });
  // 2. Home cards
  await pg.evaluate(() => { window.__app.go("home"); window.__app.render(); }); await pg.waitForTimeout(400);
  tx = await view();
  for (const w of ["Rate what you finished", "Glass Harbour", "The Quiet Line", "Finished Unrated", "Still going?", "Dusty Show", "Stuck Book"]) if (!tx.includes(w)) throw new Error(`Home: ${w} missing\n${tx.slice(tx.indexOf("Rate what"), tx.indexOf("Rate what") + 900)}`);
  if (/Long Ago Film/.test(tx.split("Still going?")[0].split("Rate what you finished")[1] || "")) throw new Error("rated film in the rating card");
  await pg.evaluate(() => [...document.querySelectorAll('[data-action="stalest"][data-v="paused"]')].find(b => b.closest(".item").textContent.includes("Dusty Show")).click()); await pg.waitForTimeout(200);
  if (await pg.evaluate(() => window.__app.lib.all().find(x => x.title === "Dusty Show").status) !== "paused") throw new Error("Pause from the card");
  await pg.evaluate(() => [...document.querySelectorAll('[data-action="rateskip"]')].find(b => b.closest(".item").textContent.includes("Glass Harbour")).click()); await pg.waitForTimeout(200);
  if ((await view()).split("Rate what you finished")[1].split("\n").slice(0, 8).join(" ").includes("Glass Harbour")) throw new Error("× hides one");
  await pg.evaluate(() => document.querySelector('[data-action="stalelater"]').click()); await pg.waitForTimeout(200);
  if (/Still going\?/.test(await view())) throw new Error("Not now hides the card for a month");
  console.log("ok  Home: Rate what you finished (watched film, series up to date, finished game; × hides one), Still going? (Pause works, Not now waits a month)");
  // 3. Tonight: sequel waits; Owned filter with the shelf badge; Rewatch; estimated time left
  const picks = f => pg.evaluate(f => { window.__app.db.set("tonight_f", f); return window.SagaExtras.tonightPicks(120, {}).map(p => `${p.kind}:${p.title}:${p.why}`); }, f);
  let l = await picks("");
  if (l.some(x => x.includes("Saga Part Two"))) throw new Error("a sequel before its first part: " + l);
  if (await pg.evaluate(() => window.SagaExtras.waitsFor("game", window.__app.games.games.find(g => g.title === "Saga Part Two"))) !== "Saga Part One") throw new Error("waitsFor names the earlier part");
  l = await picks("owned");
  if (!l.some(x => /film:Owned Film:.*on your shelf \(4K UHD\)/.test(x)) || l.some(x => /series:/.test(x))) throw new Error("Owned: " + l);
  l = await picks("rewatch");
  if (!l.some(x => x.startsWith("film:Long Ago Film")) || l.some(x => /game:|book:/.test(x))) throw new Error("Rewatch: " + l);
  await pg.evaluate(() => window.__app.db.set("tonight_f", ""));
  const est = await pg.evaluate(() => window.GamesCore.estimateHours(window.__app.games.games, window.__app.games.games.find(g => g.title === "No Hours Game")));
  if (!est || est.from !== "your other PC games") throw new Error("estimated time: " + JSON.stringify(est));
  console.log(`ok  Tonight: a sequel waits for its first part; Owned (shelf badge), Rewatch; time to beat estimated (${est.h} h from ${est.from})`);
  // 4. Amazon shared; search everything finds the shelf
  await pg.evaluate(() => window.__shared("https://www.amazon.it/Glass-Harbour-Blu-ray-Edizione/dp/B0ABCDEFGH?ref=x")); await pg.waitForTimeout(400);
  if (await pg.evaluate(() => (document.querySelector('[data-input="allQ"]') || {}).value) !== "Glass Harbour") throw new Error("Amazon link: search all tabs for the name");
  await pg.evaluate(() => { const i = document.querySelector('[data-input="allQ"]'); i.value = "owned film"; i.dispatchEvent(new Event("input", { bubbles: true })); }); await pg.waitForTimeout(600);
  if (!/Your shelf · 1/.test(await text())) throw new Error("search: the shelf");
  await pg.evaluate(() => window.Saga.close());
  await pg.evaluate(() => window.__shared("https://www.amazon.it/dp/8804668237")); await pg.waitForTimeout(300);
  if (await pg.evaluate(() => window.Kit.mods.books.ui.sq) !== "9788804668237") throw new Error("Amazon ISBN-10 → Books");
  console.log("ok  Amazon links: a product searches every tab by its name, a book's ISBN-10 opens Books; Search everything finds your shelf");
  // 5. the AI dialog: a malformed answer offers a repair prompt
  const asked = pg.evaluate(() => window.BantaAI.ask({ title: "Test", prompt: "Answer with JSON", expect: "json" }).catch(() => "stopped"));
  await pg.waitForSelector(".bai-in", { timeout: 5000 });
  await pg.fill(".bai-in", "Sure! Here you go: no json at all");
  await pg.click('[data-a="ok"]'); await pg.waitForTimeout(150);
  if (!(await pg.$('[data-a="repair"]'))) throw new Error("repair button after a malformed answer");
  await pg.click('[data-a="repair"]'); await pg.waitForTimeout(150);
  const copied = await pg.evaluate(() => window.__copied || (window.Android && window.Android.__copied) || "");
  await pg.fill(".bai-in", '[{"ok":1}]'); await pg.click('[data-a="ok"]');
  const got = await asked;
  if (!/ok/.test(String(got))) throw new Error("a good answer after the repair: " + got);
  console.log(`ok  AI dialog: a malformed answer offers "Copy a repair prompt"${copied ? " (copied)" : ""}, then a good answer goes through`);
  if (errs.length) throw new Error("page errors: " + errs.join(" | "));
  console.log("ALL OK");
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
