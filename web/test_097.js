// 0.9.2: the reading timer (start, stop at a page, your real speed after 3 sessions), the timer notifications and a Stop
// tapped in them, the shelf's waiting list (out of lookups, tried again, found and unknown), and parsers reporting pages they
// can't read. Fake phone bridge, made-up data. Run: node test_097.js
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
  // the phone's timer notification, recorded
  await ctx.addInitScript(() => { window.__notes = []; const add = () => { if (window.Android && !window.Android.timerShow) { window.Android.timerShow = (k, t, x, s, l) => window.__notes.push(["show", k, t, l]); window.Android.timerHide = k => window.__notes.push(["hide", k]); } else setTimeout(add, 5); }; add(); });
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(String(e)));
  await pg.goto(BASE() + "/index.html");
  await pg.waitForFunction(() => window.__app && window.SagaShelf && window.Kit.mods.books, null, { timeout: 60000 }); await pg.waitForTimeout(800);
  const text = () => pg.evaluate(() => document.body.innerText + "\n" + ((document.getElementById("overlay") || {}).textContent || ""));
  // 1. the reading timer
  const bid = await pg.evaluate(() => { const a = window.__app; const r = a.books.add({ title: "Long Road", authors: ["A. Writer"], pages: 400 }, "reading"); const b = r.book || r; b.currentPage = 50; a.books.save(); return b.id; });
  await pg.evaluate(id => { window.__app.go("books"); window.Kit.mods.books.open(id); }, bid); await pg.waitForTimeout(300);
  if (!/Time 3 sessions and Saga learns how fast you read/.test(await text())) throw new Error("the timer offer on a book");
  const n0 = await pg.evaluate(() => window.__notes.length);
  await pg.evaluate(() => document.querySelector('#overlay [data-action="btimerstart"]').click());
  // (a slow machine can post other notes around it, such as a game timer's "hide": look for the book's own note)
  await pg.waitForFunction(k => window.__notes.slice(k).some(x => x[0] === "show" && x[1] === "book"), n0, { timeout: 5000 }).catch(() => {});
  let n = await pg.evaluate(k => window.__notes.slice(k).filter(x => x[1] === "book").slice(-1)[0], n0);
  if (!n || n[0] !== "show" || n[1] !== "book" || n[3] !== "Stop") throw new Error("notification while reading: " + JSON.stringify(n));
  const session = async (mins, toPage) => {
    await pg.evaluate(([m]) => { const t = JSON.parse(window.__app.db.get("btimer")); t.t -= m * 60000; window.__app.db.set("btimer", JSON.stringify(t)); }, [mins]);
    await pg.evaluate(id => { window.Kit.mods.books.open(id); }, bid); await pg.waitForTimeout(150);
    await pg.evaluate(() => document.querySelector('#overlay [data-action="btimerstop"]').click()); await pg.waitForTimeout(150);
    await pg.evaluate(p => { document.querySelector("[data-btimerpage]").value = String(p); document.querySelector('#overlay [data-action="btimersave"]').click(); }, toPage); await pg.waitForTimeout(200);
  };
  await session(30, 70);
  let b = await pg.evaluate(id => window.__app.books.get(id), bid);
  if (b.currentPage !== 70 || !b.timed || b.timed.length !== 1 || b.timed[0].p0 !== 50 || b.timed[0].p1 !== 70) throw new Error("a session saved: " + JSON.stringify([b.currentPage, b.timed]));
  if (!(await pg.evaluate(() => window.__notes.slice(-6).some(x => x[0] === "hide" && x[1] === "book")))) throw new Error("the notification goes when stopped");
  for (const [m, p] of [[40, 90], [20, 100]]) { await pg.evaluate(() => document.querySelector('#overlay [data-action="btimerstart"]').click()); await pg.waitForTimeout(150); await session(m, p); }
  const sp = await pg.evaluate(() => { const x = window.SagaExtras.timeData(); window.Saga.sheet(window.SagaExtras.timeHtml()); return x; });
  const tx = await text();
  if (!/1\.8 min a page<\/b>|1\.8 min a page, measured from 3 timed reading sessions/.test(tx + await pg.evaluate(() => document.getElementById("overlay").innerHTML))) throw new Error("measured speed shown: " + tx.slice(0, 300));
  void sp;
  console.log("ok  reading timer: notification while it runs, Stop asks the page, 3 sessions (90 min, 50 pages) give 1.8 min a page in Where your time goes");
  // 2. Stop tapped in a notification: a game logged up to the tap; a book stopped at the tap, asking the page
  const gid = await pg.evaluate(() => { const g = window.__app.games.add({ title: "Clockwork Tower", date: "2021-05-01", hours: 30 }, "backlog").game; window.__app.games.save(); return g.id; });
  await pg.evaluate(id => { window.Saga.close(); window.__app.go("games"); window.Kit.mods.games.act("gopen", { dataset: { id } }); }, gid); await pg.waitForTimeout(200);
  const g0 = await pg.evaluate(() => window.__notes.length);
  await pg.evaluate(() => document.querySelector('#overlay [data-action="gtimerstart"]').click());
  await pg.waitForFunction(k => window.__notes.slice(k).some(x => x[0] === "show" && x[1] === "game"), g0, { timeout: 5000 }).catch(() => {});
  n = await pg.evaluate(k => window.__notes.slice(k).filter(x => x[1] === "game").slice(-1)[0], g0);
  if (!n || n[1] !== "game" || n[3] !== "Stop and log") throw new Error("notification while playing: " + JSON.stringify(n));
  await pg.evaluate(() => { const t = JSON.parse(window.__app.db.get("gtimer")); t.t -= 90 * 60000; window.__app.db.set("gtimer", JSON.stringify(t)); localStorage.setItem("f:pending_actions.json", JSON.stringify([{ op: "timer_stop", kind: "game", ms: t.t + 45 * 60000 }])); window.__resumed(); });
  await pg.waitForTimeout(400);
  let r = await pg.evaluate(id => ({ s: window.__app.games.get(id).sessions, t: window.__app.db.get("gtimer") }), gid);
  if (!r.s || r.s.length !== 1 || r.s[0].mins !== 45 || r.t !== "null") throw new Error("game stopped from the notification at the tap (45 min, not 90): " + JSON.stringify(r));
  await pg.evaluate(id => { window.Saga.close(); window.Kit.mods.books.open(id); }, bid); await pg.waitForTimeout(150);
  await pg.evaluate(() => document.querySelector('#overlay [data-action="btimerstart"]').click()); await pg.waitForTimeout(150);
  await pg.evaluate(() => { window.Saga.close(); const t = JSON.parse(window.__app.db.get("btimer")); t.t -= 60 * 60000; window.__app.db.set("btimer", JSON.stringify(t)); localStorage.setItem("f:pending_actions.json", JSON.stringify([{ op: "timer_stop", kind: "book", ms: t.t + 25 * 60000 }])); window.__resumed(); });
  await pg.waitForTimeout(400);
  if (!/25 min of reading/.test(await text())) throw new Error("book stopped at the tap asks the page: " + (await text()).slice(0, 300));
  await pg.evaluate(() => { document.querySelector("[data-btimerpage]").value = "110"; document.querySelector('#overlay [data-action="btimersave"]').click(); }); await pg.waitForTimeout(200);
  b = await pg.evaluate(id => window.__app.books.get(id), bid);
  const last = b.timed[b.timed.length - 1];
  if (Math.round((last.t1 - last.t0) / 60000) !== 25 || last.p1 !== 110) throw new Error("book session up to the tap: " + JSON.stringify(last));
  console.log("ok  Stop in a notification: the game is logged up to the tap (45 of 90 min); the book stops at the tap and asks the page");
  // 3. the shelf's waiting list
  await pg.evaluate(() => {
    window.__notified = []; const N = window.__app.Native; N.notify = (id, t, x) => window.__notified.push([t, x]);
    window.__upc = { mode: "429" }; const http0 = N.http;
    N.http = async (m, u, o) => {
      if (/upcitemdb/.test(u)) {
        if (window.__upc.mode === "429") return { status: 429, headers: {}, body: "" };
        const code = (u.match(/upc=(\d+)/) || [])[1];
        if (code === "5050000000017") return { status: 200, headers: {}, body: JSON.stringify({ items: [{ title: "Glass Harbour (Blu-ray) [2011]" }] }) };
        return { status: 200, headers: {}, body: JSON.stringify({ items: [] }) };
      }
      return http0(m, u, o);
    };
  });
  await pg.evaluate(async () => { await window.SagaShelf.fromCode("5050000000017"); await window.SagaShelf.fromCode("5050000000024"); await window.SagaShelf.fromCode("5050000000017"); });
  r = await pg.evaluate(() => window.SagaShelf.waitList().map(w => w.ean));
  if (r.join() !== "5050000000017,5050000000024") throw new Error("out of lookups: both on the waiting list, once each: " + r);
  if (!/Waiting for a lookup/.test(await text())) throw new Error("the list on Your shelf");
  await pg.evaluate(() => { window.__upc.mode = "ok"; window.__app.db.set("shelf_wait_at", "0"); });
  await pg.evaluate(() => window.__sagaAuto && window.__sagaAuto._jobs ? window.__sagaAuto._jobs.shelfWait() : window.SagaShelf.retryWaiting());
  await pg.waitForTimeout(300);
  r = await pg.evaluate(() => ({ shelf: window.SagaShelf.list().map(e => `${e.title}|${e.fmt}|${e.ean}`), wait: window.SagaShelf.waitList(), note: window.__notified.slice(-1)[0] }));
  if (!r.shelf.includes("Glass Harbour|Blu-ray|5050000000017")) throw new Error("found: on the shelf: " + JSON.stringify(r));
  if (r.wait.length !== 1 || r.wait[0].ean !== "5050000000024" || !r.wait[0].unknown) throw new Error("unknown: stays, marked: " + JSON.stringify(r.wait));
  if (!r.note || !/1 scan looked up/.test(r.note[0]) || !/Glass Harbour \(Blu-ray\)/.test(r.note[1]) || !/1 it doesn't know/.test(r.note[1])) throw new Error("notification: " + JSON.stringify(r.note));
  console.log("ok  waiting list: out of lookups saves the scan (once), the daily job finds one (on the shelf, notified) and marks the other unknown");
  // 4. parsers report pages they can't read
  await pg.evaluate(() => window.SagaSources._reset());
  r = await pg.evaluate(async () => {
    const N = window.__app.Native, http0 = N.http, S = window.SagaSources;
    N.http = async (m, u, o) => /justwatch/.test(u) ? { status: 200, headers: {}, body: JSON.stringify({ data: { somethingNew: {} } }) } : http0(m, u, o);
    const C = window.Core;
    const out = [];
    for (let i = 0; i < 3; i++) { try { await (C && C.justWatch ? C.justWatch(N.http, "IT", { title: "Glass Harbour", year: 2011 }, { imdb: "tt9000001" }) : null); } catch (e) { out.push(e.message); } }
    return { down: S.down("JustWatch"), txt: S.text(), has: !!(C && C.justWatch), out };
  });
  if (r.has && !r.down) throw new Error("JustWatch answering in a new shape, 3 times: paused: " + JSON.stringify(r));
  console.log(r.has ? "ok  JustWatch answering in a shape Saga can't read, 3 times: page changed, paused" : "skip JustWatch parser check (no handle)");
  if (errs.length) throw new Error("page errors: " + errs.join(" | "));
  console.log("ALL OK");
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
