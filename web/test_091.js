// 0.9.0 on screen: time left on What next, the shelf, Time spent, Doctor Who rankings, the remakes one pair at a
// time (a swipe decides). Fake phone bridge, made-up data. Run: node test_091.js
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
  // made-up library: a series with episodes left, a game with a time to beat, a book with pages
  await pg.evaluate(() => {
    const a = window.__app, past = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
    const r = a.lib.add({ type: "show", title: "Harbour Lights", year: 2020, runtime: 40, epl: Array.from({ length: 10 }, (_, i) => [1, i + 1, past(300 - i), "Ep " + (i + 1), 40]) }, "watching");
    const it = r.item || a.lib.all().find(x => x.title === "Harbour Lights"); it.eps["1:1"] = past(2); it.eps["1:2"] = past(1); a.lib.save();
    const g = a.games.add({ title: "Stone Quest", date: "2019-03-01", hours: 20 }, "playing").game; g.sessions = [{ d: past(1), mins: 180 }]; a.games.save();
    a.games.add({ title: "Night Mansion", date: "1998-01-01", franchise: "Night", multiverse: "Night" }, "done"); a.games.add({ title: "Night Mansion", date: "2019-01-25", franchise: "Night", multiverse: "Night" }, "backlog"); a.games.save();
    a.go("home");
  });
  await pg.waitForTimeout(600);
  const home = await pg.evaluate(() => document.body.innerText + "\n" + ((document.getElementById("overlay") || {}).textContent || ""));
  if (!/8 to watch · 5 h 20 min left/.test(home)) throw new Error("series time left on What next: " + (home.match(/Harbour Lights[^\n]*\n[^\n]*/) || [""])[0]);
  if (!/about 17 h left/.test(home)) throw new Error("game time left on What next");
  console.log("ok  What next: episodes and hours left of a series, hours left of a game");
  // Time spent
  await pg.evaluate(() => document.querySelector('[data-action="xtonight"]').click()); await pg.waitForTimeout(300);
  const terr = await pg.evaluate(() => { try { window.SagaExtras.timeHtml(); return ""; } catch (e) { return e.stack; } }); if (terr) throw new Error("timeHtml: " + terr);
  await pg.evaluate(() => document.querySelector('[data-action="xtime"]').click()); await pg.waitForTimeout(500);
  let t = await pg.evaluate(() => document.body.innerText + "\n" + ((document.getElementById("overlay") || {}).textContent || ""));
  if (!/Time spent/.test(t) || !/What's waiting, at your pace/.test(t) || !/Playing: 17 h/.test(t)) throw new Error("time spent: " + t.slice(0, 600));
  if (!(await pg.evaluate(() => document.querySelectorAll("svg rect").length))) throw new Error("the 24 months drawn");
  await pg.evaluate(() => window.Saga.close()); console.log("ok  Time spent: totals, 24 months drawn, what's waiting");
  // the shelf: from the library, added by hand, on the series' page
  await pg.evaluate(() => window.__app.go("library")); await pg.waitForTimeout(400);
  await pg.evaluate(() => document.querySelector('[data-action="shelfopen"]').click()); await pg.waitForTimeout(300);
  await pg.evaluate(() => document.querySelector('[data-action="shelfaddform"]').click()); await pg.waitForTimeout(300);
  await pg.evaluate(() => { document.getElementById("shT").value = "Harbour Lights"; document.getElementById("shF").value = "Blu-ray"; document.querySelector('[data-action="shelfsave"]').click(); });
  await pg.waitForTimeout(400);
  t = await pg.evaluate(() => document.body.innerText + "\n" + ((document.getElementById("overlay") || {}).textContent || ""));
  if (!/1 on your shelf/.test(t) || !/1 Blu-ray/.test(t)) throw new Error("shelf: " + t.slice(0, 400));
  await pg.evaluate(() => { window.Saga.close(); const it = window.__app.lib.all().find(x => x.title === "Harbour Lights"); window.__app.go("library"); document.querySelector(`[data-action="libopen"][data-id="${it.id}"]`) ? document.querySelector(`[data-action="libopen"][data-id="${it.id}"]`).click() : null; });
  await pg.waitForTimeout(500);
  t = await pg.evaluate(() => document.body.innerText + "\n" + ((document.getElementById("overlay") || {}).textContent || ""));
  if (!/On your shelf: Blu-ray/.test(t)) throw new Error("the series' page says it's on your shelf");
  console.log("ok  shelf: opened from the library, a copy added by hand, shown on the series' page");
  // Doctor Who rankings (nothing rated: says how)
  await pg.evaluate(() => { window.__app.go("timeline"); }); await pg.waitForTimeout(500);
  const rk = await pg.evaluate(() => { const b = document.querySelector('[data-action="tlranks"]'); if (b) b.click(); return !!b; });
  if (rk) { await pg.waitForTimeout(300); t = await pg.evaluate(() => document.body.innerText + "\n" + ((document.getElementById("overlay") || {}).textContent || "")); if (!/rankings/i.test(t)) throw new Error("rankings sheet"); await pg.evaluate(() => window.Saga.close()); console.log("ok  Doctor Who: Your rankings opens"); }
  else console.log("ok  Doctor Who: overview not on screen in this layout (rankings tested in test_090)");
  // remakes one at a time: a swipe right joins them
  await pg.evaluate(() => { window.__app.go("games"); }); await pg.waitForTimeout(400);
  await pg.evaluate(() => window.Kit.mods.games.act("gcone", { dataset: {} }));
  await pg.waitForTimeout(400);
  t = await pg.evaluate(() => document.body.innerText + "\n" + ((document.getElementById("overlay") || {}).textContent || ""));
  if (!/Possible remakes · 1 left/.test(t)) throw new Error("one pair: " + t.slice(0, 300));
  const box = await pg.evaluate(() => { const r = document.getElementById("gcone").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await pg.mouse.move(box.x, box.y); await pg.mouse.down(); await pg.mouse.move(box.x + 80, box.y, { steps: 4 }); await pg.mouse.move(box.x + 160, box.y, { steps: 4 }); await pg.mouse.up();
  await pg.waitForTimeout(500);
  t = await pg.evaluate(() => document.body.innerText + "\n" + ((document.getElementById("overlay") || {}).textContent || ""));
  if (!/1 decided/.test(t)) throw new Error("swiped: " + t.slice(0, 300));
  const v = await pg.evaluate(() => { const g = window.__app.games.games.find(x => x.title === "Night Mansion" && /^1998/.test(x.date)); return g && (g.versions || []).map(x => x.kind + " " + String(x.date).slice(0, 4)); });
  if (!v || !v.includes("remake 2019")) throw new Error("joined as a remake: " + JSON.stringify(v));
  console.log("ok  remakes one at a time: a swipe right joins the pair as a remake");
  if (errs.length) throw new Error("page errors: " + errs.join(" | "));
  console.log("ALL OK");
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
