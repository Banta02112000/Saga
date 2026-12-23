// 0.9.3: phone and website editing the same thing while apart (site/merge.js). Progress goes to the furthest page, a
// rating is never lost to a copy without one, and both sides' reading-log, timed-reading and play-session entries are
// kept; a deliberate change on one side still wins. Made-up data. Run: node test_100.js
const { merge3, mergeText } = require("../site/merge.js");
const ok = (c, m) => { if (!c) { console.error("FAIL " + m); process.exit(1); } console.log("ok  " + m); };
const base = { books: [{ id: "b", title: "Lunga strada", currentPage: 50, rating: 0, log: [{ t: 1, p: 50 }], timed: [] }] };
const phone = { books: [{ id: "b", title: "Lunga strada", currentPage: 60, rating: 0, log: [{ t: 1, p: 50 }, { t: 2, p: 60 }], timed: [{ t0: 10, t1: 20, p0: 50, p1: 60 }] }] };
const site = { books: [{ id: "b", title: "Lunga strada", currentPage: 80, rating: 4, log: [{ t: 1, p: 50 }, { t: 3, p: 80 }], timed: [{ t0: 30, t1: 40, p0: 60, p1: 80 }] }] };
const r = merge3(base, phone, site, "books.json").books[0];
ok(r.currentPage === 80, "page reached: the furthest of the two (80, not the phone's 60)");
ok(r.rating === 4, "a rating given on the website isn't lost to the phone's unrated copy");
ok(r.log.map(x => x.t).join() === "1,2,3" && r.timed.map(x => x.t0).join() === "10,30", "reading log and timed sessions: both sides' entries kept");
const g = merge3({ games: [{ id: "g", sessions: [{ d: "2026-01-01", mins: 30 }] }] }, { games: [{ id: "g", sessions: [{ d: "2026-01-01", mins: 30 }, { d: "2026-02-01", mins: 60, note: "timer" }] }] }, { games: [{ id: "g", sessions: [{ d: "2026-01-01", mins: 30 }, { d: "2026-02-02", mins: 20 }] }] }, "games.json").games[0];
ok(g.sessions.length === 3, "play sessions logged on both: all three kept");
const g2 = merge3({ games: [{ id: "g", sessions: [{ d: "2026-01-01", mins: 30 }, { d: "2026-02-01", mins: 60 }] }] }, { games: [{ id: "g", sessions: [{ d: "2026-01-01", mins: 30 }] }] }, { games: [{ id: "g", sessions: [{ d: "2026-01-01", mins: 30 }, { d: "2026-02-01", mins: 60 }, { d: "2026-03-01", mins: 10 }] }] }, "games.json").games[0];
ok(g2.sessions.map(x => x.d).join() === "2026-01-01,2026-03-01", "a session removed on the phone stays removed; one added on the website comes in");
const un = merge3({ items: { x: { rating: 7, status: "watched" } } }, { items: { x: { rating: 0, status: "watched" } } }, { items: { x: { rating: 7, status: "watched" } } }, "library.json");
ok(un.items.x.rating === 0, "a rating removed on purpose on one side (the other untouched) stays removed");
const st = merge3({ items: { x: { status: "watching" } } }, { items: { x: { status: "paused" } } }, { items: { x: { status: "dropped" } } }, "library.json");
ok(st.items.x.status === "paused", "a real conflict elsewhere (status changed on both): the phone's, as before");
const t = mergeText("books.json", JSON.stringify(base), JSON.stringify(phone), JSON.stringify(site));
ok(JSON.parse(t).books[0].currentPage === 80, "the same through mergeText (what the server calls)");
console.log("ALL OK");
