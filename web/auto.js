/* Saga 0.7.2: the small jobs you used to start by hand, done by Saga itself after each sync (and when the app opens),
   each one switchable and each one written down (Sync › Done by itself):
   - a sync part that failed because IMDb or the connection turned it away is tried again 45 minutes later (3 times a day)
   - canon games you've rated or listed on IMDb come out of Games › Missing (your synced IMDb rows; 10 IMDb look-ups a run)
   - new games get their details from your prompt (Gemini API only, 5 a run; the Gemini app needs you, so never by itself)
   - films and series get their length and cast from TMDB (12 a run)
   - exact duplicates (the same IMDb, TMDB or Steam id) are merged, with a copy kept first so it can be undone
   Nothing here sends anything anywhere new: it uses the accounts and keys you already set up. */
(function (root) {
  "use strict";
  const JOBS = [
    ["retry", "Try failed sync parts again", "When IMDb or the connection turned a part away, it's tried again 45 minutes later (up to 3 times a day)."],
    ["gamecanon", "Canon games from your IMDb", "Missing canon games you rated on IMDb become Finished with your rating; listed ones go to the wishlist."],
    ["gameinfo", "Game details from your prompt", "New games get release dates, platforms, remakes and HLTB from your prompt (Gemini API key only, 5 per run)."],
    ["cast", "Length and cast for titles", "Films and series get their length and cast from TMDB in the background (12 per run)."],
    ["bundle", "Bundle game versions, follow your multiverses", "Remakes, remasters and re-releases join their original (a copy is kept first); games whose series was only guessed join your list's multiverse."],
    ["dupes", "Merge exact duplicates", "Two entries with the same IMDb, TMDB or Steam id become one (a copy is kept first; History › Undo)."],
    ["streamwatch", "Streaming changes on your watchlist", "Once a day up to 15 watchlist films and series are checked again (each about once a week): new on one of your services, gone from it, or leaving soon when JustWatch gives the date."],
    ["radar", "Release radar", "Reads your release radar sheet once a day (Settings › Accounts and sync › Release radar), for the dates on title pages and the Home card."],
    ["shelfwait", "Scans waiting for a lookup", "Barcodes the barcode service couldn't look up when you scanned them (its 100 a day used up, or no answer) are looked up again once a day; a notification says what was found."],
    ["shelf4k", "4K for films on your shelf", "Once a week up to 10 films you own only on Blu-ray or DVD are looked up on blu-ray.com's 4K section; a notification when one is out in 4K."],
    ["backupcheck", "Check the weekly copy", "Once a week the newest automatic copy of your data is opened and compared with what you have, so a broken copy is found before you need it."],
  ];
  function make(S) {
    const db = () => S.db;
    const on = k => db().get("auto_" + k, "1") === "1";
    const log = (k, what) => {
      let a = []; try { a = JSON.parse(db().get("auto_log", "[]")); } catch (e) { a = []; }
      a.unshift({ at: Date.now(), k, what }); db().set("auto_log", JSON.stringify(a.slice(0, 60)));
    };
    const today = () => new Date().toISOString().slice(0, 10);
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    let running = false, retryT = null;

    // ---- 1. failed parts again, later
    function retryLater() {
      if (!on("retry")) return;
      let st = {}; try { st = JSON.parse(db().get("sync_state", "{}")); } catch (e) { return; }
      const failed = (() => { try { return JSON.parse(db().get("last_failed", "[]")); } catch (e) { return []; } })();
      const passing = failed.filter(l => st[l] && !st[l].ok && (/blocked|network/.test(st[l].kind || "") || /couldn't reach|timed? ?out|took longer|limiting|turning away|connection/i.test(st[l].msg || "")));
      if (!passing.length) return;
      const day = db().get("auto_retry_day", ""), n = day === today() ? +db().get("auto_retry_n", "0") : 0;
      if (n >= 3) return;
      clearTimeout(retryT);
      retryT = setTimeout(() => {
        if (S.ui.job) { retryLater(); return; }
        db().set("auto_retry_day", today()); db().set("auto_retry_n", String(n + 1));
        log("retry", `Tried again: ${passing.join(", ")}`);
        S.doSync(true);
      }, S.retryDelay != null ? S.retryDelay : 45 * 60000);
    }

    // ---- 2. canon games from your IMDb
    async function gameCanon() {
      if (!on("gamecanon") || !S.feat("games") || !S.C.gameCanon) return;
      const rows = S.GC.missingRows(S.C, db(), S.games).rows.filter(c => !c.have && !c.unreleased);
      if (!rows.length) return;
      const mine = db().items(null, ["rated", "watched", "watchlist", "list"]).filter(r => r.medium === "Video Game");
      // your own rows for every missing game; IMDb's search for at most 10 not looked up before
      const known = (S.games.meta && S.games.meta.canonImdb) || {};
      const fresh = rows.filter(c => !known[`${S.GC.norm(c.title)}|${c.year || ""}`]).slice(0, 10);
      const r = await S.GC.imdbCheckMissing(S.games, rows.filter(c => fresh.includes(c) || mine.some(m => S.GC.norm(m.title) === S.GC.norm(c.title))), mine,
        S.http, S.gql, { gap: 1500 });
      if (r.finished || r.wishlist) { S.games.save(); S.changed("games"); log("gamecanon", `From your IMDb: ${r.finished} canon game${r.finished === 1 ? "" : "s"} Finished${r.wishlist ? `, ${r.wishlist} on the wishlist` : ""}${r.rated.length ? ` (${r.rated.slice(0, 4).join(", ")}${r.rated.length > 4 ? "…" : ""})` : ""}`); }
    }

    // ---- 3. game details from your prompt (API only)
    async function gameInfo() {
      if (!on("gameinfo") || !S.feat("games") || !db().get("gemini_key") || db().get("ai_manual", "0") === "1") return;
      const todo = S.games.visible().filter(g => !g.aiAt && (!g.date || !g.platform || g.hours == null)).slice(0, 5);
      if (!todo.length) return;
      const prov = S.C.geminiProvider(db(), S.Native.http, db().get("gemini_key"), db().get("gemini_model") || "auto", { search: db().get("gemini_search", "0") === "1" });
      if (prov.prepare) await prov.prepare();
      const done = [];
      for (const g of todo) {
        try {
          const text = await prov.call(S.GC.infoPromptOne(g.title), { title: "Game details" });
          g.aiText = String(text || "").slice(0, 1500);
          const r = S.GC.applyInfo(S.games, [g], [S.GC.parseInfoText(text, g.title)]);
          if (r.filled) done.push(g.title);
        } catch (e) { g.aiAt = Date.now(); S.logError("auto game details", `${g.title}: ${e.message}`); if (/quota|429|key/i.test(e.message)) break; }
        await sleep(1500);
      }
      S.games.save(); S.changed("games");
      if (done.length) log("gameinfo", `Details from your prompt: ${done.join(", ")}`);
    }

    // ---- 4. length and cast
    async function cast() {
      if (!on("cast") || !db().get("tmdb_key")) return;
      const todo = S.lib.all().filter(it => !it.castAt && !it.mal && (it.tmdb || it.imdb) && !(S.libTried && S.libTried.has(it.id)))
        .sort((a, b) => (b.updated || b.added || 0) - (a.updated || a.added || 0)).slice(0, 12);
      let n = 0;
      for (const it of todo) { if (S.libTried) S.libTried.add(it.id); try { if (await S.L.details(S.Native.http, it, S.libOpt())) n++; } catch (e) { if (/429|401|key/i.test(e.message)) break; } await sleep(700); }
      if (n) { S.libSave(); log("cast", `Length and cast for ${n} title${n === 1 ? "" : "s"}`); }
    }

    // ---- 5. exact duplicates
    function dupes() {
      if (!on("dupes")) return;
      const libPairs = S.L.findDuplicates(S.lib, {}).filter(p => p.why === "same IMDb id" || p.why === "same TMDB id");
      // 0.8.4: one Steam app is not proof: two games named alike got the same app by mistake (Doom 1993 and 2016); only
      // the same game by name and no two IMDb pages
      const gPairs = S.feat("games") ? S.GC.findDuplicates(S.games, {}).filter(p => p.why === "same Steam game" && !(p.a.imdb && p.b.imdb && p.a.imdb !== p.b.imdb) && S.GC.storyKey(p.a.title) === S.GC.storyKey(p.b.title)) : [];
      if (!libPairs.length && !gPairs.length) return;
      try { S.snapshot("before Saga merged exact duplicates by itself"); } catch (e) { return; } // no copy, no merge
      const names = [];
      for (const p of libPairs) { if (!S.lib.get(p.a.id) || !S.lib.get(p.b.id)) continue; S.L.mergeItems(S.lib, p.a, p.b); names.push(p.a.title); }
      if (gPairs.length) S.games.batch(`Exact duplicates merged: ${gPairs.length}`, () => { for (const p of gPairs) { if (!S.games.get(p.a.id) || !S.games.get(p.b.id)) continue; S.GC.mergeGames(S.games, p.a, p.b); names.push(p.a.title); } });
      if (names.length) { S.libSave(); S.games.save(); S.changed("games"); log("dupes", `Merged duplicates: ${names.slice(0, 6).join(", ")}${names.length > 6 ? ` and ${names.length - 6} more` : ""}`); }
    }

    // ---- 0.7.6: versions together; series from your list
    // 0.8.7: what the job looks at (names, series, dates, versions, canon rows): when none of it changed since the last
    // run, there is nothing to regroup and the job is skipped (it held the screen for most of a second after each sync)
    let bundleSig = "";
    const sigOf = () => {
      let h = 0; const add = s => { s = String(s || ""); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; h = (h * 31 + 7) | 0; };
      for (const g of S.games.games) { add(g.id); add(g.title); add(g.franchise); add(g.multiverse); add(g.date); add(g.hidden ? 1 : 0); add((g.versions || []).length); add(g.remake && g.remake.title); add((g.unbundled || []).length); }
      add(S.games.games.length); add(Object.keys((S.games.meta && S.games.meta.notSame) || {}).length); add(db().canonMap ? db().canonMap.size : 0);
      return String(h);
    };
    async function bundle() {
      if (!on("bundle") || !S.feat("games")) return;
      const sig = sigOf(); if (sig === bundleSig) return;
      // the canon scans first (they know the wider series), then your list's names for what's left; a pause between
      // the steps so the screen can redraw
      const fc = S.C.gameCanon ? S.games.followCanon(S.C.gameCanon(db(), S.games.visible())) : [];
      await sleep(0);
      const fr = fc.concat(S.games.resolveFranchises());
      if (fr.length) log("bundle", `Joined your multiverses: ${fr.slice(0, 5).join("; ")}${fr.length > 5 ? ` and ${fr.length - 5} more` : ""}`);
      await sleep(0);
      // only when something would be bundled: a copy first
      let b = [];
      if (S.games.bundleVersions(true).length) {
        await sleep(0);
        try { S.snapshot("before Saga bundled game versions by itself"); } catch (e) { if (fr.length) S.changed("games"); return; }
        await sleep(0);
        b = S.games.bundleVersions();
        if (b.length) log("bundle", `Bundled with their original: ${b.slice(0, 5).join("; ")}${b.length > 5 ? ` and ${b.length - 5} more` : ""}`);
      }
      if (fr.length || b.length) S.changed("games");
      bundleSig = sigOf();
    }
    // ---- 6. the weekly copy opens and has everything in it
    // 0.8.8: the weekly copy is opened in a background worker (opening it on the screen's thread held the screen for
    // half a second); where a worker can't be made, here as before
    function countsOf(text) {
      const here = () => { try { const d = JSON.parse(text || "null"); return d ? { titles: Object.keys((d.library && d.library.items) || {}).length, games: ((d.games && d.games.games) || []).length } : null; } catch (e) { return null; } };
      if (!text) return Promise.resolve(null);
      try {
        if (typeof Worker === "undefined" || typeof Blob === "undefined") return Promise.resolve(here());
        const src = "onmessage=function(e){var r=null;try{var d=JSON.parse(e.data||'null');if(d)r={titles:Object.keys((d.library&&d.library.items)||{}).length,games:((d.games&&d.games.games)||[]).length};}catch(x){r=null;}postMessage(r);};";
        const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" })), w = new Worker(url);
        return new Promise(res => {
          let done = false; const end = r => { if (done) return; done = true; try { w.terminate(); URL.revokeObjectURL(url); } catch (e) { /* gone */ } res(r); };
          w.onmessage = e => end(e.data); w.onerror = () => { end(here()); };
          setTimeout(() => end(here()), 60000);
          w.postMessage(text);
        });
      } catch (e) { return Promise.resolve(here()); }
    }
    async function backupCheck() {
      if (!on("backupcheck") || !S.SH) return;
      if (Date.now() - (+db().get("auto_bcheck_at", "0") || 0) < 6 * 864e5) return;
      let list = []; try { list = JSON.parse(db().get("auto_backups", "[]")); } catch (e) { return; }
      const newest = list.sort((a, b) => b.at - a.at)[0]; if (!newest) return;
      db().set("auto_bcheck_at", String(Date.now()));
      let text = null; try { text = S.SH.read(`auto_backup_${newest.slot}.json`); } catch (e) { text = null; }
      const got = await countsOf(text); text = null;
      const have = { titles: S.lib.all().length, games: S.games.games.length };
      // the copy is up to a week old: a few new titles since then are fine, a big gap isn't
      const short = !got || got.titles < have.titles * 0.8 - 5 || got.games < have.games * 0.8 - 5;
      if (short) { S.logError("backup check", `the weekly copy from ${new Date(newest.at).toISOString().slice(0, 10)} ${got ? `has ${got.titles} titles and ${got.games} games of your ${have.titles} and ${have.games}` : "doesn't open"}`); log("backupcheck", `The weekly copy from ${new Date(newest.at).toLocaleDateString()} ${got ? "is missing part of your data" : "doesn't open"}: a new one is made now`); try { db().set("auto_backup_at", "0"); await S.autoBackup(); } catch (e) { /* next time */ } }
      else log("backupcheck", `Weekly copy checked: it opens, with ${got.titles} titles and ${got.games} games`);
    }
    // 0.9.0: your watchlist against your streaming services. Each title is looked at again about once a week (15 a
    // day at most); what changed is kept for 60 days (sw_events) for the Home card, and told in one notification.
    const svcKey = n => String(n || "").toLowerCase().replace(/\s+(standard\s+)?with ads$/i, "").replace(/amazon prime video|prime video/, "prime video").replace(/disney plus/, "disney+").replace(/[^a-z0-9+]/g, "");
    const jget = (k, d) => { try { return JSON.parse(db().get(k, "")) || d; } catch (e) { return d; } };
    // 0.9.1: a service that keeps failing is left alone for a while (sources.js)
    const paused = name => typeof window !== "undefined" && !!window.SagaSources && window.SagaSources.down(name);
    async function streamWatch(now = Date.now()) {
      if (!on("streamwatch") || !S.C.titleInfo || !db().get("tmdb_key") || !S.myServices) return;
      if (paused("JustWatch")) { log("streamwatch", "Skipped: JustWatch failed 3 times in a row, tried again in a few hours (Speed on this phone)"); return; }
      const mine = S.myServices().map(svcKey).filter(Boolean); if (!mine.length) return;
      const day = new Date(now).toISOString().slice(0, 10); if (db().get("sw_day") === day) return; db().set("sw_day", day);
      const seen = jget("sw_seen", {}), keyOf = it => it.imdb || `${it.type}:${it.tmdb || ""}:${(it.title || "").toLowerCase()}:${it.year || ""}`;
      const due = S.lib.all().filter(it => it.status === "watchlist" && (it.type === "movie" || it.type === "show") && (!seen[keyOf(it)] || now - seen[keyOf(it)].at > 6 * 864e5))
        .sort((a, b) => ((seen[keyOf(a)] || {}).at || 0) - ((seen[keyOf(b)] || {}).at || 0)).slice(0, 15);
      const events = jget("sw_events", []).filter(e => now - e.at < 60 * 864e5), fresh = [];
      const soon = new Date(now + 14 * 864e5).toISOString().slice(0, 10);
      for (const it of due) {
        if (S.ui.job) break;
        let inf = null; try { inf = await S.C.titleInfo(db(), S.http, S.libCanon(it), { force: true, now }); } catch (e) { continue; }
        if (!inf || !Array.isArray(inf.offers)) { seen[keyOf(it)] = { at: now, svc: (seen[keyOf(it)] || {}).svc || [] }; continue; }
        const st = inf.offers.filter(o => ["flatrate", "free", "ads"].includes(o.type) && mine.includes(svcKey(o.name)));
        const svc = [...new Set(st.map(o => svcKey(o.name)))], name = k => (st.find(o => svcKey(o.name) === k) || {}).name || k;
        const prev = seen[keyOf(it)], ev = (kind, s, extra) => { const e = Object.assign({ at: now, kind, id: it.id, title: it.title, type: it.type, svc: s }, extra || {}); fresh.push(e); events.unshift(e); };
        if (prev && prev.svc) {
          for (const k of svc) if (!prev.svc.includes(k)) ev("arrived", name(k));
          for (const k of prev.svc) if (!svc.includes(k)) ev("gone", (prev.names || {})[k] || k);
        }
        // leaving: an end date within two weeks, told once per service and date
        for (const o of st) if (o.until && o.until >= day && o.until <= soon) { const tag = `${svcKey(o.name)}|${o.until}`; if (!((prev || {}).told || []).includes(tag)) { ev("leaving", o.name, { until: o.until }); (seen[keyOf(it)] = seen[keyOf(it)] || {}).told = ((prev || {}).told || []).concat([tag]).slice(-6); } }
        seen[keyOf(it)] = { at: now, svc, names: Object.fromEntries(svc.map(k => [k, name(k)])), told: (seen[keyOf(it)] || {}).told || (prev || {}).told || [] };
        await sleep(400);
      }
      db().set("sw_seen", JSON.stringify(seen)); db().set("sw_events", JSON.stringify(events.slice(0, 80)));
      if (fresh.length) {
        const line = e => e.kind === "arrived" ? `${e.title} is now on ${e.svc}` : e.kind === "gone" ? `${e.title} left ${e.svc}` : `${e.title} leaves ${e.svc} on ${e.until}`;
        log("streamwatch", `Your watchlist on your services: ${fresh.slice(0, 4).map(line).join("; ")}${fresh.length > 4 ? ` and ${fresh.length - 4} more` : ""}`);
        if (S.notify) { const lv = fresh.filter(e => e.kind === "leaving"); S.notify(S.C.hashId("sw|" + day + fresh.length), lv.length ? `${lv.length} on your watchlist leaving soon` : `${fresh.length} streaming change${fresh.length === 1 ? "" : "s"} on your watchlist`, fresh.slice(0, 5).map(line).join(" · "), "home"); }
      }
      return fresh;
    }
    // 0.9.3: the release radar sheet, once a day
    async function radar(now = Date.now()) {
      if (!on("radar") || typeof window === "undefined" || !window.SagaRadar || !window.SagaRadar.hasLink()) return;
      if (now - (+db().get("radar_at", "0") || 0) < 20 * 3600e3) return;
      if (paused("Release radar sheet")) { log("radar", "Skipped: the release radar sheet failed 3 times in a row, tried again in a few hours (Speed on this phone)"); return; }
      const r = await window.SagaRadar.daily(now);
      if (r && r.ok && r.changes.length) log("radar", `Release radar: ${r.changes.length} new or moved dates`);
      else if (r && !r.ok) log("radar", `Release radar: couldn't read the sheet (${r.error})`);
    }
    // 0.9.2: the shelf's waiting list, once a day
    async function shelfWait(now = Date.now()) {
      if (!on("shelfwait") || typeof window === "undefined" || !window.SagaShelf || !window.SagaShelf.waitList().some(w => !w.unknown)) return;
      if (now - (+db().get("shelf_wait_at", "0") || 0) < 20 * 3600e3) return;
      if (paused("UPCitemdb")) { log("shelfwait", "Skipped: the barcode service failed 3 times in a row, tried again in a few hours (Speed on this phone)"); return; }
      db().set("shelf_wait_at", String(now));
      const r = await window.SagaShelf.retryWaiting(now);
      if (r.done.length || r.unknown.length) log("shelfwait", `Waiting scans: ${r.done.length} found${r.done.length ? ` (${r.done.map(d => d.title).filter(Boolean).slice(0, 4).join(", ")})` : ""}${r.unknown.length ? `, ${r.unknown.length} unknown to the barcode service` : ""}`);
    }
    async function shelf4k() {
      if (!on("shelf4k") || typeof window === "undefined" || !window.SagaShelf) return;
      if (paused("blu-ray.com")) { log("shelf4k", "Skipped: blu-ray.com failed 3 times in a row, tried again in a few hours (Speed on this phone)"); return; }
      const f = await window.SagaShelf.check4k(); if (f && f.length) log("shelf4k", `Out in 4K: ${f.map(x => `${x.title} (you have ${x.fmt})`).join("; ")}`);
    }
    // after a sync (and once when the app opens): each job in turn, quietly; one failing doesn't stop the others
    async function run(why) {
      if (running) return; running = true;
      try {
        retryLater();
        for (const [name, fn] of [["backupcheck", backupCheck], ["bundle", bundle], ["dupes", dupes], ["gamecanon", gameCanon], ["cast", cast], ["gameinfo", gameInfo], ["streamwatch", streamWatch], ["shelfwait", shelfWait], ["radar", radar], ["shelf4k", shelf4k]]) {
          if (S.ui.job) break;
          try { if (typeof window !== "undefined" && window.__sagaCtx) window.__sagaCtx("by itself: " + name); } catch (e) { /* none */ }
          try { await fn(); } catch (e) { S.logError("auto " + name, e.message); }
          await sleep(300);
        }
        db().set("auto_at", String(Date.now())); db().set("auto_why", why || "");
      } finally { running = false; }
    }
    function html() {
      let a = []; try { a = JSON.parse(db().get("auto_log", "[]")); } catch (e) { a = []; }
      const esc = S.esc, when = t => new Date(t).toLocaleString(S.lang() === "it" ? "it-IT" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
      return `<section>${S.Kit.head("Done by itself")}${typeof window !== "undefined" && window.__sagaWeb ? `<p class="small muted" style="margin:0 0 8px">Your phone does these (so they don't run twice); the switches here change what it does, and the list shows what it did.</p>` : ""}<div class="card" style="padding:10px">${JOBS.map(([k, t, d]) => `<label class="switch"><input type="checkbox" data-action="autoset" data-k="${k}" ${on(k) ? "checked" : ""}><span><b>${esc(t)}</b><small class="muted" style="display:block">${esc(d)}</small></span></label>`).join("")}</div>
        <div class="listcard" style="margin-top:8px">${a.length ? a.slice(0, 20).map(x => `<div class="item"><div class="grow" style="min-width:0"><div class="small">${esc(x.what)}</div><div class="small muted">${esc(when(x.at))}</div></div></div>`).join("") : `<p class="small muted" style="padding:8px 0">Nothing yet: it runs after each sync.</p>`}</div></section>`;
    }
    return { run, html, retryLater, JOBS, log, on, _jobs: { dupes, gameCanon, cast, gameInfo, backupCheck, streamWatch, shelfWait, radar }, _countsOf: countsOf };
  }
  root.SagaAuto = { make, JOBS };
  if (typeof module !== "undefined" && module.exports) module.exports = root.SagaAuto;
})(typeof window !== "undefined" ? window : this);
