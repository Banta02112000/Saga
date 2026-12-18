// 0.9.1: the sync report (every source, what happened and why), moved out of app.js
// A part of app.js, in its own file: it gets what it uses from the rest of the app through A, and gives back what
// the app uses (made by scripts/split_app.js; the names it uses are listed in app.js where it's put together).
(function (root) {
  "use strict";
  (root.SagaParts = root.SagaParts || {}).syncreport = function (A) {
  // ---- Sync: every source, what happened, and why
  function renderSync() {
    let state = {}; try { state = JSON.parse(A.db.get("sync_state", "{}")); } catch (e) { state = {}; }
    let stages = {}; try { stages = JSON.parse(A.db.get("stage_state", "{}")); } catch (e) { stages = {}; }
    const last = parseFloat(A.db.get("last_sync", "0")) || 0, fails = A.failedLabels();
    const srcRow = (label, s, running) => `<div class="srcrow"><span class="st ${running ? "run" : !s ? "" : s.ok ? "ok" : /PART|first page/.test(s.msg || "") || s.part ? "part" : "fail"}"></span>
      <div class="grow"><b>${A.esc(label)}</b><div class="small muted">${running ? "running…" : s ? `${A.esc(s.msg || "")}${s.at ? ` · ${A.esc(new Date(s.at).toLocaleString(A.lang() === "it" ? "it-IT" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}` : ""}${s.ms ? ` · ${(s.ms / 1000).toFixed(1)} s` : ""}` : "not run yet"}</div></div></div>`;
    const sources = [];
    if (A.db.get("username")) sources.push("Trakt account");
    if (A.db.get("imdb_user")) sources.push("IMDb ratings");
    for (const k of Object.keys(state)) if (!sources.includes(k)) sources.push(k);
    const STG = [["library", "Library from IMDb and Trakt"], ["push", "Send your changes to Trakt"], ["services", "AniList, MyAnimeList, Letterboxd, Goodreads"], ["games", "Games: IMDb, Steam covers, prices and dates"], ["itad", "IsThereAnyDeal: best prices, lows, subscriptions, waitlist"], ["episodes", "Episode lists of your series"], ["details", "Posters, release dates and streaming"]];
    return `<section class="card"><div class="row"><div class="grow"><div class="kicker">${A.ui.job ? A.esc(A.ui.job) + "…" : "Last sync"}</div>
        <b style="font:800 22px/1.2 var(--display)">${A.ui.job ? A.esc(A.ui.status || "Working") : last ? A.esc(new Date(last * 1000).toLocaleString(A.lang() === "it" ? "it-IT" : "en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })) : "Never"}</b></div>
        ${A.ui.job ? `<button class="btn" data-action="stopjob">Stop</button>` : `<button class="btn primary" data-action="sync">${A.icon("sync")}Sync now</button>`}</div>
        ${!A.ui.job && fails.length ? `<button class="btn block" style="margin-top:12px" data-action="retryfailed">Retry the ${fails.length} that failed</button>` : ""}</section>
      ${!A.ui.job && A.ui.stalls ? `<section class="card"><div class="kicker">The screen paused during this job</div><p class="small" style="margin:6px 0 10px">${A.esc(A.ui.stalls)}</p><button class="btn small" data-action="copystalls">Copy this line</button></section>` : ""}
      <section class="card"><div class="row"><span class="st ${A.liveOn() ? "ok" : ""}" style="width:12px;height:12px;border-radius:50%;background:${A.liveOn() ? "var(--ok)" : "var(--faint)"};flex:none"></span><div class="grow"><b>Live sync with Trakt</b>
        <div class="small muted">${!A.db.get("username") ? "Add your Trakt username in Settings." : !A.liveOn() ? "Off. Switch it on in Settings › Trakt." : A.db.get("token") ? `On: what you log goes to Trakt within seconds; Trakt is checked every 10 minutes while the app is open, and in the background.${A.db.get("live_pull_at") ? ` Last check ${A.esc(new Date(+A.db.get("live_pull_at")).toLocaleTimeString(A.lang() === "it" ? "it-IT" : "en-GB", { hour: "2-digit", minute: "2-digit" }))}.` : ""}` : "On for reading: your public profile is checked every 3 hours. Sign in to Trakt to send what you log here."}</div></div></div></section>
      ${(() => { const sick = A.C.sourceHealth(A.db); return sick.length ? `<section>${Kit.head("Keeps failing")}<div class="listcard">${sick.map(h => `<div class="srcrow"><span class="st fail"></span><div class="grow"><b>${A.esc(A.healthText(h))}</b><div class="small muted">${A.esc(h.msg)}</div><div class="small muted">${h.kind ? "" : /IMDb/i.test(h.label) ? "IMDb: sign in to IMDb in Settings › Accounts, or check the list is public." : /Trakt/i.test(h.label) ? "Trakt: sign in again in Settings › Accounts." : "Check the address in Settings, or remove the source."}</div></div></div>`).join("")}</div></section>` : ""; })()}
      <section>${Kit.head("Sources")}<div class="listcard">${sources.length ? sources.map(l => srcRow(l, state[l], A.ui.job && /Syncing (.+)/.test(A.ui.status || "") && (A.ui.status || "").includes(l))).join("") : `<p class="muted small" style="padding:10px 0">No sources yet. Add your Trakt username or IMDb profile in Settings.</p>`}</div>
        <button class="btn small" style="margin-top:10px" data-action="go" data-sec="settings" data-scroll="accounts">Accounts and lists</button></section>
      <section>${Kit.head("Connection test", `<button class="btn quiet small" data-action="nettest"${A.ui.netTesting ? " disabled" : ""}>${A.ui.netTesting ? "Testing…" : "Test"}</button>`)}<div class="listcard">${A.ui.netTest ? A.ui.netTest.map(t => `<div class="srcrow"><span class="st ${t.ok ? "ok" : "fail"}"></span><div class="grow"><b>${A.esc(t.name)}</b><div class="small muted">${A.esc(t.msg)}</div></div></div>`).join("") : `<p class="muted small" style="padding:10px 0">Checks whether your phone can reach Trakt, TMDB, IMDb and the other sources. If one is blocked here but opens on another network, the block is on the network, not in the app.</p>`}</div></section>
      <section>${Kit.head("After the sources")}<div class="listcard">${STG.map(([k, l]) => srcRow(l, stages[k], A.ui.job && A.ui.stage === k)).join("")}</div></section>
      ${A.Auto ? A.Auto.html() : ""}
      ${A.ui.report ? `<section>${Kit.head("Report", `<button class="btn quiet small" data-action="copydiag">${A.icon("copy")}Copy report and log</button>`)}<pre class="log">${A.esc(A.ui.report)}${A.db.get("stage_report") ? "\n" + A.esc(A.db.get("stage_report")) : ""}</pre>
        <details class="report"><summary>Technical log (every request, its answer and how long it took)</summary><pre class="log">${A.esc(A.db.get("sync_log", "") || "Empty")}</pre></details></section>` : ""}
      <p class="small muted">If a source keeps failing, tap Copy report and log and send it to whoever helps you with the app: it has no passwords or keys in it.</p>`;
  }
  // One quick request per host. Any HTTP answer (even 401/403/404) means the host is reachable.
  const NET_HOSTS = [["Trakt", "https://api.trakt.tv/"], ["TMDB", "https://api.themoviedb.org/3/configuration"], ["IMDb", "https://www.imdb.com/robots.txt"],
    ["TVmaze (series episodes)", "https://api.tvmaze.com/shows/1"], ["IMDb search", "https://v3.sg.media-imdb.com/suggestion/x/dune.json"], ["Jikan (anime, manga)", "https://api.jikan.moe/v4"], ["Steam store", "https://store.steampowered.com/robots.txt"], ["Steam profiles", "https://steamcommunity.com/robots.txt"], ["Google Books", "https://www.googleapis.com/books/v1/volumes?q=isbn:9780000000000"], ["Wikipedia", "https://en.wikipedia.org/robots.txt"]];
  async function netTest() {
    A.ui.netTesting = true; A.ui.netTest = null; A.render();
    const http = A.C.robust(A.Native.http, { timeout: 12000, tries: 1 });
    A.ui.netTest = await Promise.all(NET_HOSTS.map(async ([name, url]) => {
      const t0 = Date.now();
      let r; try { r = await http("GET", url, {}); } catch (e) { r = { status: 0, error: e.message }; }
      const ms = Date.now() - t0;
      return r.status ? { name, ok: true, msg: `reachable (HTTP ${r.status}, ${ms} ms)` } : { name, ok: false, msg: `blocked: ${A.C.netHint(r.error)}` };
    }));
    A.ui.netTesting = false;
    const bad = A.ui.netTest.filter(t => !t.ok).map(t => t.name);
    A.db.set("sync_log", `${A.db.get("sync_log", "")}\nConnection test: ${A.ui.netTest.map(t => `${t.name} ${t.ok ? "OK" : "BLOCKED"}`).join(", ")}`.slice(-60000));
    if (A.ui.sec === "sync") A.render();
    A.toast(bad.length ? `Blocked on this network: ${bad.join(", ")}` : "Every source is reachable");
  }
  function setStage(k, ok, msg, t0) {
    let s = {}; try { s = JSON.parse(A.db.get("stage_state", "{}")); } catch (e) { s = {}; }
    s[k] = { ok, msg, at: Date.now(), ms: t0 ? Date.now() - t0 : 0 };
    A.db.set("stage_state", JSON.stringify(s));
  }
  // After the sources: the library, Trakt, games, episodes. Each step is independent and time-limited.
  async function postSync(progress, http) {
    const lines = [];
    const step = async (k, label, fn, limit) => {
      if (A.C.CONFIG.cancelled) return;
      A.ui.stage = k; progress(null, label);
      await A.C.breathe(); // let the screen redraw and taps through before the next heavy step
      const t0 = Date.now();
      try { const m = await A.C.withTimeout(Promise.resolve().then(fn), limit || 120000, "stopped after its time limit, continues next time"); lines.push(`OK   ${label}: ${m}`); setStage(k, true, m, t0); }
      catch (e) { lines.push(`FAIL ${label}: ${e.message}`); setStage(k, false, e.message, t0); }
    };
    await step("library", "Library", async () => { const b = A.libTotals(), n = await A.libAdoptSoft(), a = A.libTotals(); return `${n} new titles, ${A.fmt(a.rated - b.rated)} ratings, ${A.fmt(a.er - b.er)} episode ratings, ${A.fmt(a.eps - b.eps)} episodes ticked (now ${A.fmt(a.titles)} titles, ${A.fmt(a.rated)} rated, ${A.fmt(a.er)} episode ratings)`; });
    if (A.P_settings().feat("trakt") && A.db.get("token") && A.db.get("trakt_push", "1") === "1") await step("push", "Trakt", async () => { const m = await A.L.traktPush(A.lib, http, A.db.get("client_id"), A.db.get("token")); A.libTouch(); A.ownTraktChange(); return m; });
    else setStage("push", true, A.db.get("token") ? "switched off in Settings" : "not signed in to Trakt (only needed to send changes)");
    const svc = [["anilist_user", "AniList", u => Imports.anilist(http, u)], ["mal_user", "MyAnimeList", u => Imports.malLists(http, u)],
      ["letterboxd_user", "Letterboxd", async u => ({ anime: await Imports.letterboxdRss(http, u), books: [] })], ["goodreads_user", "Goodreads", async u => ({ anime: [], books: await Imports.goodreadsRss(http, u) })]]
      .filter(([k]) => (A.db.get(k) || "").trim());
    if (svc.length) await step("services", "Other services", async () => {
      const out = [], fails = [];
      for (const [k, name, fn] of svc) {
        try {
          const r = await fn(A.db.get(k).trim());
          const parts = [];
          if (r.anime.length) { const m = A.lib.merge(r.anime, true); parts.push(`${A.fmt(r.anime.length)} titles (${A.fmt(m.added)} new)`); }
          // 0.6.9: AniList two-way: what AniList says now, then what changed in Saga since goes back
          if (name === "AniList") {
            const alState = Imports.alStateFrom(r.anime);
            if (A.db.get("anilist_token")) {
              try { const pr = await Imports.anilistPush(http, A.db.get("anilist_token"), A.lib.all(), alState); if (pr.sent) parts.push(`${A.fmt(pr.sent)} sent to AniList`); if (pr.failed.length) parts.push(`${pr.failed.length} couldn't be sent (${pr.failed[0]})`); }
              catch (e) { parts.push(e.message); if (/expired/.test(e.message)) A.db.set("anilist_token", ""); }
            }
          }
          if (r.books.length && A.secOn("books")) { const m = A.handOver("books", "", { rows: r.books, kind: name }); parts.push(`${A.fmt(r.books.length)} books${m && m.added != null ? ` (${A.fmt(m.added)} new)` : ""}`); }
          out.push(`${name}: ${parts.join(", ") || "nothing on the list"}`);
        } catch (e) { fails.push(e.message); A.logError("sync", e.message); }
      }
      A.libSave();
      if (fails.length && !out.length) throw new Error(fails.join("; "));
      return out.concat(fails).join("; ");
    });
    if (A.secOn("games")) await step("games", "Games", async () => {
      const im = A.gamesFromImdb();
      let steamTxt = "";
      if (A.db.get("steam_profile")) {
        try { const rows = await Imports.steamLibrary(http, A.db.get("steam_profile"), A.db.get("steam_key")); const sr = A.GC.importRows(A.games, rows, "Steam library"); A.db.set("steam_sync_at", String(Date.now()));
          steamTxt = `Steam library: ${A.fmt(rows.length)} games found (${A.fmt(sr.added)} new, ${A.fmt(rows.length - sr.added)} already in Games)${!A.db.get("steam_key") && rows.length < 12 ? " — the profile page may show only some games: add a Steam Web API key for all of them" : ""}; `;
          // 0.6.9: hours played, last played; with the API key also recently played (→ Playing) and achievements
          try {
            let recent = [];
            if (A.db.get("steam_key") && rows.steamid) { A.db.set("steam_id", rows.steamid); recent = await Imports.steamRecent(http, A.db.get("steam_key"), rows.steamid).catch(() => []); }
            const sp = A.GC.steamPlay(A.games, rows, recent);
            if (sp.moved.length) steamTxt += `now Playing: ${sp.moved.slice(0, 3).join(", ")}${sp.moved.length > 3 ? "…" : ""}; `;
            if (A.db.get("steam_key") && rows.steamid) {
              const due = A.games.visible().filter(g => g.steam && g.steamMins > 0 && (!g.achAt || Date.now() - g.achAt > 3 * 864e5))
                .sort((a, b) => String(b.steamLast || "").localeCompare(String(a.steamLast || ""))).slice(0, 25);
              let n = 0;
              for (const g of due) { const ac = await Imports.steamAchievements(http, A.db.get("steam_key"), rows.steamid, g.steam).catch(() => undefined); if (ac === undefined) continue; g.ach = ac; g.achAt = Date.now(); if (ac) n++; }
              if (n) steamTxt += `achievements of ${A.fmt(n)} games; `;
            }
            A.games.save();
          } catch (e) { steamTxt += `playtime: ${e.message}; `; } }
        catch (e) { steamTxt = `Steam library failed: ${e.message}; `; }
      }
      const linked = await A.GC.linkSteam(A.games, http, 15, 900);
      const alerts = A.P_settings().feat("priceAlerts") ? await A.GC.steamPrices(A.games, http, A.games.settings.region || "IT") : [];
      for (const a of alerts) A.Native.notify(A.C.hashId("gp|" + a.g.id + "|" + a.g.price.eur), a.why === "target" ? `Price alert: ${a.g.title}` : `On sale: ${a.g.title}`, `€${a.g.price.eur.toFixed(2)} on Steam${a.g.price.disc ? ` (−${a.g.price.disc}%)` : ""}`, "games");
      const dates = await A.GC.steamDates(A.games, http, 8);
      A.games.save();
      let storeN = 0;
      for (const g of A.games.visible().filter(g => g.status === "wishlist" && (!g.storesAt || Date.now() - g.storesAt > 2 * 864e5)).slice(0, 12)) {
        try { await A.GC.storePrices(g, http, { itadKey: A.db.get("itad_key"), country: A.games.settings.region || "IT" }); storeN++; } catch (e) { A.logError("prices", e.message); break; }
      }
      if (storeN) A.games.save();
      return `${steamTxt}${storeN ? `store prices for ${storeN} wishlist games, ` : ""}IMDb games: ${im.added} new, ${im.matched || 0} already in Games${im.promoted ? ` (${im.promoted} marked finished: rated on IMDb)` : ""}, ${linked} linked to Steam, ${alerts.length} price alerts, ${dates} dates updated`;
    }, 180000);
    // 0.6.6: IsThereAnyDeal: ids, best price in any store with the all-time low, subscriptions (twice a day at most),
    // and your ITAD waitlist and collection when you've signed in
    if (A.secOn("games") && A.db.get("itad_key")) await step("itad", "IsThereAnyDeal", async () => A.itadRefresh(http, false), 180000);
    // 0.6.9.5: your listening (Last.fm, Spotify)
    if (A.secOn("music") && Kit.mods.music && (Kit.mods.music.ready().lastfm || Kit.mods.music.ready().spotify)) await step("music", "Music", async () => Kit.mods.music.sync(true), 180000);
    await step("episodes", "Episodes", async () => {
      const shows = A.L.stale(A.lib).slice(0, 20);
      let n = 0;
      await A.C.pool(shows, 4, async it => { if (await A.L.details(http, it, A.libOpt())) n++; });
      A.libSave();
      return `${shows.length} series checked, ${n} updated`;
    }, 150000);
    A.ui.stage = null;
    return lines.join("\n");
  }
  // posters, dates and streaming in the background, after the sync has reported
    return { renderSync, netTest, setStage, postSync };
  };
})(typeof window !== "undefined" ? window : this);
