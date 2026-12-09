// 0.9.0: the shelf (product names read, linked, duplicates, 4K look-up), your watchlist on your services (arrived,
// gone, leaving soon), JustWatch's end dates (and the question asked again without them when JustWatch doesn't know
// the field), time spent, Doctor Who rankings, and the stories left in an era. Made-up data. Run: node test_090.js
const assert = require("assert");
const ok = m => console.log("ok  " + m);
const store = {}, toasts = [], notes = [];
global.window = { Kit: { esc: x => String(x == null ? "" : x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), icon: () => "", mods: {}, head: t => `<h2>${t}</h2>`, rail: a => a.join(""), tile: () => "", toast: m => toasts.push(m), confirmTap: () => true } };
let saved = null;
global.Saga = { Native: { load: () => saved, save: (n, t) => { saved = t; } }, changed: () => {}, render: () => {} };
const C = require("./core.js"), L = require("./library.js"), G = require("./games.js"), Act = require("./activity.js"), Auto = require("./auto.js");
window.Activity = Act; window.GamesCore = G;
require("./dw-data.js"); require("./timeline.js");
const lib = new L.Library(null); lib.save = () => {};
const games = new G.Games(null); games.save = () => {};
const db = { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; } };
let http = async () => ({ status: 404, body: "" });
window.__app = { lib, games, books: { books: [] }, db, render: () => {}, Native: { http: (...a) => http(...a), notify: (...a) => notes.push(a), saveAs: () => Promise.resolve(true), copy: () => {} } };
window.Saga = { sheet: () => {}, close: () => {} };
require("./shelf.js"); require("./tonight.js");
const S = window.SagaShelf;
(async () => {
  // ---- product names → title and format
  const p = n => { const r = S.parseProduct(n); return [r.title, r.fmt, r.year, r.kind].join(" | "); };
  assert.strictEqual(p("Made Up Movie: Part Two (4K Ultra HD + Blu-ray) [2024]"), "Made Up Movie: Part Two | 4K UHD | 2024 | film");
  assert.strictEqual(p("Harbour Lights - Season 1 [DVD]"), "Harbour Lights | DVD |  | show");
  assert.strictEqual(p("Stone Quest II (Nintendo Switch)"), "Stone Quest II | Switch |  | game");
  assert.strictEqual(p("Stone Quest Deluxe Edition - PS5"), "Stone Quest Deluxe | PS5 |  | game");
  assert.strictEqual(p("The Long Night Blu-ray Steelbook Limited Edition"), "The Long Night | Blu-ray |  | film");
  assert.strictEqual(p("Night Mansion 3D Blu-ray"), "Night Mansion | 3D Blu-ray |  | film");
  ok("shelf: shop product names read as title, format, year and kind");

  // ---- add: linked to what's in Saga, a game's platform into Owned, the same barcode once
  const film = lib.add({ type: "movie", title: "The Long Night", year: 2011, imdb: "tt9000001", runtime: 118 }, "watched").item || lib.all().find(x => x.title === "The Long Night");
  const game = games.add({ title: "Stone Quest II", date: "2018-03-01" }, "backlog").game;
  const a1 = S.add({ title: "The Long Night", fmt: "Blu-ray", ean: "5051892000001" });
  assert.deepStrictEqual(a1.e.ref, { lib: film.id });
  const a2 = S.add({ title: "Stone Quest II", fmt: "Switch", ean: "0045496000002" });
  assert.deepStrictEqual(a2.e.ref, { game: game.id }); assert.strictEqual(game.owned, "Switch");
  assert(S.add({ title: "The Long Night", fmt: "Blu-ray", ean: "5051892000001" }).dup);
  const a3 = S.add({ title: "Nothing Like It", fmt: "DVD", year: 1999 }); assert.strictEqual(a3.e.ref, null);
  lib.add({ type: "movie", title: "Nothing Like It", year: 1999 }, "watchlist"); assert.strictEqual(S.relink(), 1);
  assert.strictEqual(S.list().length, 3);
  assert(/On your shelf: Blu-ray/.test(S.libLine(film)));
  ok("shelf: linked to the film or game, Owned filled in, a barcode once, linked later when the film is added");

  // ---- barcode look-up
  http = async (m, url) => /upcitemdb/.test(url) ? { status: 200, body: JSON.stringify({ items: [{ title: "The Long Night (4K Ultra HD) [2011]" }] }) } : { status: 404, body: "" };
  const l = await S.lookup("5051892000099"); assert.strictEqual(l.title, "The Long Night"); assert.strictEqual(l.fmt, "4K UHD"); assert.strictEqual(l.ean, "5051892000099");
  http = async () => ({ status: 429, body: "" }); await assert.rejects(() => S.lookup("1"), /limit for today/);
  ok("shelf: barcode looked up (and the daily limit said plainly)");

  // ---- 4K: only films owned without a 4K copy; a blu-ray.com result with the title and year
  assert.deepStrictEqual(S.needs4k(S.list()).map(e => e.title).sort(), ["Nothing Like It", "The Long Night"]);
  const html = `<a href="/movies/The-Long-Night-4K-Blu-ray/123456/" title="The Long Night 4K">The Long Night 4K</a> <small>2011</small>
    <a href="/movies/The-Long-Night-Returns-4K-Blu-ray/999/">The Long Night Returns 4K</a> <small>2011</small>`;
  const hit = S.find4k(html, "The Long Night", 2011); assert(hit && /123456/.test(hit.url));
  assert.strictEqual(S.find4k(html, "The Long Night", 1980), null, "wrong year");
  http = async (m, url) => /blu-ray\.com/.test(url) ? { status: 200, body: /Long%20Night/.test(url) ? html : "" } : { status: 404, body: "" };
  const f = await S.check4k(); assert.deepStrictEqual(f.map(x => x.title), ["The Long Night"]);
  assert(/out in 4K/.test(notes.pop()[1])); assert.deepStrictEqual(await S.check4k(), [], "once a week");
  ok("shelf: films owned only on Blu-ray or DVD looked for in 4K, once a week, told once");

  // ---- JustWatch end dates; asked again without them when JustWatch doesn't know the field
  let asked = [];
  const jwHttp = (ans) => async (m, url, o) => { const q = JSON.parse(o.body).query; asked.push(/availableTo/.test(q)); return ans(q); };
  const node = until => ({ data: { popularTitles: { edges: [{ node: { content: { title: "The Long Night", originalReleaseYear: 2011, externalIds: { imdbId: "tt9000001" } }, offers: [{ monetizationType: "FLATRATE", presentationType: "HD", package: { clearName: "Netflix" }, availableTo: until }] } }] } } });
  let r = await C.justWatch(jwHttp(() => ({ status: 200, body: JSON.stringify(node("2026-12-20T00:00:00Z")) })), "IT", { title: "The Long Night", year: 2011 }, { imdb: "tt9000001" });
  assert.strictEqual(r.offers[0].until, "2026-12-20"); assert.deepStrictEqual(asked, [true]);
  asked = [];
  r = await C.justWatch(jwHttp(q => /availableTo/.test(q) ? { status: 200, body: JSON.stringify({ errors: [{ message: "Cannot query field \"availableTo\" on type \"Offer\"." }] }) } : { status: 200, body: JSON.stringify(node(undefined)) }), "IT", { title: "The Long Night", year: 2011 }, { imdb: "tt9000001" });
  assert.deepStrictEqual(asked, [true, false]); assert.strictEqual(r.offers[0].name, "Netflix"); assert(!r.offers[0].until);
  asked = []; await C.justWatch(jwHttp(() => ({ status: 200, body: JSON.stringify(node(undefined)) })), "IT", { title: "The Long Night" }, { imdb: "tt9000001" });
  assert.deepStrictEqual(asked, [false], "not asked again after JustWatch said it doesn't know it");
  ok("JustWatch: end dates kept; without the field when JustWatch doesn't know it, and not asked again");

  // ---- your watchlist on your services
  const w1 = lib.add({ type: "movie", title: "Arrives Soon", year: 2020, imdb: "tt9000011" }, "watchlist").item || lib.all().find(x => x.title === "Arrives Soon");
  const w2 = lib.add({ type: "movie", title: "Leaves Soon", year: 2019, imdb: "tt9000012" }, "watchlist").item || lib.all().find(x => x.title === "Leaves Soon");
  let offers = { tt9000011: [], tt9000012: [{ name: "Netflix", type: "flatrate" }] };
  const cdb = new C.Store(); cdb.set("tmdb_key", "k");
  const S2 = { db: cdb, ui: {}, C: Object.assign({}, C, { titleInfo: async (d, h, c) => ({ offers: (offers[c.imdb] || []).map(o => Object.assign({}, o)) }) }), lib, games, GC: G, L, http: async () => ({}), feat: () => true,
    myServices: () => ["Netflix", "Disney Plus"], libCanon: it => ({ title: it.title, year: it.year, imdb: it.imdb }), notify: (...a) => notes.push(a), logError: () => {}, snapshot: () => true, changed: () => {}, esc: t => t, lang: () => "en", Kit: {}, Native: {}, libTried: new Set(), libOpt: () => ({}), libSave: () => {}, doSync: () => {} };
  const A2 = Auto.make(S2), day0 = Date.parse("2026-12-01T10:00:00Z");
  assert.deepStrictEqual(await A2._jobs.streamWatch(day0), [], "the first look sets what's there");
  assert.deepStrictEqual(await A2._jobs.streamWatch(day0 + 3600e3), undefined, "once a day");
  offers = { tt9000011: [{ name: "Disney Plus", type: "flatrate" }], tt9000012: [{ name: "Netflix", type: "flatrate", until: "2026-12-12" }] };
  const ev = await A2._jobs.streamWatch(day0 + 7 * 864e5);
  assert.deepStrictEqual(ev.map(e => `${e.kind}:${e.title}:${e.svc}${e.until ? ":" + e.until : ""}`).sort(), ["arrived:Arrives Soon:Disney Plus", "leaving:Leaves Soon:Netflix:2026-12-12"]);
  assert(/leaving soon/.test(notes.pop()[1]));
  offers = { tt9000011: [], tt9000012: [{ name: "Netflix", type: "flatrate", until: "2026-12-12" }] };
  const ev2 = await A2._jobs.streamWatch(day0 + 14 * 864e5);
  assert.deepStrictEqual(ev2.map(e => `${e.kind}:${e.title}`), ["gone:Arrives Soon"], "leaving told once");
  // the Home card: leaving first, only titles still on the watchlist
  store.sw_events = cdb.get("sw_events"); window.__app.db = db;
  const card = window.SagaExtras.streamHtml(day0 + 14 * 864e5 + 3600e3);
  assert(card.indexOf("Leaves Netflix on 12 Dec") < card.indexOf("Left Disney Plus"), card);
  lib.setStatus ? lib.setStatus(w2, "watched") : (w2.status = "watched");
  assert(!/Leaves Soon/.test(window.SagaExtras.streamHtml(day0 + 14 * 864e5 + 3600e3)), "watched: off the card"); void w1;
  ok("your watchlist on your services: arrived, gone, leaving soon (told once), the Home card");

  // ---- time spent
  const ev3 = [{ d: "2026-11-02", kind: "film", mins: 120, key: "lib:a" }, { d: "2026-11-03", kind: "episode", mins: 45, key: "lib:b" }, { d: "2026-10-01", kind: "session", mins: 90, key: "game:g1" },
    { d: "2026-10-09", kind: "game", hours: 30, key: "game:g1" }, { d: "2026-09-09", kind: "game", hours: 12, key: "game:g2" }, { d: "2026-11-05", kind: "reading", pages: 40, key: "book:x" }, { d: "2026-11-06", kind: "episode", mins: 45, bulk: true, key: "lib:b" }];
  const h = Act.hours(ev3, { universeOf: e => (e.key === "lib:a" || e.key === "game:g1" ? "Made Up Universe" : "") });
  assert.deepStrictEqual([h.tot.watch, h.tot.play, h.tot.read, h.tot.films, h.tot.episodes, h.tot.games, h.tot.first], [165, 90 + 720, 60, 1, 1, 2, "2026-09-09"]);
  assert.deepStrictEqual(h.months.map(m => m.m), ["2026-09", "2026-10", "2026-11"]);
  assert.deepStrictEqual(h.universes[0], { name: "Made Up Universe", watch: 120, play: 90, read: 0, all: 210 });
  assert.strictEqual(Math.round(Act.pace(ev3, "watch", Date.parse("2026-11-30"), 90)), Math.round(165 / 90));
  ok("time spent: watching, playing (sessions, else time to beat), reading; months, universes, pace");

  // ---- Doctor Who: rankings and stories left in an era
  const T = window.Kit.mods.timeline, D = window.DW_DATA, dwg = D.groups.find(g => g.name === "Doctor Who");
  const st = { works: {} }; const firstOf = era => { const q = T.queue(400, null).filter(x => x.era === era); return q; };
  const s1 = firstOf(dwg.tabs[1].name), s2 = firstOf(dwg.tabs[2].name);
  assert(s1.length >= 3 && s2.length >= 2, "eras have stories");
  st.works[s1[0].k] = { done: true, rating: 9 }; st.works[s1[1].k] = { done: true, rating: 4 }; st.works[s2[0].k] = { done: true, rating: 9 }; st.works[s1[2].k] = { done: true, rating: 7 };
  const left0 = T.leftIn(dwg.tabs[1].name);
  saved = JSON.stringify(st); delete require.cache[require.resolve("./timeline.js")]; require("./timeline.js");
  const T2 = window.Kit.mods.timeline, R = T2.rankings();
  assert.deepStrictEqual(R.all.map(x => x.r), [9, 9, 7, 4]); assert.strictEqual(R.all[0].k, s1[0].k, "a tie: the earlier first");
  const e1 = R.eras.find(e => e.k === dwg.tabs[1].name); assert.strictEqual(e1.avg, 6.7); assert.strictEqual(e1.list.length, 3);
  assert.strictEqual(T2.leftIn(dwg.tabs[1].name), left0 - 3);
  const csv = T2.rankText(R, "csv").trim().split("\n"); assert.strictEqual(csv[0], "Rank,Title,Format,Era,Rating,Groups"); assert.strictEqual(csv.length, 5);
  assert(/^Doctor Who: my rankings\n\nTop 25\n1\. /.test(T2.rankText(R, "text")));
  ok("Doctor Who: rankings by era, format and group, ties in timeline order, CSV; stories left in an era");
  console.log("ALL OK");
})().catch(e => { console.error(e); process.exit(1); });
