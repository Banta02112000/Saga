// 0.8.7: sync lag. The games index takes a new game in place, title keys are remembered, version look-ups use one
// index per run, and the job after a sync skips regrouping when nothing it looks at changed. Same results as before,
// less time. Made-up data. Run: node test_087.js
const assert = require("assert");
const ok = m => console.log("ok  " + m);
const C = require("./core.js"), L = require("./library.js"), G = require("./games.js"), Auto = require("./auto.js");
(async () => {
  // ---- add() keeps the look-up maps right: the same answers as maps built from scratch
  const g = new G.Games(null); g.save = () => {};
  for (let i = 0; i < 300; i++) g.add({ title: `Made Up Quest ${i}`, imdb: `tt80${String(i).padStart(5, "0")}`, steam: 9000 + i, date: `${1990 + (i % 30)}-01-01` }, "backlog");
  g.add({ title: "Twin Name", date: "2001-01-01" }, "backlog"); const newer = g.add({ title: "Twin Name", date: "2015-01-01" }, "wishlist").game;
  const viaIndex = [];
  for (let i = 0; i < 300; i += 7) viaIndex.push(g.find({ title: `Made Up Quest ${i}` }).id, g.find({ imdb: `tt80${String(i).padStart(5, "0")}` }).id, g.find({ steam: 9000 + i }).id);
  const twin = g.find({ title: "Twin Name", date: "2015-06-01" });
  g._fi = null; // from scratch
  const fresh = [];
  for (let i = 0; i < 300; i += 7) fresh.push(g.find({ title: `Made Up Quest ${i}` }).id, g.find({ imdb: `tt80${String(i).padStart(5, "0")}` }).id, g.find({ steam: 9000 + i }).id);
  assert.deepStrictEqual(viaIndex, fresh); assert.strictEqual(twin, newer); assert.strictEqual(g.find({ title: "Twin Name", date: "2015-06-01" }), newer);
  // the newest of two with one name wins, as when the maps are built from the list (it's first in the list)
  const a = g.add({ title: "Echo Run", date: "2010-01-01" }, "backlog").game, b = g.games.find(x => x === a);
  assert.strictEqual(g.find({ title: "Echo Run" }), b);
  ok("games: a new game goes into the look-up maps; answers match maps built from scratch");

  // ---- bundling many versions: same joins, and quick
  const h = new G.Games(null); h.save = () => {}; h.batch = (w, fn) => fn();
  for (let i = 0; i < 1500; i++) h.games.push(G.blank({ id: "o" + i, title: `Night Mansion ${i}`, date: "2001-05-01", franchise: "Night", multiverse: "Night", src: "list", fImported: true, versions: [{ title: `Night Mansion ${i} Remake`, date: "2019-01-01" }, { title: `Night Mansion ${i} (2024)`, date: "2024-01-01" }] }));
  for (let i = 0; i < 1500; i += 50) h.games.push(G.blank({ id: "r" + i, title: `Night Mansion ${i} Remake`, date: "2019-02-01", franchise: "Night", multiverse: "Night", src: "imdb" }));
  const t0 = Date.now(); const joined = h.bundleVersions(); const ms = Date.now() - t0;
  assert.strictEqual(joined.length, 30, joined.length); assert(!h.games.some(x => x.id.startsWith("r")));
  assert(ms < 1500, `bundling 3,000 versions took ${ms} ms`);
  assert(h.get("o50").versions.some(v => v.date === "2019-02-01"), "the remake you had joined its original");
  ok(`bundling: 30 remakes joined among 3,000 versions in ${ms} ms`);

  // ---- the job after a sync: skipped when nothing it looks at changed, runs again when something did
  const db = new C.Store(), lib = new L.Library(null), games = new G.Games(null); games.save = () => {};
  let resolved = 0; const real = games.resolveFranchises.bind(games); games.resolveFranchises = () => { resolved++; return real(); };
  games.add({ title: "Made Up Saga", franchise: "Made Up", multiverse: "Made Up" }, "backlog");
  const S = { db, ui: {}, C, GC: G, L, lib, games, feat: () => true, http: async () => ({ status: 200, body: "{}" }), gql: async () => ({ titles: [] }), Native: { http: async () => ({ status: 404, body: "" }) },
    doSync: () => {}, libOpt: () => ({}), libSave: () => {}, libTried: new Set(), snapshot: () => true, changed: () => {}, logError: () => {}, esc: t => String(t), lang: () => "en", Kit: { head: t => t }, retryDelay: 20 };
  const A = Auto.make(S);
  await A.run("sync"); assert.strictEqual(resolved, 1);
  await A.run("sync"); assert.strictEqual(resolved, 1, "nothing changed: skipped");
  games.add({ title: "Made Up Saga 2" }, "wishlist");
  await A.run("sync"); assert.strictEqual(resolved, 2, "a new game: regrouped");
  games.games[0].multiverse = "Another"; await A.run("sync"); assert.strictEqual(resolved, 3, "a moved game: regrouped");
  ok("after a sync: regrouping skipped when your games didn't change");
  console.log("ALL OK");
})().catch(e => { console.error(e); process.exit(1); });
