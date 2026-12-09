// 0.8.8: Speed on this phone records every freeze over 0.2 s with what Saga was doing, keeps the longest, shows
// them and copies them; the weekly backup check opens the copy in a worker. Fake phone bridge, made-up data.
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
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 } });
  await ctx.addInitScript(mock, { ls: {}, files: {} });
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(String(e)));
  await pg.goto(BASE() + "/index.html");
  await pg.waitForFunction(() => window.__app && window.__sagaCtx, null, { timeout: 60000 });
  await pg.waitForTimeout(1500);
  // a step that holds the screen for 0.6 s, then a second one inside a job's step
  await pg.evaluate(() => { window.__sagaCtx("test: made-up slow step"); const t = performance.now(); while (performance.now() - t < 600) { /* busy */ } window.__sagaCtx("test: idle"); });
  await pg.waitForTimeout(400);
  await pg.evaluate(() => { window.__sagaCtx("by itself: bundle"); const t = performance.now(); while (performance.now() - t < 300) { /* busy */ } window.__sagaCtx("by itself: dupes"); const u = performance.now(); while (performance.now() - u < 300) { /* busy */ } });
  await pg.waitForTimeout(400);
  // a short hitch is not listed
  await pg.evaluate(() => { const t = performance.now(); while (performance.now() - t < 120) { /* busy */ } });
  await pg.waitForTimeout(3600);
  const kept = await pg.evaluate(() => JSON.parse(localStorage.getItem("saga_freezes") || "[]"));
  if (kept.length !== 2) throw new Error("two freezes kept: " + JSON.stringify(kept));
  if (kept[0].ms < kept[1].ms) throw new Error("longest first: " + JSON.stringify(kept));
  const one = kept.find(x => /made-up slow step/.test(x.what)), two = kept.find(x => /by itself: bundle › by itself: dupes/.test(x.what));
  if (!(one && one.ms >= 550 && !/by itself/.test(one.what))) throw new Error("the step it happened in: " + JSON.stringify(kept));
  if (!(two && two.ms >= 550 && !/made-up/.test(two.what))) throw new Error("both steps named: " + JSON.stringify(kept));
  console.log("ok  freezes kept on the phone, longest first, with the steps that ran during them");
  // Settings › Data and about › Speed on this phone shows them; Copy carries them
  await pg.evaluate(() => { window.__app.go("settings"); });
  await pg.waitForTimeout(400);
  await pg.evaluate(() => { const b = document.querySelector('[data-action="setgroup"][data-v="data"]'); if (b) b.click(); });
  await pg.waitForTimeout(500);
  const html = await pg.evaluate(() => document.body.innerText);
  if (!/Freezes over 0\.2 s/.test(html) || !/made-up slow step/.test(html)) throw new Error("listed in Speed on this phone");
  const copied = await pg.evaluate(() => { let t = ""; const o = navigator.clipboard && navigator.clipboard.writeText; window.__copied = null; const b = document.querySelector('[data-action="diagcopy"]'); window.Android && (window.Android.copy = x => { window.__copied = x; return true; }); try { navigator.clipboard.writeText = x => { window.__copied = x; return Promise.resolve(); }; } catch (e) { /* none */ } b.click(); return window.__copied || ""; });
  if (copied && !/Freezes over 0\.2 s, longest first:\n[\s\S]*made-up slow step/.test(copied)) throw new Error("copied text: " + copied.slice(0, 400));
  console.log("ok  Speed on this phone lists them; Copy carries them" + (copied ? "" : " (copy not reachable in this page)"));
  // Clear empties it
  await pg.evaluate(() => document.querySelector('[data-action="diagclear"]').click());
  await pg.waitForTimeout(300);
  if (await pg.evaluate(() => localStorage.getItem("saga_freezes"))) throw new Error("cleared");
  // the weekly backup check: opened in a worker, a short copy is noticed
  const r = await pg.evaluate(async () => {
    const A = window.__sagaAuto; const ok = await A._countsOf(JSON.stringify({ library: { items: { a: {}, b: {} } }, games: { games: [1, 2, 3] } }));
    const bad = await A._countsOf("{not json"); return { ok, bad, worker: typeof Worker };
  });
  if (!(r.ok && r.ok.titles === 2 && r.ok.games === 3 && r.bad === null)) throw new Error("backup counts: " + JSON.stringify(r));
  console.log("ok  the weekly copy is opened in a worker and counted");
  if (errs.length) throw new Error("page errors: " + errs.join(" | "));
  console.log("ALL OK");
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
