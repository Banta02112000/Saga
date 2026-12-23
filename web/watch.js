// 0.9.1: the Watch tab, moved out of app.js: the library and its search, a title's page, every record of a title
// and what came from a sync, and the AI helpers these use (canon seeds, game sorting, remakes)
// A part of app.js, in its own file: it gets what it uses from the rest of the app through A, and gives back what
// the app uses (made by scripts/split_app.js; the names it uses are listed in app.js where it's put together).
(function (root) {
  "use strict";
  (root.SagaParts = root.SagaParts || {}).watchtab = function (A) {
  // ---- title lookup: every record of a title and what happened to it
  function lookupRows(q) {
    const n = A.L.norm(q);
    if (n.length < 2) return null;
    const recs = A.db.items(null, null).filter(r => A.L.norm(r.title).includes(n)).slice(0, 60);
    const libs = A.lib.all().filter(it => A.L.norm(it.title).includes(n) || A.L.norm(it.orig || "").includes(n)).slice(0, 30);
    const gms = A.secOn("games") ? A.games.visible().filter(g => A.L.norm(g.title).includes(n)).slice(0, 10) : [];
    const rows = recs.map(r => {
      const base = `${r.source}${r.kind ? " " + r.kind : ""}${r.list_name ? " (" + r.list_name + ")" : ""} · ${r.medium}${r.year ? " · " + r.year : ""}${r.rating ? " · ★" + r.rating : ""}${r.imdb ? " · " + r.imdb : ""}`;
      if (r.medium === "Video Game") return { r, base, verdict: gms.some(g => A.L.norm(g.title) === A.L.norm(r.title)) ? "in Games" : "a game: goes to the Games tab at the next sync", act: "" };
      if (r.medium === "Episode") return { r, base, verdict: "an episode: its rating shows on the series' episode list", act: "" };
      if (r.kind === "collection") return { r, base, verdict: "in your Trakt collection only (collections don't go into the library)", act: "" };
      if (r.kind === "list" && !A.listOn(r.source, r.list_name)) return { r, base, verdict: `on the list “${r.list_name}”, which isn't switched on for the library`, act: `<button class="btn small" data-action="listlib" data-k="${A.esc(r.source + "|" + (r.list_name || ""))}" data-on="1">Switch the list on</button>` };
      const o = { type: r.medium === "TV Series" ? "show" : "movie", title: r.title, year: r.year || null, imdb: r.imdb || null, tmdb: r.tmdb ? +r.tmdb : null };
      const it = A.lib.find(o), key = A.L.adoptKey(o);
      if (it) return { r, base, verdict: `in the library as “${it.title}”${it.year ? ` (${A.L.span(it)})` : ""}: ${LST[it.status] || it.status}${it.rating ? `, ★${it.rating}` : ", no rating"}${it.ratedHere ? " (rated in Saga, so imports don't change it)" : ""}`, act: `<button class="btn quiet small" data-action="libopen" data-id="${A.esc(it.id)}">Open</button>` };
      if (A.lib.adopted[key]) return { r, base, verdict: "you removed it from the library, so syncs leave it out", act: `<button class="btn small" data-action="lookback" data-k="${A.esc(key)}">Bring back</button>` };
      return { r, base, verdict: A.db.get("lib_adopt", "1") === "1" ? "not brought in yet" : "not brought in: adding synced titles is off in Settings", act: `<button class="btn small" data-action="lookback" data-k="${A.esc(key)}">Bring in now</button>` };
    });
    return { rows, libs: libs.filter(it => !rows.some(x => x.verdict.includes(`“${it.title}”`))), gms };
  }
  function lookupHtml(q) {
    const res = lookupRows(q || "");
    if (!res) return "";
    if (!res.rows.length && !res.libs.length && !res.gms.length) return `<p class="small">No record of “${A.esc(q)}” from any sync or import. It isn't on IMDb or Trakt under that name, or that list hasn't synced yet.</p>`;
    return `<div class="errlog">${res.rows.map(x => `<div><small>${A.esc(x.base)}</small><b>${A.esc(x.r.title)}</b>: ${A.esc(x.verdict)} ${x.act}</div>`).join("")}
      ${res.libs.map(it => `<div><small>library only (added in Saga or from ${A.esc(it.src || "an import")})</small><b>${A.esc(it.title)}</b>${it.year ? ` (${A.esc(A.L.span(it))})` : ""}: ${A.esc(LST[it.status] || it.status)}${it.rating ? `, ★${it.rating}` : ""} <button class="btn quiet small" data-action="libopen" data-id="${A.esc(it.id)}">Open</button></div>`).join("")}
      ${res.gms.map(g => `<div><small>Games tab</small><b>${A.esc(g.title)}</b>: ${A.esc(g.status)}${g.rating ? `, ★${g.rating}` : ""}</div>`).join("")}</div>`;
  }
  function libTotals() {
    const t = { titles: 0, rated: 0, er: 0, eps: 0 };
    for (const it of A.lib.all()) { t.titles++; if (it.rating) t.rated++; if (it.er) t.er += Object.keys(it.er).length; t.eps += Object.keys(it.eps).length; }
    return t;
  }
  // 0.5.8: these two run as generators: in one go when called plainly, or in slices with pauses during a sync
  const runGen = g => { let r; do { r = g.next(); } while (!r.done); return r.value; };
  async function runGenSoft(g) { let r, t = Date.now(); do { r = g.next(); if (Date.now() - t > 10) { await A.C.breathe(0); t = Date.now(); } } while (!r.done); return r.value; }
  function adoptEpRatings(ieps) { return runGen(adoptEpRatingsG(ieps)); }
  function* adoptEpRatingsG(ieps) {
    let n = 0, Y = 0;
    const shows = A.lib.all().filter(x => x.type === "show");
    const byImdb = new Map(), byTmdb = new Map(), byName = new Map();
    const index = x => { if (x.imdb) byImdb.set(x.imdb, x); if (x.tmdb) byTmdb.set(String(x.tmdb), x); const k = A.L.norm(x.title); if (!byName.has(k)) byName.set(k, x); if (x.orig) { const o = A.L.norm(x.orig); if (!byName.has(o)) byName.set(o, x); } };
    for (const x of shows) index(x);
    const put = (it, k, r) => { it.er = it.er || {}; if (!it.er[k] && r && !(it.erMine && it.erMine[k])) { it.er[k] = +r; n++; } };
    // 0.5.9: a rated episode is a watched episode: ticked (on the day it was rated when known), and its series moves
    // from the watchlist to Watching. A series not in the library yet is added, unless you removed it.
    const tick = (it, k, d) => {
      if (!it.eps[k]) { it.eps[k] = d || A.TODAY(); if (!d) A.L.markBulk(it, k); n++; }
      if (it.status === "watchlist") { it.status = "watching"; it.updated = Date.now(); }
    };
    const showFor = (p, fallbackTitle) => {
      let it = (p.tmdb && byTmdb.get(String(p.tmdb))) || (p.imdb && byImdb.get(p.imdb)) || byName.get(A.L.norm(p.t || fallbackTitle || ""));
      if (it && A.lib.items[it.id] !== it) it = null;
      if (it || !(p.t || fallbackTitle)) return it || null;
      const ak = p.imdb || `show|${A.L.norm(p.t || fallbackTitle)}|${p.y || ""}`;
      if (A.lib.adopted[ak]) return null; // brought in before and since removed by you
      A.lib.adopted[ak] = 1;
      it = A.lib.add({ type: "show", title: p.t || fallbackTitle, year: p.y || null, imdb: p.imdb || null, tmdb: p.tmdb ? +p.tmdb : null, src: "sync" }, "watching").item;
      it.autoWatching = true; index(it); n++;
      return it;
    };
    let tr = {};
    try { tr = JSON.parse(A.db.get("ep_ratings", "{}")) || {}; } catch (e) { tr = {}; }
    for (const p of Object.values(tr)) {
      const it = showFor(p);
      if (it) for (const [k, r] of Object.entries(p.r || {})) { put(it, k, r); if (r > 0) tick(it, k, (p.d || {})[k]); }
      if ((++Y & 63) === 0) yield;
    }
    for (const [sid, p] of Object.entries(ieps || {})) {
      const it = showFor(Object.assign({ imdb: sid }, p));
      if (it) for (const [k, r] of Object.entries(p.r || {})) { put(it, k, r); if (r > 0) tick(it, k, (p.d || {})[k] || ((p.eps || {})[k] && typeof p.eps[k] === "string" ? p.eps[k] : null)); }
      if ((++Y & 63) === 0) yield;
    }
    {
      const epIx = new Map(); // show -> episode name -> "s:e"
      for (const r of A.db.items("imdb", ["rated"])) {
        if (r.medium !== "Episode" || !r.rating) continue;
        // "Series: Episode" — the series name can hold ": " itself, so each split is tried against your library
        // (no series is created from a CSV row: it carries no series id, and a wrong split would add a wrong title)
        let it = null, epName = "";
        for (let cut = String(r.title).indexOf(": "); cut > 0 && !it; cut = r.title.indexOf(": ", cut + 2)) { const x = byName.get(A.L.norm(r.title.slice(0, cut))); if (x && A.lib.items[x.id] === x) { it = x; epName = r.title.slice(cut + 2); } }
        if (!it) continue;
        const d = String(r.rated_at || r.date || "").slice(0, 10) || null;
        if (!it.epl || !it.epl.length) {
          // the episode list isn't loaded yet: kept by name, ticked as soon as it is (library.js pendingEps)
          const pk = A.L.norm(epName);
          it.epRatedPending = it.epRatedPending || {};
          if (!it.epRatedPending[pk]) { it.epRatedPending[pk] = { r: +r.rating, d }; n++; }
          if (it.status === "watchlist") it.status = "watching";
          continue;
        }
        let ix = epIx.get(it);
        if (!ix) { ix = new Map(); for (const x of it.epl) if (x[3]) { const k = A.L.norm(x[3]); ix.set(k, ix.has(k) ? null : A.L.epKey(x[0], x[1])); } epIx.set(it, ix); }
        const k = ix.get(A.L.norm(epName));
        if (k) { put(it, k, r.rating); tick(it, k, d); }
        if ((++Y & 255) === 0) yield;
      }
    }
    return n;
  }
  function adoptRows() {
    A.listMemo = { on: {}, lists: A.syncedLists() };
    try { return A.db.items(null, ["watched", "rated", "watchlist", "list"]).filter(r => r.source !== "app" && (r.kind !== "list" || A.listOn(r.source, r.list_name))); } finally { A.listMemo = null; }
  }
  function libAdopt() {
    if (A.db.get("lib_adopt", "1") !== "1") return 0;
    return libAdoptRest(A.lib.adopt(adoptRows()));
  }
  // during a sync: the same in small steps, with pauses, so taps and scrolling keep working
  async function libAdoptSoft() {
    if (A.db.get("lib_adopt", "1") !== "1") return 0;
    const rows = adoptRows();
    await A.C.breathe(0);
    const n = await A.lib.adoptSliced(rows, () => A.C.breathe(0));
    await A.C.breathe(0);
    return runGenSoft(libAdoptRestG(n));
  }
  function libAdoptRest(n) { return runGen(libAdoptRestG(n)); }
  function* libAdoptRestG(n) {
    let Y = 0;
    // episodes you've watched on Trakt, with the day you watched each one, merged into the library every time
    let prog = {}, changed = 0;
    try { prog = JSON.parse(A.db.get("trakt_progress", "{}")) || {}; } catch (e) { prog = {}; }
    // series looked up through maps built once (a scan per series froze the screen with a big library)
    const byTmdb = new Map(), byImdb = new Map(), byName = new Map();
    const index = x => { if (x.type !== "show") return; if (x.tmdb && !byTmdb.has(String(x.tmdb))) byTmdb.set(String(x.tmdb), x); if (x.imdb && !byImdb.has(x.imdb)) byImdb.set(x.imdb, x);
      const k = A.L.norm(x.title); if (k) { const a = byName.get(k); if (a) a.push(x); else byName.set(k, [x]); } };
    for (const x of A.lib.all()) { index(x); if ((++Y & 1023) === 0) yield; }
    for (const [tmdbId, p] of Object.entries(prog)) {
      if ((++Y & 31) === 0) yield;
      let it = byTmdb.get(String(tmdbId)) || (p.imdb && byImdb.get(p.imdb)) || null;
      if (!it) it = (byName.get(A.L.norm(p.t)) || []).find(x => !p.y || !x.year || Math.abs(x.year - p.y) <= 1) || null;
      if (!it) { if (A.lib.adopted[p.imdb || `show|${A.L.norm(p.t)}|${p.y || ""}`]) continue; it = A.lib.add({ type: "show", title: p.t, year: p.y || null, imdb: p.imdb || null, tmdb: +tmdbId || null, src: "trakt" }, "watching").item; index(it); }
      if (!it.tmdb && +tmdbId) it.tmdb = +tmdbId;
      const fallback = (p.last || "").slice(0, 10);
      for (const [sn, nums] of Object.entries(p.eps || {})) for (const e of nums) {
        const k = A.L.epKey(+sn, e);
        if (!it.eps[k]) { it.eps[k] = (p.d && p.d[k]) || fallback; if (!(p.d && p.d[k])) A.L.markBulk(it, k); changed++; }
      }
      if (it.status === "watchlist" || (it.status === "watched" && !A.lib.caughtUp(it) && it.epl)) it.status = "watching";
    }
    // episodes you rated on IMDb count as watched (IMDb keeps no other episode progress)
    let ieps = {};
    try { ieps = JSON.parse(A.db.get("imdb_eps", "{}")) || {}; } catch (e) { ieps = {}; }
    for (const [sid, p] of Object.entries(ieps)) {
      if ((++Y & 31) === 0) yield;
      let it = byImdb.get(sid) || null; // through the maps above: a scan of the whole library per series froze the screen
      if (!it && p.t) it = (byName.get(A.L.norm(p.t)) || []).find(x => !p.y || !x.year || Math.abs(x.year - p.y) <= 1) || null;
      if (it && A.lib.items[it.id] !== it) it = null;
      if (!it) { if (!p.t || A.lib.adopted[sid]) continue; it = A.lib.add({ type: "show", title: p.t, year: p.y || null, imdb: sid, src: "imdb" }, "watching").item; index(it); }
      if (!it.imdb) it.imdb = sid;
      for (const [k, d] of Object.entries(p.eps || {})) if (!it.eps[k]) { it.eps[k] = typeof d === "string" ? d : A.TODAY(); changed++; }
      if (it.status === "watchlist") it.status = "watching";
    }
    yield;
    changed += yield* adoptEpRatingsG(ieps);
    yield;
    // a series marked watched elsewhere but with no episodes yet waits in Watching, unless it's known to have ended
    A.lib.all().forEach(it => { if (it.type === "show" && it.status === "watched" && !it.ended && !Object.keys(it.eps).length && !it.watches.length) { it.status = "watching"; it.autoWatching = true; } });
    yield;
    changed += A.lib.settleAll();
    yield;
    for (const it of A.lib.all()) { if (it.status === "watchlist" && it.type === "movie" && A.seenElsewhere(it)) { it.status = "watched"; changed++; } if ((++Y & 511) === 0) yield; }
    if (n || changed) A.libSave();
    return n;
  }
  function libThumb(it, big) {
    const cls = `thumb${big ? " big" : ""}`;
    if (it.poster) return `<img class="${cls}" loading="lazy" src="${A.esc(A.httpsUrl(it.poster))}" alt="" data-fb="ph" data-fbc="thumb ph ${it.type === "show" ? "series" : "movie"}${big ? " big" : ""}" data-fbt="${A.esc(A.initials(it.title))}">`;
    return `<div class="${cls} ph ${it.type === "show" ? "series" : "movie"}" aria-hidden="true">${A.esc(A.initials(it.title))}</div>`;
  }
  const typeTag = it => A.medTag(it.type === "show" ? "TV Series" : "Movie");
  const LST = { watchlist: "Watchlist", watching: "Watching", paused: "Paused", watched: "Watched", dropped: "Dropped" };
  const timesTxt = n => (n > 1 ? `${n}×` : "");
  function libSub(it) {
    const bits = [];
    if (it.year) bits.push(A.L.span(it));
    bits.push(it.type === "movie" && it.watches.length > 1 ? `Watched ${it.watches.length}×` : LST[it.status]);
    if (it.type === "show" && it.watches.length) bits.push(`${it.watches.length} full run${it.watches.length === 1 ? "" : "s"}`);
    return bits.map(b => `<span>${A.esc(b)}</span>`).join(" · ");
  }
  function libRow(it, opts = {}) {
    const n = it.type === "show" && it.status !== "watched" && !opts.noNext ? A.lib.nextEp(it) : null;
    const nline = n ? (n.upcoming ? (n.date ? `Next: S${n.s} E${n.e} on ${A.esc(A.shortDay(n.date))}` : `S${n.s} E${n.e} not out yet`) : `Next: S${n.s} E${n.e}${n.left > 1 ? ` · ${n.left} to watch` : ""}${(() => { const tl = A.lib.timeLeft(it); return tl && tl.mins ? ` · ${lenTxt(tl.mins)} left` : ""; })()}`) : "";
    return `<div class="item" data-action="libopen" data-id="${A.esc(it.id)}">${libThumb(it)}
      <div class="grow body"><div class="ttl"><b>${A.esc(it.title)}</b></div>
        <div class="sub">${typeTag(it)}<span class="muted ellipsis">${opts.sub || libSub(it)}</span></div>
        ${nline ? `<div class="sub"><span class="small ellipsis" style="color:var(--action)">${nline}</span></div>` : ""}</div>
      ${opts.trail || (it.rating ? `<span class="pct">★ ${it.rating}</span>` : "")}</div>`;
  }
  function libResultRow(r, i) {
    const have = A.lib.find(r);
    return `<div class="item" data-action="libpeek" data-i="${i}">${libThumb(r)}
      <div class="grow body"><div class="ttl"><b>${A.esc(r.title)}</b></div>
        <div class="sub">${typeTag(r)}<span class="muted ellipsis">${A.esc([r.year, r.network, r.orig && r.orig !== r.title ? r.orig : ""].filter(Boolean).join(" · "))}</span></div>
        ${have ? `<div class="sub"><span class="small" style="color:var(--ok)">In your library · ${A.esc(LST[have.status])}</span></div>` : ""}</div>
      ${have ? A.icon("chev") : `<button class="seen" data-action="libadd" data-i="${i}" data-v="watchlist" aria-label="Add ${A.esc(r.title)} to your watchlist">${A.icon("plus")}</button>`}</div>`;
  }
  // 0.5.9: the main numbers for a set of library titles (the strip on top of Library and Anime, and Stats)
  function watchStats(items) {
    let mins = 0, rewatches = 0, done = 0, eps = 0;
    const r = { movie: [], show: [], ep: [] };
    for (const it of items) {
      if (it.status === "watched") done++;
      if (it.type === "movie") { const w = Math.max(it.watches.length, it.status === "watched" ? 1 : 0); mins += (it.runtime || 0) * w; rewatches += Math.max(0, it.watches.length - 1); }
      else { const n = Object.keys(it.eps || {}).length; eps += n; mins += n * (it.runtime || it.epRuntime || 0); }
      if (it.rating > 0) r[it.type === "show" ? "show" : "movie"].push(it.rating);
      for (const v of Object.values(it.er || {})) if (v > 0) r.ep.push(v);
    }
    const A = a => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 10) / 10 : null);
    const all = [...r.movie, ...r.show];
    return { n: items.length, done, pct: items.length ? Math.round((100 * done) / items.length) : 0, hours: Math.round(mins / 60), eps, rewatches,
      avgMovie: A(r.movie), avgShow: A(r.show), avgEp: A(r.ep), avgAll: A(all), nMovie: r.movie.length, nShow: r.show.length, nEp: r.ep.length };
  }
  function watchStrip(items) {
    const s = watchStats(items);
    return `<div class="sstrip"><div><b>${A.fmt(s.n)}</b><span>titles</span></div><div><b>${s.pct}%</b><span>watched</span></div>${s.hours ? `<div><b>${A.fmt(s.hours)} h</b><span>watched</span></div>` : ""}
      <div><b>${s.avgAll != null ? "★ " + s.avgAll : "–"}</b><span>average</span></div>${s.avgMovie != null ? `<div><b>★ ${s.avgMovie}</b><span>films</span></div>` : ""}${s.avgShow != null ? `<div><b>★ ${s.avgShow}</b><span>series</span></div>` : ""}
      ${s.avgEp != null ? `<div><b>★ ${s.avgEp}</b><span>episodes (${A.fmt(s.nEp)})</span></div>` : ""}${s.rewatches ? `<div><b>${A.fmt(s.rewatches)}</b><span>rewatches</span></div>` : ""}</div>`;
  }
  function libTile(it) {
    const n = it.type === "show" && it.status === "watching" ? A.lib.nextEp(it) : null;
    const s = A.ui.libF === "watchlist" || A.ui.libF === "services" ? A.streamsFor(it) : null;
    const badge = n ? (n.upcoming ? (n.date ? A.shortDay(n.date).replace(/ \d{4}$/, "") : "Soon") : `S${n.s} E${n.e}`) : s && s.mine ? A.shortName(s.o.name) : s && s.vpn ? `VPN ${s.vpn.flag}` : "";
    return Kit.tile({ key: "lib:" + it.id, title: it.title, img: it.poster, kind: it.type, badge, badgeAcc: !!(n && !n.upcoming) || !!(s && s.mine), badgeR: it.type === "movie" && it.watches.length > 1 ? `${it.watches.length}×` : it.rating ? `★ ${it.rating / 2}` : "",
      progress: it.type === "show" && it.status === "watching" ? A.progressOf(it) : null, done: it.status === "watched" || (A.ui.sel && A.ui.sel.has(it.id)), attrs: A.ui.sel ? `data-action="libsel" data-id="${A.esc(it.id)}" aria-pressed="${A.ui.sel.has(it.id)}"` : `data-action="libopen" data-id="${A.esc(it.id)}"` },
      it.title, [A.L.span(it), it.type === "show" ? "Series" : "Film"].filter(Boolean).join(" · "));
  }
  function renderAnime() { return renderLibrary(true); }
  function renderLibrary(anime) {
    anime = anime === true;
    const all = A.lib.all().filter(it => !!it.anime === anime), c = A.lib.counts();
    for (const k of ["all", "watchlist", "watching", "paused", "watched", "dropped", "movie", "show"]) c[k] = 0;
    c.eps = 0; c.rewatches = 0;
    for (const it of all) { c.all++; c[it.status]++; c[it.type]++; c.eps += Object.keys(it.eps).length; if (it.watches.length > 1) c.rewatches += it.watches.length - 1; }
    const ty = A.ui.libType || "all";
    const head = `<div class="toolbar"><input type="search" data-input="libQ" value="${A.esc(A.ui.libQ || "")}" placeholder="${anime ? "Search anime on MyAnimeList" : "Search any film or series to add"}" autocomplete="off" enterkeyhint="search">
        <button class="btn primary" data-action="libsearch" ${A.ui.libBusy ? "disabled" : ""} aria-label="Search">${A.icon("missing")}</button></div>`;
    if (A.ui.libRes || A.ui.libBusy) {
      const res = (A.ui.libRes || []).filter(r => ty === "all" || r.type === ty);
      return head + `<div class="chips" style="margin-bottom:12px">${[["all", "Films & series"], ["movie", "Films"], ["show", "Series"]].map(([k, l]) => `<button class="chip" data-action="libtype" data-v="${k}" aria-pressed="${ty === k}">${l}</button>`).join("")}</div>
        <div class="sechead"><h2>${A.ui.libBusy ? "Searching…" : `${res.length} result${res.length === 1 ? "" : "s"}`}</h2><button class="btn quiet small" data-action="libclear">Back to your library</button></div>
        ${A.ui.libBusy ? "" : res.length ? Kit.grid(res.map(r => { const i = A.ui.libRes.indexOf(r), have = A.lib.find(r); return Kit.tile({ title: r.title, img: r.poster, kind: r.type, badge: have ? LST[have.status] : "", done: have && have.status === "watched", attrs: `data-action="libpeek" data-i="${i}"` }, r.title, [r.year, r.type === "show" ? "Series" : "Film", r.network].filter(Boolean).join(" · ")); })) : `<p class="muted">Nothing found for “${A.esc(A.ui.libQ)}”.</p>`}
        <p class="small muted" style="margin-top:14px">${anime ? "Results from MyAnimeList." : A.db.get("tmdb_key") ? "Results from TMDB." : "Results from TVmaze (series) and iTunes (films). A free TMDB key in Settings gives better matches and Italian titles."}</p>`;
    }
    if (!all.length) {
      if (anime) return head + `<div class="empty2"><div class="kicker">Anime</div><h2>Your anime, separately</h2>
        <p>Search MyAnimeList above to add series and films, tick episodes as they air, and import your MyAnimeList or AniList list. Anime already in your library shows up here once it's recognised (Japanese animation on TMDB, TVmaze or MyAnimeList), or mark one yourself from its page.</p>
        <div class="row wrap" style="justify-content:center"><button class="btn" data-action="go" data-sec="settings" data-scroll="importhub">${A.icon("upload")}Import MyAnimeList / AniList</button></div></div>`;
      return head + `<div class="empty2"><div class="kicker">Library</div><h2>Track every film and series</h2>
        <p>Search above to add titles. Mark what you've seen, keep a watchlist, tick episodes as you go and log every rewatch with its date.</p>
        <div class="row wrap" style="justify-content:center"><button class="btn" data-action="go" data-sec="settings" data-scroll="importhub">${A.icon("upload")}Import from another app</button>
        ${A.db.items().length ? `<button class="btn" data-action="libadoptnow">${A.icon("sync")}Add my IMDb and Trakt titles</button>` : ""}</div></div>`;
    }
    const f = A.ui.libF || (c.watching ? "watching" : "all");
    const sorters = { recent: (a, b) => (b.updated || 0) - (a.updated || 0), title: (a, b) => a.title.localeCompare(b.title), rating: (a, b) => (b.rating || 0) - (a.rating || 0) || a.title.localeCompare(b.title), year: (a, b) => (b.year || 0) - (a.year || 0) };
    const q = A.L.norm(A.ui.libFilterQ || "");
    const okF = it => f === "all" || (f === "watchlist" ? it.status === "watchlist" && !A.isFinished(it) : f === "services" ? it.status === "watchlist" && !A.isFinished(it) && A.streamsFor(it) : it.status === f);
    const tags = A.allTags();
    if (A.ui.libTag && !tags.some(([t]) => t === A.ui.libTag)) A.ui.libTag = "";
    // a chosen tag works as a list of its own: it shows every title with that tag, whatever its status
    const list = all.filter(it => (A.ui.libTag ? (it.tags || []).includes(A.ui.libTag) : okF(it)) && (ty === "all" || it.type === ty) && (!q || A.L.norm(it.title).includes(q))).sort(sorters[A.ui.libSort || "recent"]);
    const lim = A.ui.libLimit || 150;
    c.watchlist = all.filter(it => it.status === "watchlist" && !A.isFinished(it)).length;
    const chips = [["watching", "Watching"], ["watchlist", "Watchlist"], ["services", "Streaming for me"], ["paused", "Paused"], ["watched", "Watched"], ["dropped", "Dropped"], ["all", "All"]];
    return head + `<div class="chips" style="margin-bottom:10px">${!anime && window.SagaShelf ? `<button class="chip" data-action="shelfopen">Shelf${SagaShelf.count() ? ` <span class="muted">${A.fmt(SagaShelf.count())}</span>` : ""}</button>` : ""}${chips.map(([k, l]) => `<button class="chip" data-action="libfilter" data-v="${k}" aria-pressed="${f === k}">${l}${c[k] != null ? ` <span class="muted">${A.fmt(c[k])}</span>` : ""}</button>`).join("")}</div>
      ${tags.length ? `<div class="tagrow" style="margin-bottom:10px">${tags.slice(0, 20).map(([t, n]) => `<button class="tagchip" data-action="libtag" data-v="${A.esc(t)}" aria-pressed="${A.ui.libTag === t}">${A.esc(t)} <span style="opacity:.6">${n}</span></button>`).join("")}</div>` : ""}
      <div class="toolbar"><input type="search" data-input="libFilterQ" value="${A.esc(A.ui.libFilterQ || "")}" placeholder="Filter your library" autocomplete="off">
        <select data-libtype="1" aria-label="Type">${[["all", "Films & series"], ["movie", "Films"], ["show", "Series"]].map(([k, l]) => `<option value="${k}" ${ty === k ? "selected" : ""}>${l}</option>`).join("")}</select>
        <select data-libsort="1" aria-label="Sort">${[["recent", "Recent"], ["title", "Title"], ["rating", "Rating"], ["year", "Year"]].map(([k, l]) => `<option value="${k}" ${(A.ui.libSort || "recent") === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      ${f === "services" ? `<p class="small muted">Watchlist titles on ${A.esc(A.myServices().join(", "))}${A.P_settings().feat("vpn") ? ", or elsewhere with a VPN" : ""}. Where things stream is looked up after each sync (needs a TMDB key).</p>` : ""}
      ${watchStrip(list)}
      <div class="row" style="margin:0 0 10px;gap:8px">${A.ui.sel ? `<b class="grow">${A.fmt(A.ui.sel.size)} selected</b><button class="btn quiet small" data-action="libselall">Select all ${A.fmt(Math.min(list.length, lim))}</button><button class="btn quiet small" data-action="libselend">Done</button>` : `<span class="grow"></span><button class="btn quiet small" data-action="libselstart">Select</button>`}</div>
      ${A.ui.sel && A.ui.sel.size ? `<div class="chips" style="position:sticky;top:0;z-index:5;background:var(--bg);padding:6px 0;margin-bottom:8px">${[["watched", "Watched"], ["watchlist", "Watchlist"], ["watching", "Watching"], ["paused", "Paused"], ["dropped", "Dropped"]].map(([v, l]) => `<button class="chip" data-action="libbulk" data-v="${v}">${l}</button>`).join("")}<button class="chip" data-action="libbulk" data-v="list">${A.icon("plus")}List</button><button class="chip" data-action="libbulk" data-v="tag">Tag</button><button class="chip" data-action="libbulk" data-v="remove">Remove</button></div>` : ""}
      ${list.length ? Kit.grid(list.slice(0, lim).map(libTile)) : `<p class="muted">Nothing here yet.</p>`}
      ${list.length > lim ? `<button class="btn block automore" style="margin-top:16px" data-action="libmore">Show more (${A.fmt(list.length - lim)})</button>` : ""}
      <p class="small muted" style="margin-top:16px">${A.fmt(c.movie)} film${c.movie === 1 ? "" : "s"} · ${A.fmt(c.show)} series · ${A.fmt(c.eps)} episode${c.eps === 1 ? "" : "s"} ticked${c.rewatches ? ` · ${A.fmt(c.rewatches)} rewatch${c.rewatches === 1 ? "" : "es"}` : ""}</p>`;
  }
  async function libSearch() {
    const q = String(A.ui.libQ || "").trim();
    if (q.length < 2) return A.toast("Type at least two letters");
    A.ui.libBusy = true; A.ui.libRes = null; A.render();
    try { A.ui.libRes = A.ui.tab === "anime" ? await A.L.searchAnime(A.Native.http, q) : await A.L.search(A.Native.http, q, Object.assign(A.libOpt(), { type: A.ui.libType || "all" })); }
    catch (e) { A.ui.libRes = []; A.toast(`Search failed: ${e.message}`); }
    A.ui.libBusy = false; A.render();
  }
  // fetch details and the episode list in the background, then redraw whatever is open
  const libLoading = new Set(), libTried = new Set(); // one automatic lookup per title per session
  async function libDetails(it, force) {
    if (!it || libLoading.has(it.id)) return;
    const needCast = !it.castAt && !!A.db.get("tmdb_key") && !it.mal; // 0.6.9.9: length and cast, once
    if (!force && (libTried.has(it.id) || (it.type === "movie" && it.imdb && it.runtime && !needCast))) return;
    if (!force && it.type === "show" && it.epl && !needCast && Date.now() - (it.epChecked || 0) < 864e5) return;
    libLoading.add(it.id); libTried.add(it.id);
    let changed = false;
    try { changed = await A.L.details(A.Native.http, it, A.libOpt()); if (changed) A.libSave(); }
    catch (e) { if (force) A.toast(`Couldn't load details: ${e.message}`); }
    libLoading.delete(it.id);
    if (!changed && !force) return;
    if (A.ui.libOpen === it.id && A.$(".libsheet")) openLib(it.id);
    else if (!A.$("#overlay").innerHTML && (A.ui.sec === "home" || (A.ui.sec === "watch" && (A.ui.tab === "library" || A.ui.tab === "anime")))) A.render();
  }
  // One title: refresh its details and episodes, apply what IMDb and Trakt already reported for it, then ask Trakt for it alone.
  async function libSyncOne(it) {
    const said = [];
    try { if (await A.L.details(A.Native.http, it, A.libOpt())) said.push(it.type === "show" ? "episodes refreshed" : "details refreshed"); } catch (e) { said.push(`details failed (${e.message})`); }
    const n0 = A.L.norm(it.title);
    const rows = A.db.items(null, ["watched", "rated", "watchlist"]).filter(r => r.source !== "app" && ((it.imdb && r.imdb === it.imdb) || (r.norm === n0 && (!it.year || !r.year || Math.abs(r.year - it.year) <= 1))));
    const before = JSON.stringify([it.status, it.rating, it.watches]);
    if (rows.length) A.lib.adopt(rows);
    if (JSON.stringify([it.status, it.rating, it.watches]) !== before) said.push("rating and status updated from IMDb/Trakt");
    // 0.6.9.5: IMDb: your newest ratings read again (a title you just rated on IMDb is among them). Not on the
    // website: IMDb doesn't answer servers.
    // 0.6.9.8: and for a series, the episodes you rated on IMDb (a rated episode is a watched one): the newest 500
    // ratings are read, and every episode rating already stored for this series is applied
    const epsBefore = it.type === "show" ? Object.keys(it.eps || {}).length : 0, erBefore = it.type === "show" ? Object.keys(it.er || {}).length : 0;
    if (A.db.get("imdb_user") && !window.__sagaWeb) {
      try {
        const tpl = { get: k => A.db.get(k, ""), set: (k, v) => A.db.set(k, v) };
        const [groups] = await A.C.imdbRatings(A.Native.http, A.db.get("imdb_user"), it.type === "show" ? 500 : 250, tpl);
        for (const [k, items] of Object.entries(groups)) await A.db.addItemsAsync(items, "imdb", k, "");
        A.C.keepImdbEps(A.db, Object.values(groups).flat());
        const mineI = A.db.items("imdb", ["rated"]).find(r => (it.imdb && r.imdb === it.imdb) || (r.norm === n0 && (!it.year || !r.year || Math.abs(r.year - it.year) <= 1)));
        if (mineI) { A.lib.adopt([mineI]); said.push(`IMDb: rated ${mineI.rating}`); }
      } catch (e) { said.push(`IMDb: ${String(e.message).slice(0, 90)}`); }
    }
    if (it.type === "show") {
      let ieps = {}; try { ieps = JSON.parse(A.db.get("imdb_eps", "{}")) || {}; } catch (e) { ieps = {}; }
      await adoptEpRatings(ieps);
      const de = Object.keys(it.eps || {}).length - epsBefore, dr = Object.keys(it.er || {}).length - erBefore;
      if (de > 0 || dr > 0) { A.lib.afterEps(it); said.push(`IMDb: ${de > 0 ? `${de} episode${de === 1 ? "" : "s"} ticked` : ""}${de > 0 && dr > 0 ? ", " : ""}${dr > 0 ? `${dr} episode rating${dr === 1 ? "" : "s"}` : ""}`); }
    }
    if (A.db.get("token") || A.db.get("username")) {
      try {
        const t = await A.C.traktOne(A.Native.http, A.db.get("client_id"), A.db.get("token"), it, A.db.get("username"));
        let n = 0;
        if (it.type === "show") {
          for (const [k, d] of Object.entries(t.eps)) if (!it.eps[k]) { it.eps[k] = d || A.TODAY(); n++; }
          // episodes you rated on Trakt: rated means watched
          for (const [k, r] of Object.entries(t.epRatings || {})) { it.er = it.er || {}; if (!(it.erMine && it.erMine[k]) && r && it.er[k] !== r) { it.er[k] = r; n++; } if (!it.eps[k]) { it.eps[k] = A.TODAY(); A.L.markBulk(it, k); n++; } }
          if (n) A.lib.afterEps(it);
        } else { for (const d of t.watches) if (d && !it.watches.includes(d)) { it.watches.push(d); n++; } if (n) { it.watches.sort(); if (it.status !== "watched") it.status = "watched"; } }
        if (t.rating && !it.ratedHere && it.rating !== t.rating) { it.rating = t.rating; n++; if (it.type === "movie" && it.status === "watchlist") { it.status = "watched"; if (!it.watches.length) it.watches.push(""); } }
        if (t.watchlisted && !it.rating && !it.watches.length && !Object.keys(it.eps).length && it.status !== "watchlist") { it.status = "watchlist"; n++; }
        if (!it.imdb && /^tt\d+$/.test(t.id)) it.imdb = t.id;
        it.updated = Date.now();
        said.push(n ? `Trakt: ${[t.rating ? `rated ${t.rating}` : "", it.type === "show" ? `${Object.keys(t.eps).length} episodes watched` : `${t.watches.length} viewing${t.watches.length === 1 ? "" : "s"}`, t.watchlisted ? "on your watchlist" : ""].filter(Boolean).join(", ")}` : "Trakt has nothing new");
      } catch (e) { said.push(`Trakt: ${e.message}`); }
    } else said.push("no Trakt account in Settings");
    A.libSave();
    if (A.ui.libOpen === it.id && A.$(".libsheet")) openLib(it.id);
    A.toast(`${it.title}: ${said.join("; ")}`);
  }
  // the "Other AI" choice is ready: a key, or a local server with an address (and a key for Open WebUI)
  function aiReady() {
    const pr = A.C.AI_PRESETS[A.db.get("ai_preset", "openai")] || {};
    if (pr.local) return !!A.db.get("ai_base") && !!A.db.get("ai_model") && (pr.noKey || !!A.db.get("ai_key"));
    return !!A.db.get("ai_key");
  }
  // One title through the AI canon finder, whatever was checked before; says what its franchise now holds.
  // 0.7.9: copy and paste for everything the AI does. Settings › Canon finder and AI › "Copy-and-paste prompts" makes
  // every AI step hand you the prompt (for any AI chat: Gemini, Claude, ChatGPT…) and read the answer you paste back.
  // Without it, an API key is used, and when that API fails (a broken key, quota, Google turning it away) the same step
  // goes on as copy and paste instead of stopping.
  const aiManual = () => A.db.get("ai_manual", "0") === "1";
  const aiApi = () => !aiManual() && !!(A.db.get("gemini_key") || A.db.get("claude_key") || aiReady());
  const MANUAL_EXTRA = "\nUse web search to check anything announced recently. Answer with the plain lines only.\n";
  function manualProvider(note, onStop, why) {
    return { origin: "gemini", label: "Copy & paste", model: "your AI chat", manual: true, extra: MANUAL_EXTRA, prepare: async () => {},
      call: (prompt, o) => A.gappAsk(prompt, Object.assign({ note, warn: why ? `${why} Paste the answer from any AI chat instead.` : "" }, o || {})).catch(e => { if (A.isCancel(e) && onStop) onStop(); throw e; }) };
  }
  function apiProvider() {
    if (A.db.get("gemini_key")) return A.C.geminiProvider(A.db, A.Native.http, A.db.get("gemini_key"), A.db.get("gemini_model") || "auto", { search: A.db.get("gemini_search", "0") === "1" });
    if (aiReady() && A.C.compatProvider) return A.C.compatProvider(A.Native.http, { preset: A.db.get("ai_preset", "openai"), key: A.db.get("ai_key"), model: A.db.get("ai_model"), base: A.db.get("ai_base") });
    if (A.db.get("claude_key") && A.C.claudeCall) { const key = A.db.get("claude_key"), m = A.db.get("claude_model") || "auto", model = m === "auto" ? A.C.CLAUDE_DEFAULT : m; return { origin: "claude", label: "Claude", model, prepare: async () => {}, call: prompt => A.C.claudeCall(A.Native.http, key, model, prompt, A.db.get("claude_web", "1") === "1").then(r => r.text) }; }
    return null;
  }
  const apiWhy = (label, e) => `${label} didn't answer (${String((e && e.message) || e).slice(0, 140)}).`;
  // the API, and copy and paste from the first step it fails on
  function withManual(api, note, onStop) {
    let why = "";
    const man = () => manualProvider(note, onStop, why);
    return { origin: api.origin, label: api.label, extra: api.extra, get manual() { return !!why; }, get model() { return why ? "your AI chat" : api.model; },
      prepare: async () => { try { if (api.prepare) await api.prepare(); } catch (e) { why = apiWhy(api.label, e); A.logError("ai", why); } },
      call: async (prompt, o) => {
        if (!why) { try { return await api.call(prompt, o); } catch (e) { if (A.isCancel(e) || A.C.CONFIG.cancelled) throw e; why = apiWhy(api.label, e); A.logError("ai", why); } }
        return man().call(prompt, o);
      } };
  }
  // the AI you've set up, for one prompt at a time
  function aiProvider(note, onStop) {
    const api = aiApi() ? apiProvider() : null;
    return api ? withManual(api, note, onStop) : manualProvider(note, onStop);
  }
  // finds more entries of a franchise with the AI scan you've set up, seeded with these titles; → how many were added
  async function canonSeedScan(seeds, p, onStop) {
    const only = seeds.slice(0, 30).map(c => ({ title: c.title, year: c.year || null, medium: c.medium || "Movie", norm: A.C.norm(c.title), key: `one|${A.C.norm(c.title)}|${c.year || ""}` }));
    const byHand = why => A.C.canonScan(A.db, manualProvider("Finds the canon entries missing from this franchise.", onStop, why), p, 60, 5, only);
    if (!aiApi()) return byHand();
    try {
      if (A.db.get("gemini_key")) return await A.C.multiverseScan(A.db, A.Native.http, A.db.get("gemini_key"), A.db.get("gemini_model") || "auto", p, 40, 1, { search: A.db.get("gemini_search", "0") === "1", only });
      if (A.db.get("claude_key")) return await A.C.claudeScan(A.db, A.Native.http, A.db.get("claude_key"), A.db.get("claude_model") || "auto", p, { webSearch: A.db.get("claude_web", "1") === "1", only });
      return await A.C.compatScan(A.db, A.Native.http, { preset: A.db.get("ai_preset", "openai"), key: A.db.get("ai_key"), model: A.db.get("ai_model"), base: A.db.get("ai_base") }, p, only);
    } catch (e) {
      if (A.isCancel(e) || A.C.CONFIG.cancelled) throw e;
      const why = apiWhy(A.db.get("gemini_key") ? "Gemini" : A.db.get("claude_key") ? "Claude" : "Your AI", e); A.logError("ai", why);
      return byHand(why);
    }
  }

  // 0.7.8: a universe (or a TMDB collection) refreshed: the AI looks for entries that are missing, then checks every
  // entry it has (canon or not, a duplicate, real at all, its release date); what it flags is hidden, dates are fixed
  function universeRefresh(name) {
    const n = A.C.norm(name);
    const rowsOf = () => A.status().filter(c => A.C.norm(c.franchise) === n).concat(A.secOn("games") ? A.C.gameCanon(A.db, A.games.visible()).filter(c => A.C.norm(c.franchise) === n) : []);
    const seeds = rowsOf();
    if (!seeds.length) { A.toast(`Nothing in ${name} yet: add a title of it first`); return; }
    return A.runJob(`Refresh ${name}`, async p => {
      let added = 0;
      try { added = (await canonSeedScan(seeds, f => p(f * 0.5, `${name}: looking for missing entries`))) || 0; } catch (e) { if (A.isCancel(e)) return "Stopped"; A.logError("universe refresh", e.message); }
      A.invalidate();
      const rows = rowsOf().slice(0, 90);
      p(0.6, `${name}: checking ${A.fmt(rows.length)} entries`);
      let hidden = 0, dated = 0;
      try {
        const res = A.C.parseVerify(await aiProvider(`Checking ${name}`).call(A.C.verifyPrompt(rows), { title: `Check ${name}` }), rows);
        for (const r of res) {
          if (r.verdict === "not_canon" || r.verdict === "duplicate" || r.verdict === "not_real") { if (r.c.medium === "Video Game") { A.games.meta.canonCheck = A.games.meta.canonCheck || {}; A.games.meta.canonCheck[A.GC.checkKey(r.c)] = { canon: false, story: true, tiein: false, versionOf: "", at: Date.now() }; } else A.db.setNotCanon(r.c, true); hidden++; }
          else if (r.date && r.date !== r.c.date) dated += A.db.setCanonDates([{ franchise: r.c.franchise, title: r.c.title, year: r.c.year, date: r.date }]);
        }
      } catch (e) { if (A.isCancel(e)) return "Stopped"; A.logError("universe refresh", e.message); }
      A.games.save(); A.invalidate(); A.db.flush(); A.changed("games");
      return `${name}: ${A.fmt(added)} entries found, ${A.fmt(hidden)} hidden as not canon or duplicates, ${A.fmt(dated)} dates corrected`;
    });
  }
  // 0.7.8: one game, everything: your IMDb rating and finished state (and IMDb's rating), its series from the canon
  // scans, its versions, its details from your prompt (release, platform, remakes, HLTB), and its franchise's canon
  // 0.8.4: the AI proposes merges of multiverses and homes for standalone games; you approve them one by one
  function gameAiSort() {
    const prompts = A.GC.aiSortPrompts(A.games);
    let stopped = false;
    const prov = aiProvider("Proposes which of your game groups are one franchise, and where standalone games belong. Nothing changes until you approve.", () => { stopped = true; });
    return A.runJob("Sorting your games with AI", async p => {
      if (prov.prepare) await prov.prepare();
      const all = [];
      for (let i = 0; i < prompts.length && !stopped && !A.C.CONFIG.cancelled; i++) {
        p(`Batch ${i + 1} of ${prompts.length}`);
        let text = "";
        try { text = await prov.call(prompts[i], { title: "Sort my games", step: i + 1, steps: prompts.length, validate: v => (/=>|→|->|\bNONE\b/i.test(v) ? null : "Paste the AI's lines (MERGE: … => … or MOVE: … => …), or NONE.") }); }
        catch (e) { if (A.isCancel(e)) break; throw e; }
        for (const x of A.GC.parseAiSort(A.games, text)) if (!all.some(y => y.k === x.k && (x.k === "merge" ? y.from === x.from : y.id === x.id))) all.push(x);
      }
      A.aiSortProps = all.map(x => Object.assign(x, { on: true }));
      if (A.aiSortProps.length) setTimeout(() => A.sheet(aiSortHtml()), 50);
      return A.aiSortProps.length ? `${A.fmt(A.aiSortProps.length)} proposals to look at` : (stopped ? "Stopped" : "The AI proposed no changes");
    });
  }
  function aiSortHtml() {
    const on = A.aiSortProps.filter(x => x.on).length;
    return `<div class="kicker">Sort my games with AI</div><h2 style="margin:4px 0 6px">${A.fmt(A.aiSortProps.length)} proposals</h2>
      <p class="small muted">Untick what's wrong, then apply. It's one step in Changes to your games, with Undo; the games you move this way stay where you put them.</p>
      <div class="listcard">${A.aiSortProps.map((x, i) => `<label class="item" style="gap:10px"><input type="checkbox" data-aisort="${i}" ${x.on ? "checked" : ""}><span class="grow">${x.k === "merge" ? `Merge <b>${A.esc(x.from)}</b> (${x.n}) into <b>${A.esc(x.to)}</b>` : `Move <b>${A.esc(x.title)}</b> to <b>${A.esc(x.to)}</b>`}</span></label>`).join("")}</div>
      <button class="btn block" style="margin-top:12px" data-action="aisortapply">${A.icon("check")}Apply ${A.fmt(on)}</button>`;
  }
  // 0.8.5: the AI tells which possible remakes are remakes; you see its verdicts and apply them in one step
  function remakeAi() {
    const pairs = A.GC.remakeCandidates(A.games); if (!pairs.length) { A.toast("No possible remakes"); return; }
    let stopped = false;
    const prov = aiProvider("Tells remakes from games that only share a name. Nothing changes until you apply.", () => { stopped = true; });
    return A.runJob("Asking the AI about remakes", async p => {
      if (prov.prepare) await prov.prepare();
      const all = [];
      for (let i = 0; i < pairs.length && !stopped && !A.C.CONFIG.cancelled; i += 40) {
        const part = pairs.slice(i, i + 40); p(`${i + 1}–${i + part.length} of ${pairs.length}`);
        let text = "";
        try { text = await prov.call(A.GC.remakePrompt(part), { title: "Remakes", step: i / 40 + 1, steps: Math.ceil(pairs.length / 40), validate: v => (/^\s*\d+\s*[:.)-]\s*(REMAKE|REMASTER|RE-?RELEASE|DIFFERENT)/im.test(v) ? null : "Paste the AI's lines (1: REMAKE, 2: DIFFERENT…).") }); }
        catch (e) { if (A.isCancel(e)) break; throw e; }
        all.push(...A.GC.parseRemakeAnswer(part, text));
      }
      A.remakeVerdicts = all.map(x => Object.assign(x, { on: true }));
      if (A.remakeVerdicts.length) setTimeout(() => A.sheet(remakeHtml()), 50);
      return A.remakeVerdicts.length ? `${A.fmt(A.remakeVerdicts.length)} verdicts to look at` : (stopped ? "Stopped" : "No verdicts");
    });
  }
  function remakeHtml() {
    return `<div class="kicker">Remakes</div><h2 style="margin:4px 0 6px">${A.fmt(A.remakeVerdicts.length)} verdicts</h2>
      <p class="small muted">Untick what's wrong, then apply: remakes join their original, the rest stay apart and won't be asked again. One step in Changes to your games, with Undo.</p>
      <div class="listcard">${A.remakeVerdicts.map((x, i) => `<label class="item" style="gap:10px"><input type="checkbox" data-rmv="${i}" ${x.on ? "checked" : ""}><span class="grow"><b>${A.esc(x.b.title)}</b> (${A.GC.yearOf(x.b) || "?"}) ${x.kind === "different" ? "is a different game from" : `is a <b>${x.kind}</b> of`} <b>${A.esc(x.a.title)}</b> (${A.GC.yearOf(x.a) || "?"})</span></label>`).join("")}</div>
      <button class="btn block" style="margin-top:12px" data-action="rmvapply">${A.icon("check")}Apply ${A.fmt(A.remakeVerdicts.filter(x => x.on).length)}</button>`;
  }
  async function gameRefreshOne(id) {
    let g = A.games.get(id); if (!g) return;
    const title = g.title, year = +String(g.date || "").slice(0, 4) || null;
    A.toast(`Refreshing ${title}…`);
    try {
      const mine = A.db.items(null, ["rated", "watched", "watchlist", "list"]).filter(r => r.medium === "Video Game");
      await A.GC.imdbCheckMissing(A.games, [{ title, year, franchise: g.franchise, imdb: g.imdb || null }], mine, A.C.robust(A.Native.http, { timeout: 30000, tries: 2 }), q => A.C.imdbGql(A.Native.http, q), { gap: 0 });
      const k = (A.games.meta.canonImdb || {})[A.GC.checkKey({ title, year })];
      g = A.games.get(id) || A.games.find({ title }); if (g && k) { if (k.imdb && !g.imdb) g.imdb = k.imdb; if (k.r) g.imdbR = k.r; }
    } catch (e) { A.logError("game refresh", `${title} on IMDb: ${e.message}`); }
    A.games.followCanon(A.C.gameCanon(A.db, A.games.visible())); A.games.resolveFranchises(); A.games.bundleVersions();
    A.games.save(); A.changed("games"); A.render();
    g = A.games.get(id) || A.games.find({ title });
    if (!g) return;
    g.aiAt = 0;
    await A.gameInfoRun([g.id]);
    if (A.P_settings().feat("gemini")) await A.runJob("Canon check", async p => { const n = await canonSeedScan([{ title: g.title, year, medium: "Video Game" }], p); A.invalidate(); A.games.followCanon(A.C.gameCanon(A.db, A.games.visible())); A.games.save(); A.changed("games"); return `${g.title}: ${A.fmt(n || 0)} canon entries found for its series`; });
    if (A.ui.sec === "games") A.render();
  }
  function libCanonOne(it) {
    const medium = it.type === "show" ? "TV Series" : "Movie";
    const only = [{ title: it.title, year: it.year || null, medium, norm: A.C.norm(it.title), key: `one|${A.C.norm(it.title)}|${it.year || ""}` }];
    const done = n => {
      const mine = A.db.canon().find(c => A.C.norm(c.title) === only[0].norm);
      const fr = mine ? mine.franchise : "";
      const all = fr ? A.db.canon().filter(c => c.franchise === fr) : [];
      A.invalidate();
      return fr ? `${fr}: ${A.fmt(all.length)} entries known${n ? `, ${A.fmt(n)} new` : ", nothing new"}. See the Missing tab.` : `No franchise found for ${it.title}${n ? ` (${A.fmt(n)} entries added)` : ""}.`;
    };
    let stopped = false;
    return A.runJob("Canon check", p => canonSeedScan(only, p, () => { stopped = true; }).then(n => (stopped ? "Stopped. " : "") + done(n)).catch(e => { if (A.isCancel(e)) return "Stopped"; throw e; }));
  }
  // puts one title back exactly as it was (status, episodes, rating), and takes back what was queued for Trakt
  function libUndo(it) {
    const snap = JSON.stringify(it), id = it.id, out = A.lib.outbox.length, key = it.imdb || `${it.type}|${A.L.norm(it.title)}|${it.year || ""}`, wasAdopted = !!A.lib.adopted[key];
    return () => { A.lib.items[id] = A.L.blank(JSON.parse(snap)); if (!wasAdopted) delete A.lib.adopted[key]; A.lib.outbox.length = Math.min(A.lib.outbox.length, out); A.libSave(); if (A.$(".libsheet") && A.ui.libOpen === id) openLib(id); A.render(); A.toast("Undone"); };
  }
  function libAdd(r, status) {
    const res = A.lib.add(r, status);
    if (status === "watched") A.lib.setStatus(res.item, "watched");
    A.libSave();
    A.toast(res.existed ? `${r.title} is already in your library` : `Added ${r.title} to ${LST[res.item.status]}`);
    libDetails(res.item);
    return res.item;
  }
  function stars(rating) {
    return `<span class="stars">${[1, 2, 3, 4, 5].map(i => `<button data-action="librate" data-v="${i}" class="${rating >= i * 2 ? "on" : rating === i * 2 - 1 ? "half" : ""}" aria-label="${i} stars">★</button>`).join("")}</span>`;
  }
  // 0.6.2: cast and crew (each opens their work) and a choice of posters, at the bottom of a film or series
  function libExtrasHtml(it) {
    if (!A.db.get("tmdb_key")) return "";
    const cc = A.ui.libCast && A.ui.libCast.id === it.id ? A.ui.libCast : null, pp = A.ui.libPosters && A.ui.libPosters.id === it.id ? A.ui.libPosters : null;
    const cast = !cc ? `<button class="sheetbtn" data-action="libcast">${A.icon("list")}Cast & crew</button>`
      : cc.busy ? `<p class="small muted">Asking TMDB…</p>` : cc.err ? `<p class="small muted">${A.esc(cc.err)}</p>`
      : cc.inf ? `<h4>Cast & crew</h4><p class="small">${A.peopleLine(cc.inf) || "TMDB lists nobody."}</p>` : `<p class="small muted">TMDB doesn't know this title.</p>`;
    const post = !pp ? `<button class="sheetbtn" data-action="libposters">${A.icon("box")}Change poster</button>`
      : pp.busy ? `<p class="small muted">Loading posters…</p>` : pp.err ? `<p class="small muted">${A.esc(pp.err)}</p>`
      : `<h4>Pick a poster</h4><div class="postpick">${pp.list.map((u, i) => `<button data-action="libposter" data-i="${i}" aria-label="Poster ${i + 1}" aria-pressed="${u === it.poster}"><img src="${A.esc(u)}" alt="" loading="lazy"></button>`).join("") || `<p class="small muted">No posters on TMDB.</p>`}</div>`;
    return cast + post;
  }
  // 0.6.1: related anime (its films, sequels, side stories) at the bottom of an anime sheet, on request
  function relHtml(it) {
    const r = A.ui.rel && A.ui.rel.id === it.id ? A.ui.rel : null;
    if (!r) return `<button class="sheetbtn" data-action="librel">${A.icon("list")}Related: films, sequels, side stories</button>`;
    if (r.busy) return `<p class="small muted">Asking MyAnimeList…</p>`;
    if (r.err) return `<p class="small muted">${A.esc(r.err)}</p>`;
    if (!r.list.length) return `<p class="small muted">Nothing related on MyAnimeList.</p>`;
    return `<h4>Related</h4><div class="listcard">${r.list.map((x, i) => { const have = A.lib.all().find(y => String(y.mal) === String(x.mal));
      return `<div class="item" ${have ? `data-action="libopen" data-id="${A.esc(have.id)}"` : `data-action="open" data-url="https://myanimelist.net/anime/${A.esc(x.mal)}"`} role="button"><div class="grow" style="min-width:0"><b class="ell">${A.esc(x.title)}</b><div class="small muted">${A.esc(x.relation)}</div></div>${have ? `<span class="small muted">${A.esc(A.L.LABEL[have.status] || "In library")}</span>` : `<button class="btn quiet small" data-action="libreladd" data-i="${i}">${A.icon("plus")}Add</button>`}</div>`; }).join("")}</div>`;
  }
  // 0.6.9.9: a length as "1 h 57 min" / "45 min"
  const lenTxt = m => (!m ? "" : m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`);
  // 0.8.3: "12 episodes · 9 h 40 min left" for a series you're on
  const leftTxt = it => { const tl = A.lib.timeLeft(it); if (!tl || !tl.eps) return ""; return `${A.fmt(tl.eps)} episode${tl.eps === 1 ? "" : "s"}${tl.mins ? ` · ${lenTxt(tl.mins)}` : ""} left`; };
  // 0.6.9.9: each episode's guest cast, asked of TMDB a season at a time when you open that season (kept for the session)
  const seasonCast = new Map();
  function epCastHtml(it, s, e) {
    const c = seasonCast.get(`${it.tmdb}|${s}`);
    const g = c && c.eps && c.eps[e];
    return g && g.length ? `<div class="small muted ell castline">With ${g.map(x => `${A.esc(x[0])}${x[1] ? ` <span class="role">as ${A.esc(x[1])}</span>` : ""}`).join(", ")}</div>` : "";
  }
  async function loadSeasonCast(it, s) {
    const key = `${it.tmdb}|${s}`, tk = A.db.get("tmdb_key");
    if (!it.tmdb || !tk || seasonCast.has(key)) return;
    seasonCast.set(key, { busy: true });
    try {
      const d = await new A.C.TMDB(A.Native.http, tk).get(`/tv/${it.tmdb}/season/${s}`);
      const eps = {};
      for (const ep of (d && d.episodes) || []) eps[ep.episode_number] = (ep.guest_stars || []).slice(0, 4).map(g => [g.name || "", g.character || ""]).filter(g => g[0]);
      seasonCast.set(key, { eps });
    } catch (e) { seasonCast.set(key, { err: e.message }); return; }
    if (A.ui.libOpen === it.id && A.$(".libsheet")) openLib(it.id);
  }
  function openLib(id) {
    const it = A.lib.get(id);
    if (!it) return;
    A.ui.libOpen = id;
    const show = it.type === "show";
    const n = show ? A.lib.nextEp(it) : null;
    const meta = [A.L.span(it), it.runtime ? (show ? `${lenTxt(it.runtime)} per episode` : lenTxt(it.runtime)) : "", it.network, (it.genres || []).slice(0, 3).join(", ")].filter(Boolean).map(A.esc).join(" · ");
    // 0.6.9.9: who's in it, always shown when known (each name opens their work, like Cast & crew)
    const castLine = (it.cast && it.cast.length) || (it.dir && it.dir.length) ? `<div class="small muted castline">${it.dir && it.dir.length ? `${show ? "Created by" : "Directed by"} ${it.dir.map(A.esc).join(", ")}${it.cast && it.cast.length ? " · " : ""}` : ""}${it.cast && it.cast.length ? `With ${it.cast.map(c => `${A.esc(c[0])}${c[1] ? ` <span class="role">as ${A.esc(c[1])}</span>` : ""}`).join(", ")}` : ""}</div>` : "";
    const log = it.watches.map((d, i) => `<div class="logrow"><span class="grow">${show ? `Run ${i + 1}` : `Watch ${i + 1}`} · ${A.esc(A.shortDay(d))}</span><button class="btn quiet small" data-action="libunwatch" data-i="${i}" aria-label="Remove this entry">✕</button></div>`).join("");
    let eps = "";
    if (show) {
      if (!it.epl) eps = `<p class="small muted">${libLoading.has(it.id) ? "Loading episodes…" : "No episode list yet."} <button class="btn quiet small" data-action="librefresh">Load episodes</button></p>`;
      else {
        const by = {};
        for (const x of it.epl) if (x[0] > 0) (by[x[0]] = by[x[0]] || []).push(x);
        const t = A.TODAY();
        eps = Object.keys(by).map(Number).sort((a, b) => a - b).map(s => {
          const list = by[s].sort((a, b) => a[1] - b[1]);
          const aired = list.filter(x => !x[2] || x[2] <= t), w = list.filter(x => it.eps[A.L.epKey(s, x[1])]).length, er = it.er || {};
          const open = A.ui.libSeason === s || (A.ui.libSeason == null && n && n.s === s);
          if (open && it.tmdb) setTimeout(() => loadSeasonCast(it, s), 0);
          return `<details class="season"${open ? " open" : ""}><summary data-action="libseasonopen" data-s="${s}"><b class="grow">Season ${s}</b><span class="small muted">${w} of ${list.length}</span></summary>
            <div class="row" style="margin:4px 0 6px"><button class="btn quiet small" data-action="libseason" data-s="${s}" data-on="${w < aired.length ? 1 : 0}">${w < aired.length ? "Mark season watched" : "Unmark season"}</button></div>
            ${list.map(x => { const on = it.eps[A.L.epKey(s, x[1])], fut = x[2] && x[2] > t; return `<div class="ep${on ? " on" : ""}${fut ? " fut" : ""}">
              <button class="epck" data-action="libep" data-s="${s}" data-e="${x[1]}" ${fut ? "disabled" : ""} aria-pressed="${!!on}" aria-label="Episode ${x[1]} watched">${A.icon("check")}</button>
              <div class="grow"><div class="ell"><b>${x[1]}.</b> ${A.esc(!on && A.db.get("spoiler_hide", "1") === "1" && !(n && n.s === s && n.e === x[1]) ? `Episode ${x[1]}` : (x[3] || `Episode ${x[1]}`))}</div><div class="small muted">${x[2] ? A.esc(A.shortDay(x[2])) : "date not announced"}${x[4] || it.runtime ? ` · ${A.esc(lenTxt(x[4] || it.runtime))}` : ""}${on ? ` · watched ${A.esc(on ? A.shortDay(on) : "")}` : ""}</div>${epCastHtml(it, s, x[1])}</div>
              ${!on && !fut ? `<button class="btn quiet small" data-action="libupto" data-s="${s}" data-e="${x[1]}" title="Mark everything up to here">up to here</button>` : ""}
              ${fut ? "" : `<button class="eprate${er[A.L.epKey(s, x[1])] ? " has" : ""}" data-action="libeprate" data-s="${s}" data-e="${x[1]}" aria-label="Rate episode ${x[1]}">★${er[A.L.epKey(s, x[1])] ? " " + er[A.L.epKey(s, x[1])] : ""}</button>`}</div>
              ${A.ui.epRate === A.L.epKey(s, x[1]) ? `<div class="eppick">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => `<button data-action="libepset" data-s="${s}" data-e="${x[1]}" data-v="${v}" aria-pressed="${er[A.L.epKey(s, x[1])] === v}">${v}</button>`).join("")}</div>` : ""}`; }).join("")}</details>`;
        }).join("");
      }
    }
    const inner = `
      ${Kit.sheetHero({ title: it.title, img: it.poster, kind: it.type }, `<div class="small muted">${meta}</div>${castLine}`)}
      <div class="row"><span class="small muted grow">Your rating</span>${stars(it.rating)}</div>
      <div class="seg2" style="grid-template-columns:repeat(5,1fr);margin:10px 0">${A.L.STATUSES.map(s => `<button data-action="libst" data-v="${s}" aria-pressed="${it.status === s}">${LST[s]}</button>`).join("")}</div>
      ${n ? `<div class="nextbox"><div class="grow"><div class="kicker">${n.upcoming ? "Next episode airs" : "Next episode"}</div><b>S${n.s} E${n.e}${n.name && !/^episode \d+$/i.test(n.name) ? ` · ${A.esc(n.name)}` : ""}</b>
          <div class="small muted">${n.upcoming ? (n.date ? A.esc(A.shortDay(n.date)) : "date not announced") : `${n.left} aired episode${n.left === 1 ? "" : "s"} to watch${(() => { const tl = A.lib.timeLeft(it); return tl && tl.mins ? ` · ${lenTxt(tl.mins)} left` : ""; })()}`}</div></div>
          ${n.upcoming ? "" : `<button class="btn primary" data-action="libep" data-s="${n.s}" data-e="${n.e}">${A.icon("check")}Watched</button>`}</div>` : ""}
      <h4>${show ? "Full runs" : "Watch log"} <span class="muted small">${it.watches.length ? `· ${it.watches.length}×` : ""}</span></h4>
      ${log || `<p class="small muted">${show ? "Finishing every episode logs a run. Rewatching? Start a rewatch below." : "Not watched yet."}</p>`}
      <div class="row" style="margin:6px 0 10px"><input type="date" id="libDate" value="${A.TODAY()}" max="${A.TODAY()}" aria-label="Date">
        <button class="btn" data-action="libwatch">${A.icon("plus")}${show ? "Log a full run" : it.watches.length ? "Watched again" : "Watched"}</button></div>
      ${show && Object.keys(it.eps).length ? `<button class="sheetbtn" data-action="librewatch">${A.icon("sync")}Start a rewatch (keeps this run in the log)</button>` : ""}
      ${eps ? `<h4>Episodes</h4>${eps}` : ""}
      ${it.overview ? `<details class="report"><summary>About (may contain spoilers)</summary><p class="small">${A.esc(it.overview)}</p></details>` : ""}
      ${window.SagaShelf && !it.anime ? SagaShelf.libLine(it) : ""}
      ${window.SagaRadar ? SagaRadar.libLine(it) : ""}
      <label class="field" style="margin-top:8px"><span>Notes</span><textarea data-libnotes="1" rows="2" placeholder="Where you watched it, with whom…">${A.esc(it.notes || "")}</textarea></label>
      <div style="margin-top:8px">
        ${(() => { const x = A.streamsFor(it); return x ? `<p class="small" style="margin:4px 0 8px">${x.mine ? `On ${A.esc(A.shortName(x.o.name))}${x.o.res ? ` in ${A.esc(x.o.res)}` : ""}, one of your services` : x.o ? `Streaming on ${A.esc(A.shortName(x.o.name))}` : `Not in Italy: ${A.esc(x.vpn.flag)} ${A.esc(A.shortName(x.vpn.name))} with a VPN`}</p>` : ""; })()}
        ${it.anime && it.mal ? relHtml(it) : ""}
        ${libExtrasHtml(it)}
        ${A.P_website().sendButtons(it)}
        ${(() => { const f = A.friendsOn(it); return f.length ? `<p class="small" style="margin:8px 0">${f.map(x => `<b>${A.esc(x.name)}</b>: ${A.esc(LST[x.status] || x.status)}${x.rating ? ` · ★ ${x.rating}` : ""}`).join(" · ")}</p>` : ""; })()}
        ${A.sourceLine(it)}
        ${A.whyHtml(it)}
        <button class="sheetbtn" data-action="libwhere">${A.icon("eye")}Where to watch and details</button>
        ${it.imdb ? `<button class="sheetbtn" data-action="open" data-url="https://www.imdb.com/title/${A.esc(it.imdb)}/">${A.icon("open")}Open on IMDb</button>` : ""}${it.tmdb ? `<button class="sheetbtn" data-action="open" data-url="https://www.themoviedb.org/${it.type === "show" ? "tv" : "movie"}/${A.esc(it.tmdb)}">${A.icon("open")}Open on TMDB</button>` : ""}
        <button class="sheetbtn" data-action="mlistadd" data-k="lib:${A.esc(it.id)}">${A.icon("plus")}Add to a list</button>
        <button class="sheetbtn" data-action="libsync1">${A.icon("sync")}Refresh everything (details, rating, watched, episodes, canon)</button>
        <button class="sheetbtn" data-action="libcanon1">${A.icon("eye")}Check canon for this title (AI)</button>
        <div class="tagrow" style="margin:6px 0 10px">${(it.tags || []).map(t => `<button class="tagchip" data-action="libtagdel" data-v="${A.esc(t)}" aria-label="Remove tag ${A.esc(t)}">${A.esc(t)} ✕</button>`).join("")}
          <input type="text" id="libTag" list="libTags" placeholder="Add a tag or list…" autocomplete="off" style="flex:1;min-width:130px;height:34px"><datalist id="libTags">${A.allTags().map(([t]) => `<option value="${A.esc(t)}">`).join("")}</datalist>
          <button class="btn small" data-action="libtagadd">${A.icon("plus")}Tag</button></div>
        <button class="sheetbtn" data-action="libanime">${A.icon("edit")}${it.anime ? "Not anime: move to Library" : "This is anime: move to Anime"}</button>
        <button class="sheetbtn" data-action="libremove">${A.icon("notcanon")}Remove from library</button></div>`;
    // redraw in place while it's open, so ticking an episode doesn't replay the opening animation or jump to the top
    A.sheet(inner, "libsheet", it.id);
    if (!libLoading.has(it.id)) libDetails(it);
  }
  function libAct(a, el) {
    const it = A.ui.libOpen ? A.lib.get(A.ui.libOpen) : null;
    const date = () => ((A.$("#libDate") || {}).value || A.TODAY());
    const reopen = () => { A.libSave(it ? [it.id] : undefined); if (it) openLib(it.id); A.render(); };
    switch (a) {
      case "libsearch": A.commitFields(); libSearch(); return true;
      case "libclear": A.ui.libRes = null; A.ui.libQ = ""; A.render(); return true;
      case "libtype": A.ui.libType = el.dataset.v; if (A.ui.libRes && A.ui.libQ) libSearch(); else A.render(); return true;
      case "libfilter": A.ui.libF = el.dataset.v; A.ui.libLimit = 150; A.render(); return true;
      case "libtag": A.ui.libTag = A.ui.libTag === el.dataset.v ? "" : el.dataset.v; A.ui.libLimit = 150; A.render(); return true;
      case "libmore": A.ui.libLimit = (A.ui.libLimit || 150) + 150; A.render(); return true;
      case "libadd": { const r = (A.ui.libRes || [])[+el.dataset.i]; if (r) { libAdd(r, el.dataset.v); A.render(); } return true; }
      case "libpeek": { const r = (A.ui.libRes || [])[+el.dataset.i]; if (!r) return true; const have = A.lib.find(r); if (have) { openLib(have.id); return true; }
        A.$("#overlay").innerHTML = `<div class="scrim bottom" data-action="dismiss"><div class="sheet" role="dialog" aria-modal="true">
          <div class="sheethead">${libThumb(r, true)}<div class="grow"><h3>${A.esc(r.title)}</h3><div class="row small">${typeTag(r)}</div>
          <p class="small muted">${A.esc([r.year, r.network, r.orig && r.orig !== r.title ? r.orig : ""].filter(Boolean).join(" · "))}</p></div></div>
          ${r.overview ? `<p class="small">${A.esc(r.overview.length > 360 ? r.overview.slice(0, 360) + "…" : r.overview)}</p>` : ""}
          <p class="small muted">Add to your library as</p>
          ${(r.type === "show" ? ["watchlist", "watching", "watched"] : ["watchlist", "watched"]).map(s => `<button class="sheetbtn" data-action="libaddas" data-i="${el.dataset.i}" data-v="${s}">${A.icon("plus")}${LST[s]}</button>`).join("")}</div></div>`;
        return true; }
      case "libaddas": { const r = (A.ui.libRes || [])[+el.dataset.i]; if (r) { const x = libAdd(r, el.dataset.v); A.render(); openLib(x.id); } return true; }
      case "libopen": A.ui.libSeason = el.dataset.s ? +el.dataset.s : A.ui.libOpen === el.dataset.id ? A.ui.libSeason : null; openLib(el.dataset.id); return true;
      case "personlib": A.openPersonLib(el.dataset.v); return true;
      case "libnext": { const x = A.lib.get(el.dataset.id); if (x) { const u = libUndo(x); A.lib.toggleEp(x, +el.dataset.s, +el.dataset.e); A.libSave([x.id]); A.toast(`Watched ${x.title} S${el.dataset.s} E${el.dataset.e}`, u); A.render(); if (A.$("#allRes")) A.$("#allRes").innerHTML = A.searchResults(); } return true; }
      case "libadoptnow": { A.db.set("lib_adopt", "1"); const n = libAdopt(); A.toast(`${A.fmt(n)} titles added from your sync`); A.render(); A.lib.all().filter(x => x.type === "show").slice(0, 6).forEach(x => libDetails(x)); return true; }
    }
    if (!it) return false;
    switch (a) {
      case "libst": { const u = libUndo(it), was = it.status; A.lib.setStatus(it, el.dataset.v, date()); reopen(); if (was !== it.status) A.toast(`${it.title}: ${LST[it.status] || it.status}`, u); return true; }
      case "librate": { const v = +el.dataset.v * 2; A.lib.rate(it, it.rating === v ? v - 1 : it.rating === v - 1 ? 0 : v); reopen(); return true; }
      case "libwatch": { const n = A.lib.logWatch(it, date()); A.toast(it.type === "show" ? `Run ${n} logged` : n > 1 ? `Watched ${n} times` : "Logged"); reopen(); return true; }
      case "libunwatch": A.lib.removeWatch(it, +el.dataset.i); reopen(); return true;
      case "libep": { const on = A.lib.toggleEp(it, +el.dataset.s, +el.dataset.e, A.TODAY()); A.ui.libSeason = +el.dataset.s; if (on) A.toast(`S${el.dataset.s} E${el.dataset.e} watched`); reopen(); return true; }
      case "libeprate": { const k = A.L.epKey(+el.dataset.s, +el.dataset.e); A.ui.epRate = A.ui.epRate === k ? null : k; A.ui.libSeason = +el.dataset.s; openLib(it.id); return true; }
      case "libepset": { const k = A.L.epKey(+el.dataset.s, +el.dataset.e), v = +el.dataset.v; it.er = it.er || {}; if (it.er[k] === v) delete it.er[k]; else it.er[k] = v; it.erMine = it.erMine || {}; it.erMine[k] = 1; A.ui.epRate = null; A.ui.libSeason = +el.dataset.s; it.updated = Date.now(); A.libSave(); openLib(it.id); return true; }
      case "libupto": A.lib.markUpTo(it, +el.dataset.s, +el.dataset.e, A.TODAY()); A.ui.libSeason = +el.dataset.s; reopen(); return true;
      case "libseason": A.lib.markSeason(it, +el.dataset.s, el.dataset.on === "1", A.TODAY()); A.ui.libSeason = +el.dataset.s; reopen(); return true;
      case "libseasonopen": A.ui.libSeason = +el.dataset.s; return false;
      case "librewatch": { const n = A.lib.rewatch(it, date()); A.toast(`Rewatch started (${n} run${n === 1 ? "" : "s"} logged)`); reopen(); return true; }
      case "librel": { const id = it.id; A.ui.rel = { id, busy: true }; openLib(id);
        A.L.animeRelations(A.Native.http, it.mal).then(list => { A.ui.rel = { id, list }; }, e => { A.ui.rel = { id, err: e.message }; }).then(() => { if (A.ui.libOpen === id) openLib(id); });
        return true; }
      case "libreladd": { const x = A.ui.rel && A.ui.rel.list[+el.dataset.i]; if (!x) return true; const back = it.id;
        A.L.animeOne(A.Native.http, x.mal).then(r => { libAdd(r, "watchlist"); if (A.ui.libOpen === back) openLib(back); A.render(); }, e => A.toast(`MyAnimeList: ${e.message}`));
        return true; }
      case "libanime": it.anime = !it.anime; A.libSave(); A.toast(it.anime ? "Moved to Anime" : "Moved to Library"); openLib(it.id); A.render(); return true;
      case "libtagadd": { const v = ((A.$("#libTag") || {}).value || "").trim().slice(0, 30); if (!v) return true; it.tags = [...new Set([...(it.tags || []), v])]; it.updated = Date.now(); A.libSave(); openLib(it.id); return true; }
      case "libtagdel": it.tags = (it.tags || []).filter(t => t !== el.dataset.v); A.libSave(); openLib(it.id); return true;
      case "librefresh": libDetails(it, true); A.toast("Loading episodes…"); return true;
      case "libsync1": A.toast(`Refreshing ${it.title}…`); (async () => { await libSyncOne(it); if (A.P_settings().feat("gemini")) libCanonOne(it); })(); return true; // 0.7.8: and its canon
      case "libcanon1": A.closeOverlay(); libCanonOne(it); return true;
      case "libwhere": { const c = { title: it.title, year: it.year, medium: it.type === "show" ? "TV Series" : "Movie", imdb: it.imdb || null, franchise: "" }; A.closeOverlay(); A.openSheet(A.sid(c, "lib")); return true; }
      case "libremove": if (el.dataset.sure) { const u = libUndo(it); A.lib.remove(it.id); A.libSave(); A.closeOverlay(); A.ui.libOpen = null; A.toast(`Removed ${it.title}`, u); A.render(); } else { el.dataset.sure = "1"; el.lastChild.textContent = "Tap again to remove"; } return true;
    }
    return false;
  }
  // series with an episode waiting: your library first, then Trakt's progress for shows not in it
  function nextEpisodes() {
    const out = A.lib.upNext().map(x => ({ lib: true, it: x.item, s: x.s, e: x.e, name: x.name, left: x.left, last: x.last }));
    const have = new Set(out.map(x => x.it.imdb || A.L.norm(x.it.title)));
    for (const x of A.C.continueWatching(A.db)) if (!have.has(x.imdb || A.L.norm(x.show))) out.push(Object.assign({ trakt: true }, x));
    return out;
  }
  function nextEpRow(x) {
    if (x.trakt) return A.cwRow(x);
    return libRow(x.it, { noNext: true, sub: `S${x.s} E${x.e}${x.name && !/^episode \d+$/i.test(x.name) ? ` · ${A.esc(x.name)}` : ""}${x.left > 1 ? ` · ${x.left} to watch` : ""}${(() => { const tl = A.lib.timeLeft(x.it); return tl && tl.mins ? ` · ${lenTxt(tl.mins)} left` : ""; })()}`,
      trail: `<button class="seen" data-action="libnext" data-id="${A.esc(x.it.id)}" data-s="${x.s}" data-e="${x.e}" aria-label="Mark S${x.s} E${x.e} watched">${A.icon("check")}</button>` });
  }
  // the latest things you finished anywhere: films, episodes, games, books
  function recentAll(limit) {
    const out = A.lib.recent(60).map(x => ({ app: "watch", date: x.date, title: x.title, sub: x.type === "show" ? x.what : (x.what || "Film"), id: x.id, img: x.item.poster, type: x.type }));
    const inLib = new Set(out.map(x => `${A.L.norm(x.title)}|${x.date}`));
    for (const r of A.db.items(null, ["watched"])) {
      if (r.source === "app" || !r.date || r.medium === "Video Game") continue;
      const d = String(r.date).slice(0, 10);
      if (inLib.has(`${r.norm}|${d}`)) continue;
      inLib.add(`${r.norm}|${d}`);
      out.push({ app: "sync", date: d, title: r.title, sub: `${r.medium === "TV Series" ? "Series" : r.medium === "Episode" ? "Episode" : "Film"} · ${r.source === "imdb" ? "IMDb" : "Trakt"}`, r });
    }
    const g = A.gamesIdx(), bk = A.booksIdx();
    if (g && g.recent) for (const x of g.recent) { const gg = A.games.get(x.id); out.push({ app: "games", date: x.date, title: x.t, sub: x.n > 1 ? `Game · ${x.n}×` : "Game", id: x.id, img: gg && (gg.cover || (gg.steam ? A.GC.COVER(gg.steam) : "")) }); }
    if (bk && bk.recent) for (const x of bk.recent) { const bb = A.books.get(x.id); out.push({ app: "books", date: x.date, title: x.t, sub: `Book${x.a ? ` · ${x.a}` : ""}${x.n > 1 ? ` · read ${x.n}×` : ""}`, id: x.id, img: bb && (bb.cover || "").replace(/^http:/, "https:") }); }
    if (A.secOn("timeline")) for (const x of Kit.mods.timeline.recent(20)) out.push({ app: "dw", date: x.date, title: x.t, sub: "Doctor Who", id: x.k });
    return out.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
  }
  function recentRow(x) {
    const ic = x.app === "games" ? "pad" : x.app === "books" ? "book" : x.app === "watch" ? "eye" : "check";
    const act = x.app === "watch" ? `data-action="libopen" data-id="${A.esc(x.id)}"` : x.app === "games" || x.app === "books" ? `data-action="xopen" data-app="${x.app}" data-id="${A.esc(x.id)}" data-tabid=""` : `data-action="sheet" data-sid="${A.sid({ title: x.r.title, year: x.r.year, medium: x.r.medium, imdb: x.r.imdb, franchise: "" }, "lib")}"`;
    return `<div class="item" ${act}><span class="xic ${x.app === "games" ? "games" : x.app === "books" ? "books" : "canon"}">${A.icon(ic)}</span>
      <div class="grow"><div class="row"><b class="grow ell">${A.esc(x.title)}</b><span class="small muted">${A.esc(A.shortDay(x.date))}</span></div><div class="small muted ell">${A.esc(x.sub)}</div></div></div>`;
  }

    return { lookupHtml, libTotals, libAdopt, libAdoptSoft, libThumb, LST, watchStats, watchStrip, renderAnime, renderLibrary, libSearch, libTried, libDetails, libSyncOne, aiReady, aiManual, aiApi, withManual, aiProvider, universeRefresh, gameAiSort, aiSortHtml, remakeAi, gameRefreshOne, libCanonOne, libUndo, libAdd, lenTxt, leftTxt, openLib, libAct, nextEpisodes, recentAll };
  };
})(typeof window !== "undefined" ? window : this);
