// 0.8.6: Wikipedia's list of remakes (known pairs joined, listed versions added, hints on same-name pairs), Tonight
// (two series, "Something else", stale series last, film lengths looked up, the Next list), the Sunday goal reminder,
// and the Letterboxd export read back by the Letterboxd import. Made-up collections; public game titles only.
// Run: node test_086.js
const assert = require("assert");
const ok = m => console.log("ok  " + m);
require("./remakes-data.js");
const G = require("./games.js"), Core = require("./core.js"), Imp = require("./imports.js");
assert(globalThis.GAME_REMAKES.length > 400, "the list loads");
assert(globalThis.GAME_REMAKES.every(r => r.length === 5 && r[0] && r[2] && /^[mr]$/.test(r[4])), "rows well formed");

// ---- Wikipedia's list
const L = new G.Games(null); L.save = () => {};
let n = 0; const add = (title, date, mv, extra) => { const g = G.blank(Object.assign({ id: "w" + n++, title, date, franchise: mv, multiverse: mv, src: "imdb" }, extra || {})); L.games.push(g); return g; };
const re4 = add("Resident Evil 4", "2005-01-11", "Resident Evil"), re4r = add("Resident Evil 4", "2023-03-24", "Resident Evil", { status: "done", rating: 9 });
const yk = add("Yakuza 5", "2012-12-06", "Yakuza"), ykw = add("Yakuza 5", "2015-12-08", "Yakuza"); // the West's release, not the remaster
const ge = add("GoldenEye 007", "1997-08-25", "James Bond"), ge10 = add("GoldenEye 007", "2010-11-02", "James Bond"), geR = add("GoldenEye 007: Reloaded", "2011-11-01", "James Bond");
const ff6 = add("Final Fantasy VI", "1994-04-02", "Final Fantasy");
const ds = add("Dead Space", "2008-10-13", "Dead Space"), ds11 = add("Dead Space", "2011-01-25", "Dead Space");
const mwr = add("Call of Duty: Modern Warfare Remastered", "2016-11-04", "Call of Duty"), mw19 = add("Call of Duty: Modern Warfare", "2019-10-25", "Call of Duty");
const tr = add("Tomb Raider", "1996-10-25", "Tomb Raider"), tra = add("Tomb Raider: Anniversary", "2007-06-01", "Tomb Raider");
const kp = add("Persona 4", "2008-07-10", "Persona"), kpg = add("Persona 4 Golden", "2012-06-14", "Persona");
L.notSame(kp, kpg); // you said they're two games: the list doesn't overrule you
const k = G.knownRemakes(L), pk = k.pairs.map(x => `${x.a.id}>${x.b.id}:${x.kind}`);
assert(pk.includes(`${re4.id}>${re4r.id}:remake`), pk.join());
assert(pk.includes(`${ge.id}>${ge10.id}:remake`) && pk.includes(`${ge10.id}>${geR.id}:remaster`));
assert(pk.includes(`${tr.id}>${tra.id}:remake`));
assert(!pk.some(x => x.includes(ykw.id)), "Yakuza 5 in the West isn't Yakuza 5 Remastered");
assert(!pk.some(x => x.includes(kpg.id)), "Two different games stays");
assert(!pk.some(x => x.includes(ds11.id)) && !pk.some(x => x.includes(mw19.id)));
assert(k.extra[ff6.id] && k.extra[ff6.id].some(v => v.title === "Final Fantasy VI Pixel Remaster" && v.year === 2022 && v.kind === "remaster"));
assert(k.extra[ds.id] && k.extra[ds.id].some(v => v.year === 2023), "the 2023 Dead Space you don't have");
assert(k.extra[yk.id] && k.extra[yk.id].some(v => v.title === "Yakuza 5 Remastered" && v.year === null));
// what the list says about same-name pairs
const c = G.remakeCandidates(L), say = (a, b) => (c.find(x => x.a === a && x.b === b) || {}).wiki;
assert.strictEqual(say(re4, re4r), "remake"); assert.strictEqual(say(ds, ds11), "unlisted"); assert.strictEqual(say(yk, ykw), "unlisted");
assert(!c.some(x => x.a === mwr), "a remaster is nobody's original");
// Check: listed pairs in their own section, not asked again
const ck = L.check(); assert.strictEqual(ck.known.length, k.pairs.length); assert(!ck.remakes.some(x => x.b === re4r)); assert(ck.knownExtra >= 3);
// apply: one step, a remake of a remake follows it, again changes nothing, Undo brings it all back
const before = L.games.length;
const r = L.applyKnownRemakes();
assert.strictEqual(r.joined, 4); assert(r.added >= 3);
assert(!L.games.includes(re4r) && !L.games.includes(ge10) && !L.games.includes(geR) && L.games.includes(ykw) && L.games.includes(kpg));
const geV = ge.versions.map(v => v.title + " " + String(v.date).slice(0, 4) + " " + v.kind);
assert(geV.includes("GoldenEye 007 2010 remake") && geV.includes("GoldenEye 007: Reloaded 2011 remaster"), geV.join());
const v4 = re4.versions.find(v => v.date === "2023-03-24"); assert(v4 && v4.kind === "remake" && v4.status === "done" && v4.rating === 9, "your progress on the remake comes along");
assert(ff6.versions.some(v => v.title === "Final Fantasy VI Pixel Remaster" && v.date === "2022" && v.src === "wikipedia"));
const again = L.applyKnownRemakes(); assert.deepStrictEqual(again, { joined: 0, added: 0 });
assert(/From Wikipedia's list: 4 remakes joined/.test(L.meta.batches[0].what), L.meta.batches[0].what);
L.undoBatch(L.meta.batches[0].id);
assert.strictEqual(L.games.length, before); assert(L.games.some(g => g.id === re4r.id)); assert(!(L.get(ff6.id).versions || []).length);
ok("Wikipedia's list: pairs joined (a remaster of a remake too), versions added, hints, Two different games kept, Undo");

// ---- Tonight
let store = {};
global.window = { Kit: { esc: x => String(x == null ? "" : x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), icon: () => "", mods: {}, head: (t, r) => `<h2>${t}</h2>${r || ""}`, rail: a => a.join(""), tile: (o, c, c2) => `<div ${o.attrs}>${c}|${c2}</div>`, toast: () => {}, confirmTap: () => true } };
const Lb = require("./library.js"); const lib = new Lb.Library(null); lib.save = () => {};
const past = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
const show = (id, title, lastAgo) => { const it = Lb.blank({ id, type: "show", title, status: "watching", runtime: 30, epl: Array.from({ length: 8 }, (_, i) => [1, i + 1, past(400 - i), "", 30]) }); it.eps[Lb.epKey(1, 1)] = past(lastAgo); lib.items[id] = it; return it; };
show("a", "Fresh One", 1); show("b", "Fresh Two", 3); show("c", "Old One", 300);
for (let i = 0; i < 3; i++) lib.items["f" + i] = Lb.blank({ id: "f" + i, type: "movie", title: "Film " + i, status: "watchlist", imdb: "tt10" + i, added: i });
const games = new G.Games(null); games.save = () => {};
games.games.push(G.blank({ id: "n1", title: "Next Game", status: "backlog", next: true }));
let rendered = 0, looked = 0;
window.__app = { lib, games, books: { books: [] }, db: { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; } }, secOn: () => true, render: () => rendered++, libSave: () => {},
  libDetails: async it => { looked++; if (it.id !== "f2") { it.runtime = 95; return true; } return false; }, yearCounts: () => ({ films: 0, episodes: 0, games: 0, books: 0 }), Native: { saveAs: () => Promise.resolve(true) } };
