// 0.9.1: accessibility and Fold widths. axe-core on every theme (contrast, names, labels, tap targets of 24px) on Home,
// Library, Games, Settings and a title; nothing off the edge on the cover screen at 100/130/150%; folding and unfolding
// with a title open; the side panel switch. Fake phone bridge, made-up data. Run: node test_093.js (needs axe-core)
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
let AXE_PATH; try { AXE_PATH = require.resolve("axe-core/axe.min.js"); } catch (e) { AXE_PATH = "/tmp/axe/node_modules/axe-core/axe.min.js"; }
const AXE = fs.readFileSync(AXE_PATH, "utf8");
const seed = () => { const a = window.__app; for (let i = 0; i < 6; i++) a.lib.add({ type: "movie", title: "A rather long film title number " + i, year: 2000 + i, runtime: 100 }, i % 2 ? "watched" : "watchlist"); a.lib.save(); a.games.add({ title: "Stone Quest: The Very Long Subtitle Edition", date: "2019-03-01", hours: 20 }, "playing"); a.games.save(); };
const show = ([sec, z]) => { window.Saga.close(); document.documentElement.style.zoom = z || "1"; if (sec === "sheet") { window.__app.go("library"); const b = document.querySelector('[data-action="libopen"]'); if (b) b.click(); } else window.__app.go(sec); };
(async () => {
  const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost"] });
  const errs = [];
  // 1. axe on the cover screen, every theme
  {
    const ctx = await browser.newContext({ viewport: { width: 344, height: 882 }, bypassCSP: true });
    await ctx.addInitScript(mock, { ls: {}, files: {} });
    const pg = await ctx.newPage(); pg.on("pageerror", e => errs.push(String(e)));
    await pg.goto(BASE() + "/index.html"); await pg.waitForFunction(() => window.__app, null, { timeout: 60000 }); await pg.waitForTimeout(800);
    await pg.evaluate(seed); await pg.evaluate(AXE);
    const themes = await pg.evaluate(() => [...document.querySelectorAll("*")].length && ["night", "amoled", "cinema", "crt", "light", "moss", "paper", "sepia", "slate", "synth", "vortex"]);
    const bad = [];
    for (const th of themes) for (const sec of ["home", "library", "games", "settings", "sheet"]) {
      await pg.evaluate(th => { if (th === "night") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = th; }, th);
      await pg.evaluate(show, [sec]); await pg.waitForTimeout(250);
      const v = await pg.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "rule", values: ["color-contrast", "button-name", "image-alt", "label", "link-name", "aria-valid-attr-value", "target-size"] }, resultTypes: ["violations"] })).violations.map(v => `${v.id} ×${v.nodes.length}: ${v.nodes[0].target.join(" ")} ${(v.nodes[0].any[0] || {}).message || ""}`.slice(0, 220)));
      for (const x of v) bad.push(`${th}/${sec}: ${x}`);
    }
    if (bad.length) throw new Error("accessibility:\n" + bad.slice(0, 15).join("\n"));
    console.log(`ok  axe-core: ${themes.length} themes × 5 screens, no contrast, name, label or tap-target failures`);
    // 2. nothing off the edge at 100, 130 and 150%
    await pg.evaluate(() => delete document.documentElement.dataset.theme);
    const over = [];
    for (const z of ["1", "1.3", "1.5"]) for (const sec of ["home", "library", "games", "books", "timeline", "settings", "sheet"]) {
      await pg.evaluate(show, [sec, z]); await pg.waitForTimeout(250);
      const r = await pg.evaluate(() => { const W = document.documentElement.clientWidth; return { sw: document.scrollingElement.scrollWidth, W, wide: [...document.querySelectorAll("body *")].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.right > W + 1 && getComputedStyle(e).position !== "fixed" && !e.closest(".rail,.chips,.subnav,.seg2,[style*='overflow'],table,.scroll,.bg"); }).slice(0, 3).map(e => `${e.className || e.tagName} "${(e.textContent || "").trim().slice(0, 30)}"`) }; });
      if (r.sw > r.W + 1 || r.wide.length) over.push(`${sec} at ${z}: ${JSON.stringify(r)}`);
    }
    await pg.evaluate(() => { document.documentElement.style.zoom = "1"; });
    if (over.length) throw new Error("off the edge:\n" + over.join("\n"));
    console.log("ok  cover screen (344px): nothing off the edge on 7 screens at 100%, 130% and 150%");
    await ctx.close();
  }
  // 3. folding and unfolding with a title open
  {
    const ctx = await browser.newContext({ viewport: { width: 344, height: 882 } });
    await ctx.addInitScript(mock, { ls: {}, files: {} });
    const pg = await ctx.newPage(); pg.on("pageerror", e => errs.push(String(e)));
    await pg.goto(BASE() + "/index.html"); await pg.waitForFunction(() => window.__app, null, { timeout: 60000 }); await pg.waitForTimeout(800);
    await pg.evaluate(seed); await pg.evaluate(show, ["sheet"]); await pg.waitForTimeout(400);
    const title = await pg.evaluate(() => (document.querySelector("#overlay .sheet h2, #overlay .sheet h1") || {}).textContent);
    const state = async () => pg.evaluate(() => ({ open: !!document.querySelector("#overlay .sheet"), t: (document.querySelector("#overlay .sheet h2, #overlay .sheet h1") || {}).textContent, side: document.body.classList.contains("sideopen") && getComputedStyle(document.querySelector("#overlay > .scrim.bottom")).pointerEvents === "none", sw: document.scrollingElement.scrollWidth, W: document.documentElement.clientWidth }));
    for (const [w, h, wantSide] of [[717, 800, true], [884, 717, true], [344, 882, false], [690, 800, true], [884, 717, true]]) {
      await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(350);
      const s = await state();
      if (!s.open || s.t !== title) throw new Error(`the title stays open at ${w}px: ${JSON.stringify(s)}`);
      if (s.side !== wantSide) throw new Error(`beside the list at ${w}px should be ${wantSide}: ${JSON.stringify(s)}`);
      if (s.sw > s.W + 1) throw new Error(`off the edge at ${w}px: ${JSON.stringify(s)}`);
      // 0.9.3: beside a title on an upright Fold, the library's toolbars still fit (no menu cut to "Films & se")
      if (wantSide && w < 880) { await pg.evaluate(() => { const t = document.querySelector("#overlay .sheet h2, #overlay .sheet h1"); void t; }); const tb = await pg.evaluate(() => [...document.querySelectorAll("main#view .toolbar select, main#view .toolbar input[type=search]")].map(e => { const cs = getComputedStyle(e), c = document.createElement("canvas").getContext("2d"); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const txt = e.tagName === "SELECT" ? e.options[e.selectedIndex].text : ""; return { tag: e.tagName, w: Math.round(e.getBoundingClientRect().width), need: Math.round(c.measureText(txt).width) + 34, right: Math.round(e.getBoundingClientRect().right), max: Math.round(document.querySelector("main#view").getBoundingClientRect().right) }; })); const bad = tb.filter(x => x.right > x.max + 1 || (x.tag === "SELECT" && x.w < x.need) || (x.tag === "INPUT" && x.w < 150)); if (bad.length) throw new Error(`toolbar at ${w}px: ${JSON.stringify(bad)}`); }
      if (wantSide) { const o = await pg.evaluate(() => { const m = document.querySelector("main#view").getBoundingClientRect(), sh = document.querySelector("#overlay .sheet").getBoundingClientRect(); return { mr: Math.round(m.right), sl: Math.round(sh.left), mw: Math.round(m.width) }; }); if (o.mr > o.sl + 1 || o.mw < 250) throw new Error(`the panel covers the list at ${w}px: ${JSON.stringify(o)}`); }
    }
    console.log("ok  folding and unfolding (344 → 717 → 884 → 344 → 690 → 884): the title stays open; beside the list from 680px");
    // the switch: off, a title opens over the page even when wide
    await pg.evaluate(() => { window.Saga.close(); window.__app.db.set("side_pane", "0"); }); await pg.evaluate(show, ["sheet"]); await pg.waitForTimeout(400);
    if ((await state()).side) throw new Error("side panel switched off");
    await pg.evaluate(() => { window.Saga.close(); window.__app.db.set("side_pane", "1"); }); await pg.evaluate(show, ["sheet"]); await pg.waitForTimeout(400);
    if (!(await state()).side) throw new Error("side panel back on");
    console.log("ok  Settings switch: off opens titles over the page at 884px, on puts them beside the list again");
    await ctx.close();
  }
  // 4. keyboard: a sheet takes the focus, Tab stays inside it, Escape closes it and the focus goes back to its button
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addInitScript(mock, { ls: {}, files: {} });
    const pg = await ctx.newPage(); pg.on("pageerror", e => errs.push(String(e)));
    await pg.goto(BASE() + "/index.html"); await pg.waitForFunction(() => window.__app, null, { timeout: 60000 }); await pg.waitForTimeout(800);
    await pg.focus('header [data-action="search"]'); await pg.keyboard.press("Enter"); await pg.waitForTimeout(300);
    const inside = async () => pg.evaluate(() => !!document.querySelector("#overlay .sheet") && document.querySelector("#overlay .sheet").contains(document.activeElement));
    if (!(await inside())) throw new Error("the sheet takes the focus");
    for (let i = 0; i < 25; i++) { await pg.keyboard.press("Tab"); if (!(await inside())) throw new Error(`Tab left the sheet after ${i + 1}`); }
    for (let i = 0; i < 5; i++) { await pg.keyboard.press("Shift+Tab"); if (!(await inside())) throw new Error("Shift+Tab left the sheet"); }
    await pg.keyboard.press("Escape"); await pg.waitForTimeout(200);
    const back = await pg.evaluate(() => (document.activeElement && document.activeElement.getAttribute("data-action")) || document.activeElement.tagName);
    if (back !== "search") throw new Error("focus back on the Search button: " + back);
    const named = await pg.evaluate(async () => { window.Saga.sheet("<h3>A test sheet</h3><p>x</p>"); await new Promise(r => setTimeout(r, 0)); return document.querySelector("#overlay .sheet").getAttribute("aria-label"); });
    if (named !== "A test sheet") throw new Error("a sheet is named by its heading: " + named);
    console.log("ok  keyboard: a sheet takes the focus, Tab and Shift+Tab stay inside, Escape gives the focus back to its button; sheets are named by their heading");
    await ctx.close();
  }
  if (errs.length) throw new Error("page errors: " + errs.join(" | "));
  console.log("ALL OK");
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
