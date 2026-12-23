// 0.9.4: the settings journal (core.js Store). A setting changed adds a line to settings.log instead of rewriting
// canonsync.json; a full save folds it in; loading applies it on top; changes made while a save in pieces is being
// built are kept; a reader without the journal (older screens) still finds a complete file. Run: node test_102.js
const C = require("./core.js");
const ok = (c, m) => { if (!c) { console.error("FAIL " + m); process.exit(1); } console.log("ok  " + m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const files = {}; let fullSaves = 0, appends = 0;
  const persist = () => ({
    load: () => files["canonsync.json"] || "", save: t => { fullSaves++; files["canonsync.json"] = t; return true; },
    settingsLog: { load: () => files["settings.log"] || "", append: t => { appends++; files["settings.log"] = (files["settings.log"] || "") + t; }, clear: () => { files["settings.log"] = ""; } },
  });
  // a big file to begin with
  const a = new C.Store(persist());
  for (let i = 0; i < 3000; i++) a.itemsMap.set("x" + i, { source: "imdb", kind: "rating", list_name: "", key: "tt" + i, title: "Film " + i });
  a.set("start", "1"); a.flush(true);
  const size = files["canonsync.json"].length; fullSaves = 0;
  // 1. settings changes: lines, no full save
  for (let i = 0; i < 20; i++) a.set("k" + (i % 4), "v" + i);
  await sleep(900);
  ok(fullSaves === 0 && appends === 1 && files["settings.log"].split("\n").filter(Boolean).length === 20, `20 changes: one append of 20 lines, no rewrite of the ${Math.round(size / 1024)} KB file`);
  // 2. loading: the file, then the journal on top; a reader without the journal still gets a complete (older) file
  const b = new C.Store(persist());
  ok(b.get("k3") === "v19" && b.get("start") === "1" && b.itemsMap.size === 3000, "loading applies the journal on top of the file");
  const old = new C.Store({ load: () => files["canonsync.json"], save: () => {} });
  ok(old.get("start") === "1" && old.get("k3") === "" && old.itemsMap.size === 3000, "older screens (no journal) read a complete file, without the newest settings");
  // 3. a full save folds the journal in
  a.itemsMap.set("y", { source: "imdb", kind: "rating", list_name: "", key: "tt9", title: "New" }); a.flush(true);
  ok(files["settings.log"] === "" && JSON.parse(files["canonsync.json"]).settings.k3 === "v19", "a full save holds every setting and empties the journal");
  // 4. a save in pieces: a setting changed while it's being built survives
  const p = persist(); p.saveParts = async (parts) => { await sleep(50); files["canonsync.json"] = parts.join(""); fullSaves++; return true; };
  const c = new C.Store(p);
  c.itemsMap.set("z", { source: "imdb", kind: "rating", list_name: "", key: "tt10", title: "Z" });
  const saving = c._flushParts();
  await sleep(5); c.set("during", "yes"); await saving; await sleep(900);
  const d = new C.Store(persist());
  ok(d.get("during") === "yes" && /during/.test(files["settings.log"]), "a setting changed during a save in pieces is kept in the journal");
  // 5. the journal grows past 300 KB: a full save folds it
  fullSaves = 0; const e = new C.Store(persist());
  for (let i = 0; i < 40; i++) e.set("big" + i, "x".repeat(9000));
  await sleep(1200);
  ok(fullSaves >= 1 && (files["settings.log"] || "").length < 300000, "a journal past 300 KB is folded by a full save");
  // 6. the website's copy (loadData) replaces the settings and the journal goes
  const f = new C.Store(persist()); f.set("local", "1"); await sleep(900);
  f.loadData({ settings: { fromWeb: "yes" }, items: [] }); f.flush(true);
  const g = new C.Store(persist());
  ok(g.get("fromWeb") === "yes" && g.get("local") === "" && files["settings.log"] === "", "the website's merged copy wins and the journal is emptied (it can't put old values back)");
  // 7. foldSettings before the website sync; deleting through the journal (null)
  const h = new C.Store(persist()); h.set("toFold", "1"); await sleep(900); h.foldSettings();
  ok(files["settings.log"] === "" && JSON.parse(files["canonsync.json"]).settings.toFold === "1", "foldSettings writes the journal into the file before the website reads it");
  files["settings.log"] = JSON.stringify(["toFold", null]) + "\n" + '["torn"';
  ok(new C.Store(persist()).get("toFold") === "", "a null in the journal removes a setting; a torn last line is skipped");
  console.log("ALL OK"); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