window.Saga = { sheet: () => {}, close: () => {} };
require("./tonight.js");
const X = window.SagaExtras, act = window.Kit.mods.tonight.act;
(async () => {
  let p = X.tonightPicks(60);
  assert.deepStrictEqual(p.filter(x => x.kind === "series").map(x => x.title), ["Fresh One", "Fresh Two"], "two series, the stale one left out");
  assert(p.some(x => x.kind === "game" && x.title === "Next Game" && /on your Next list/.test(x.why)), "nothing playing: one from your Next list");
  assert(!p.some(x => x.kind === "film"), "no lengths yet");
  // tapping a chip looks the lengths up, then draws again
  act("xtonight", { dataset: { v: "120" } });
  assert(/Looking up how long/.test(X.homeCards()) || looked === 0);
  await new Promise(r => setTimeout(r, 20));
  assert.strictEqual(looked, 3); assert(lib.items.f2.noRuntime, "a film TMDB has no length for isn't asked again");
  p = X.tonightPicks(120); assert(p.some(x => x.kind === "film"), "now a film fits");
  // Something else: these are set aside for 12 hours, the stale series is offered when nothing else is left
  act("xtonightskip", {});
  p = X.tonightPicks(120);
  assert.deepStrictEqual(p.filter(x => x.kind === "series").map(x => x.title), ["Old One"]);
  assert(!p.some(x => x.title === "Next Game"));
  const sk = JSON.parse(store.tonight_skip); assert(Object.values(sk).every(t => t > Date.now() + 11 * 3600e3));
  sk["s:a"] = Date.now() - 1; store.tonight_skip = JSON.stringify(sk); assert(X.tonightPicks(120).some(x => x.title === "Fresh One"), "set aside only for a while");
  ok("Tonight: two series, Something else, stale series last, film lengths looked up, the Next list");

  // ---- the Sunday goal reminder
  store.goals = JSON.stringify([{ id: "g1", kind: "books", n: 12, year: new Date().getFullYear(), from: `${new Date().getFullYear()}-01-01` }]);
  window.__app.yearCounts = () => ({ films: 0, episodes: 0, games: 0, books: 1 });
  const h = X.homeCards(); assert(/Weekly reminder on/.test(h));
  const cache = JSON.parse(store.goals_cache); assert.strictEqual(cache[0].name, `12 books in ${new Date().getFullYear()}`); assert.strictEqual(cache[0].done, 1);
  const db = window.__app.db;
  const sun = new Date(2026, 11, 6, 19, 0), sat = new Date(2026, 11, 5, 19, 0), sunAm = new Date(2026, 11, 6, 9, 0);
  store.goals_cache = JSON.stringify([{ name: "12 books in 2026", done: 1, total: 12, pace: "10 behind · 25 days left" }, { name: "Finish Zelda", done: 3, total: 3, pace: "done" }]);
  assert.strictEqual(Core.goalNote(db, sat), null); assert.strictEqual(Core.goalNote(db, sunAm), null);
  const note = Core.goalNote(db, sun); assert.strictEqual(note.title, "Goals: 1 behind"); assert.strictEqual(note.text, "12 books in 2026: 1/12, 10 behind");
  assert.strictEqual(Core.goalNote(db, new Date(2026, 11, 6, 22, 0)), null, "once that day");
  store.goal_told = ""; act("xgoalremind", {}); assert.strictEqual(store.goal_remind, "0"); assert.strictEqual(Core.goalNote(db, sun), null, "off");
  ok("goals: the Sunday evening reminder, once, and its switch");

  // ---- Letterboxd: the export reads back through the Letterboxd import
  lib.items.w1 = Lb.blank({ id: "w1", type: "movie", title: "Seen, Twice", year: 1999, imdb: "tt0000009", status: "watched", rating: 7, watches: ["2020-05-01", "2024-06-02"] });
  const csv = X.letterboxdCsv().text;
  const back = Imp.letterboxd({ "diary.csv": csv.replace(/^Title,Year,imdbID,WatchedDate,Rating,Rewatch/, "Name,Year,imdbID,Watched Date,Rating,Rewatch") });
  const w = back.find(x => x.title === "Seen, Twice"); assert(w && w.rating === 7 && w.watches.join() === "2020-05-01,2024-06-02", JSON.stringify(w));
  ok("Letterboxd: exported and read back, same rating and watch dates");
  console.log("ALL OK");
})().catch(e => { console.error(e); process.exit(1); });
