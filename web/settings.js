// 0.9.1: Settings (the groups, the search, every section), moved out of app.js
// A part of app.js, in its own file: it gets what it uses from the rest of the app through A, and gives back what
// the app uses (made by scripts/split_app.js; the names it uses are listed in app.js where it's put together).
(function (root) {
  "use strict";
  (root.SagaParts = root.SagaParts || {}).settings = function (A) {
  // ------------------------------------------------------------ settings
  const field = (key, label, opt = {}) => {
    const v = A.esc(A.db.get(key, ""));
    const ph = opt.placeholder ? ` placeholder="${A.esc(opt.placeholder)}"` : "";
    const input = opt.area ? `<textarea data-setting="${key}"${ph} spellcheck="false">${v}</textarea>`
      : `<input type="${opt.secret ? "password" : "text"}" data-setting="${key}" value="${v}"${ph} autocomplete="off" autocapitalize="off" spellcheck="false">`;
    return `<label class="field"><span>${A.esc(label)}</span>${input}</label>${opt.hint ? `<div class="small muted" style="margin:4px 2px 0">${opt.hint}</div>` : ""}`;
  };

  function settingsAll() {
    const ex = A.db.exclusions();
    const hidden = [...A.db.hiddenFranchises()].sort();
    const prof = A.db.get("profile", A.DEFAULT_PROFILE);
    return `${A.generalSection()}${A.importHub()}${A.featureSection()}${A.backupSection()}${window.SagaRadar ? window.SagaRadar.settingsHtml() : ""}<section class="stack">
        <h2 id="accounts">Trakt</h2>
        <label class="switch"><input type="checkbox" data-setting="live_sync" ${A.db.get("live_sync", "1") === "1" ? "checked" : ""}><span>Live sync<small class="muted" style="display:block">Check Trakt whenever you open the app and every 10 minutes, and send changes right away instead of waiting for Sync now.</small></span></label>
        <label class="switch"><input type="checkbox" data-setting="trakt_push" ${A.db.get("trakt_push", "1") === "1" ? "checked" : ""}><span>Send what I log here to Trakt<small class="muted" style="display:block">Episodes, film watches and ratings go to your Trakt history after each sync. Needs the sign-in below.</small></span></label>
        ${field("username", "Username")}
        <label class="field"><span>App profile</span><select data-setting="profile" data-action-change="profile">${Object.keys(A.C.PROFILES).map(p => `<option ${p === prof ? "selected" : ""}>${A.esc(p)}</option>`).join("")}</select></label>
        ${field("client_id", "Client ID")}
        ${A.db.get("client_id") ? "" : `<p class="small muted" style="margin-top:-4px">Needed for Trakt. Create a free API app at trakt.tv › Settings › Your API Apps (redirect URI <b>https://trakt.tv</b>) and paste its Client ID here.</p>`}
        ${field("redirect", "Redirect URI")}
        ${prof.startsWith("OAuth") ? field("secret", "Client secret", { secret: true }) : ""}
        <p class="small muted">Public profiles sync without signing in. Sign in only if your Trakt profile is private.</p>
        <div class="row wrap"><button class="btn" data-action="authorize">Sign in to Trakt</button>
        ${A.db.get("token") ? `<button class="btn quiet" data-action="signout">Sign out</button>` : ""}</div>
        <label class="field"><span>Code from Trakt</span><input type="text" id="authcode" placeholder="Paste the code, or the whole address after approving" autocomplete="off" autocapitalize="off"></label>
        <button class="btn" data-action="exchange">Finish sign-in</button>
        <div class="small ${A.db.get("token") ? "" : "muted"}" style="${A.db.get("token") ? "color:var(--ok)" : ""}">${A.db.get("token") ? "Signed in. Private data will sync." : "Not signed in."}</div>
        <label class="switch"><input type="checkbox" data-setting="trakt_push" ${A.db.get("trakt_push") === "1" ? "checked" : ""} ${A.db.get("token") ? "" : "disabled"}><span>When I mark something as seen here, mark it watched on Trakt too<small class="muted" style="display:block">Needs the sign-in above. Each title's sheet also gets Trakt buttons.</small></span></label>
      </section>
      <section class="stack">
        <h2>IMDb</h2>
        <p class="small muted">Saga opens IMDb pages in a hidden browser, like visiting them in Chrome. To sync private lists and your ratings, sign in once.</p>
        <div class="row wrap"><button class="btn" data-action="imdbsignin">Sign in to IMDb</button>
        ${A.db.get("imdb_signed_in") ? `<span class="small" style="color:var(--ok)">Sign-in page was opened ${A.esc(A.db.get("imdb_signed_in"))}</span>` : ""}</div>
        ${field("imdb_user", "User ID", { placeholder: "ur12345678, p.abc123 or your profile link", hint: "Your ratings sync if they're public or you've signed in above. Importing your ratings CSV from the Home tab always works." })}
        ${field("imdb_lists", "Public lists and your watchlist link, one per line. Titles here count as already planned, not missing", { area: true, placeholder: "https://www.imdb.com/list/ls100000001/" })}
        <button class="btn quiet" data-action="imdbfull">Read all my ratings again</button>
        <p class="small muted">Once you have 1,000 or more IMDb ratings in Saga, a sync reads only your newest 500 (it keeps the screen responsive). Use this now and then to catch ratings you removed on IMDb; it takes a few minutes.</p>
      </section>
      <section class="stack">
        <h2>Steam</h2>
        ${field("steam_profile", "Steam profile link or custom name", { placeholder: "https://steamcommunity.com/id/yourname", hint: "Your owned games and hours come in at every sync. In Steam › Edit profile › Privacy, My profile and Game details must be Public." })}
        ${field("itad_client_id", "IsThereAnyDeal app client ID (for your waitlist)", { hint: `From isthereanydeal.com › Apps (the same app as the API key). Its redirect URI must be ${A.P_deals().itadRedirect()}` })}
        <div class="row wrap">${A.db.get("itad_token") ? `<span class="small muted">Signed in to IsThereAnyDeal: your waitlist ↔ Saga wishlist, and what you own → your ITAD collection, after each sync.</span>
          <button class="btn small" data-action="itadnow">Sync waitlist and prices now</button><button class="btn small quiet" data-action="itadout">Sign out</button>`
          : `<button class="btn small" data-action="itadin" ${A.db.get("itad_client_id") ? "" : "disabled"}>Sign in to IsThereAnyDeal</button><button class="btn small quiet" data-action="itadpaste">Paste the address by hand</button>`}</div>
        ${field("itad_key", "IsThereAnyDeal API key (optional, for store prices)", { secret: true, hint: "Free at isthereanydeal.com › Settings › API keys. Game pages then compare euro prices across Steam, GOG, Epic, Humble, Fanatical, GamesPlanet and more. Without it, CheapShark's US prices are used." })}
        ${field("steam_key", "Steam Web API key (optional, recommended)", { secret: true, hint: "Free at steamcommunity.com/dev/apikey (any domain name will do). With it, your library comes from Steam’s official API, which is far more reliable than reading the profile page." })}
        ${A.db.get("steam_sync_at") ? `<p class="small muted" style="margin:0">Last read ${A.esc(new Date(+A.db.get("steam_sync_at")).toLocaleString(A.lang() === "it" ? "it-IT" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</p>` : ""}
      </section>
      ${A.listsHtml()}
      <section class="stack">
        <h2>Saga website</h2>
        ${window.__sagaWeb ? `<p class="small" style="margin:0">You're on the website${window.__sagaWeb.user ? ` as <b>${A.esc(window.__sagaWeb.user)}</b>` : ""}. <a href="api/auth/logout">Sign out</a></p>` : ""}
        <p class="small muted" style="margin:0">Your Saga website (site/ folder, on your Pi): the phone and the website keep the same library, games, books, Doctor Who and sync data. Changes on both sides are merged, entry by entry.</p>
        ${field("web_sync_url", "Website address", { placeholder: "https://raspberrypi.your-tailnet.ts.net:8443", hint: "Through Tailscale (.ts.net) or your public address. Plain http:// works only for .ts.net addresses." })}
        ${field("web_sync_key", "Sync key", { secret: true, hint: "Printed by  node server.js --set-password  on the server (needed for a public address; through Tailscale it works without one)." })}
        <label class="switch"><input type="checkbox" data-setting="web_sync_auto" ${A.db.get("web_sync_auto", "1") === "1" ? "checked" : ""}><span>Sync with the website by itself<small class="muted" style="display:block">After each sync, when you open the app, and a little after you change something.</small></span></label>
        <button class="btn" data-action="websync" ${A.db.get("web_sync_url") ? "" : "disabled"}>${A.icon("sync")}Sync with the website now</button>
        ${window.__sagaWeb || A.db.get("web_sync_url") ? `<button class="btn small" data-action="webhist">${A.icon("undo")}History of changes</button><button class="btn small" data-action="webadmin">${A.icon("box")}Website status (owner)</button>` : ""}
        ${window.__sagaWeb || A.db.get("web_sync_url") ? `${window.__sagaWeb ? "" : `<label class="switch"><input type="checkbox" data-action="webkeys" ${A.P_website().KEYS_OUT() ? "checked" : ""}><span>Send my keys and sign-ins to my website<small class="muted" style="display:block">So the website can sync Trakt, Steam, Music and the rest by itself. They're kept in your account's files on the Pi (not encrypted there). Sections, language and look always go with your settings.</small></span></label>`}${A.shareHtml()}
        <button class="btn small" data-action="peoplenow">Refresh friends</button>` : ""}
        ${A.P_website().calUrl() ? `<div class="card" style="padding:10px"><b>Your calendar</b><p class="small muted" style="margin:4px 0">Episodes, releases, games and books you're waiting for. In Google Calendar: Other calendars › + › From URL, and paste this address (keep it private: anyone with it can read the dates). It updates after each sync.</p>
          <div class="row wrap"><code class="small" style="word-break:break-all">${A.esc(A.P_website().calUrl())}</code></div><div class="row wrap"><button class="btn small" data-action="copyval" data-text="${A.esc(A.P_website().calUrl())}">Copy</button><button class="btn small quiet" data-action="calnew">New address</button></div></div>`
          : (window.__sagaWeb || A.db.get("web_sync_url")) ? `<button class="btn small" data-action="calnow">${A.icon("upcoming")}Make a calendar link for Google Calendar</button>` : ""}
        ${window.__sagaWeb ? `<a class="btn" href="api/backup" download>${A.icon("box")}Download a backup of your files (.zip)</a>`
          : A.db.get("web_sync_url") ? `<button class="btn" data-action="open" data-url="${A.esc(A.webBase() + "/api/backup")}">${A.icon("box")}Download the website's copy (.zip)</button>` : ""}
        <p class="small muted" style="margin:0">Phone and website hold the same files, so either one can rebuild the other. For a copy of every account on the Pi (onto a USB stick, say): <code>node server.js --backup /media/usb/saga.zip</code>.</p>
        ${A.P_website().WS.get().at ? `<p class="small muted" style="margin:0">Last: ${A.esc(new Date(A.P_website().WS.get().at).toLocaleString(A.lang() === "it" ? "it-IT" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))} · ${A.esc(A.P_website().WS.get().msg || "")}</p>` : ""}
      </section>
      <section class="stack">
        <h2>More services</h2>
        <p class="small muted" style="margin:0">Synced at every sync, from your public profile (no password). Anime goes to the library, manga and light novels to Books.</p>
        ${field("anilist_user", "AniList username", { placeholder: "yourname" })}
        ${field("anilist_client_id", "AniList app client ID (to send your changes back)", { hint: `anilist.co › Settings › Developer › Create new client, with the redirect URL ${A.P_deals().anilistRedirect()}` })}
        <div class="row wrap">${A.db.get("anilist_token") ? `<span class="small muted">Signed in to AniList: what you change in Saga (status, episodes, rating) goes back after each sync.</span><button class="btn small quiet" data-action="alout">Sign out</button>`
          : `<button class="btn small" data-action="alin" ${A.db.get("anilist_client_id") && A.db.get("anilist_user") ? "" : "disabled"}>Sign in to AniList</button><button class="btn small quiet" data-action="alpaste">Paste the address by hand</button>`}</div>
        ${field("mal_user", "MyAnimeList username", { placeholder: "yourname" })}
        ${field("letterboxd_user", "Letterboxd username", { placeholder: "yourname", hint: "Letterboxd's public feed has your latest 50 diary entries; import the Letterboxd export once for everything older." })}
        ${field("goodreads_user", "Goodreads profile number or link", { placeholder: "goodreads.com/user/show/12345-name", hint: "Your read, reading and to-read shelves, if the profile is public." })}
        <p class="small muted" style="margin:0">Netflix, TV Time, Simkl, Serializd, Kitsu (as MAL XML), HowLongToBeat, Grouvee, StoryGraph and others: their export files, in Import and export.</p>
      </section>
      <section class="stack">
        <h2>Canon lists</h2>
        ${field("canon_urls", "One per line: franchise name | IMDb or Trakt list link", { area: true, placeholder: "Doctor Who | https://www.imdb.com/list/ls100000001/\nThe Walking Dead | https://trakt.tv/users/someone/lists/twd-canon" })}
      </section>
      <section class="stack" id="aimanual">
        <h2>Copy-and-paste prompts</h2>
        <label class="switch"><input type="checkbox" data-setting="ai_manual" ${A.db.get("ai_manual", "0") === "1" ? "checked" : ""}><span>Use copy-and-paste prompts for everything<small class="muted" style="display:block">Every AI step (canon search and checks, multiverses, game details and canon check, refreshing a title or a universe, watch order) shows you the prompt: paste it into any AI chat (Gemini, Claude, ChatGPT…), then paste the answer back. No API key is used.</small></span></label>
        <p class="small muted" style="margin:0">Off: your API keys below are used, and if one fails (a broken key, quota, Google turning it away) that step carries on as copy and paste instead of stopping. Background jobs can't ask you, so with this on they skip AI work.</p>
      </section>
      <section class="stack">
        <h2>Gemini (free)</h2>
        ${field("gemini_key", "Gemini API key", { secret: true, hint: "Free from aistudio.google.com (Get API key). Saga only uses free models and paces itself to the free limits; if today's quota runs out it stops and continues tomorrow." })}
        ${field("gemini_model", "Gemini model", { placeholder: "auto", hint: `Leave as auto to use the best free model your key can access${A.db.get("gemini_model_used") ? ` (last used: ${A.esc(A.db.get("gemini_model_used"))})` : ""}.` })}
        <label class="switch"><input type="checkbox" data-setting="gemini_search" ${A.db.get("gemini_search", "0") === "1" ? "checked" : ""}><span>Let Gemini search Google for new announcements (needs a billed project, e.g. your AI Pro credits)</span></label>
        <div class="row wrap"><button class="btn" data-action="testgemini" ${A.ui.job ? "disabled" : ""}>Test Gemini key</button>
          <button class="btn quiet" data-action="gappreset">Re-verify everything with the Gemini app</button></div>
        <p class="small muted" style="margin:0">No key, or it stops working? The Missing tab has copy-and-paste tools for the Gemini app.</p>
        ${A.db.get("gemini_test") ? `<p class="small" style="margin:0;color:${A.db.get("gemini_test").startsWith("OK") ? "var(--ok)" : "var(--danger)"}">${A.esc(A.db.get("gemini_test"))}</p>` : ""}
      </section>
      <section class="stack">
        <h2>Region, streaming and TMDB</h2>
        ${field("region", "Country for release dates and streaming", { placeholder: "IT", hint: "Two-letter code, e.g. IT, GB, US." })}
        ${field("my_services", "Your streaming services", { placeholder: "Disney+, Netflix, Prime Video", hint: "Listed first in Worldwide with a VPN, and used for the VPN badge when a title doesn't stream in your country." })}
        <label class="switch"><input type="checkbox" data-setting="jw_quality" ${A.db.get("jw_quality", "1") === "1" ? "checked" : ""}><span>Picture quality (4K, HD) from JustWatch. JustWatch has no public API, so this uses its app's own address and can stop working at any time.</span></label>
        ${field("vpn_countries", "VPN countries with picture quality", { placeholder: A.C.VPN_DEFAULT, hint: "Every country's services are shown; these also get 4K/HD info from JustWatch (up to 14)." })}
        ${field("tmdb_key", "TMDB API key or read token (free)", { secret: true })}
      </section>
      <section class="stack">
        <h2>Claude (optional, paid)</h2>
        <details class="report"><summary>Key and model</summary>
        <div class="stack" style="margin-top:10px">
        ${field("claude_key", "Claude API key", { secret: true, placeholder: "sk-ant-…", hint: "Create one at console.anthropic.com (API keys). The scan uses your API credit: roughly €1–3 per 1,000 titles, plus about €0.01 per web search." })}
        ${field("claude_model", "Model", { placeholder: "auto", hint: `Leave as auto for the newest Sonnet your key can use${A.db.get("claude_model_used") ? ` (last used: ${A.esc(A.db.get("claude_model_used"))})` : ""}.` })}
        <label class="switch"><input type="checkbox" data-setting="claude_web" ${A.db.get("claude_web", "1") === "1" ? "checked" : ""}><span>Let Claude search the web for new announcements</span></label>
        </div></details>
      </section>
      <section class="stack">
        <h2>Other AI services</h2>
        <p class="small muted" style="margin:0">ChatGPT, Mistral, Groq, OpenRouter, DeepSeek, any OpenAI-compatible service, or your own Ollama or Open WebUI server can run the canon scan too. Gemini stays the free default.</p>
        <label class="field"><span>Service</span><select data-setting="ai_preset">${Object.entries(A.C.AI_PRESETS).map(([k, v]) => `<option value="${k}" ${A.db.get("ai_preset", "openai") === k ? "selected" : ""}>${A.esc(v.label)}</option>`).join("")}</select></label>
        ${(() => { const pr = A.C.AI_PRESETS[A.db.get("ai_preset", "openai")] || A.C.AI_PRESETS.openai;
          if (pr.local) return `
        <p class="small muted" style="margin:0">Your own model, on your own server: nothing leaves your network (or your tailnet) and nothing is paid per use. Saga talks to the server directly, the same way the Conduit app does for Open WebUI. Local models are slower and less sure of franchise details than the big online ones: a 7–8B model works, a bigger one is better.</p>
        ${field("ai_base", "Server address", { placeholder: pr.hintBase, hint: pr.api === "ollama" ? "Ollama's address and port (11434 unless you changed it). Through Tailscale use the MagicDNS name (….ts.net): plain http:// works only with those names. With \"tailscale serve\" you can use https:// instead." : "The address you open Open WebUI at. Through Tailscale use the MagicDNS name (….ts.net); https:// with \"tailscale serve\"." })}
        ${pr.noKey ? "" : field("ai_key", `${pr.label.replace(/ \(.*/, "")} API key`, { secret: true, hint: `From ${pr.keys}.` })}
        ${field("ai_model", "Model", { placeholder: "e.g. llama3.1:8b, qwen2.5:14b", hint: `${A.db.get("ai_model_used") ? `Last used: ${A.esc(A.db.get("ai_model_used"))}. ` : ""}Find models lists what the server has and checks the connection.` })}
        ${A.ui.aiModels && A.ui.aiModels.length ? `<div class="chips">${A.ui.aiModels.slice(0, 30).map(m => `<button class="chip" data-action="aimodelpick" data-v="${A.esc(m)}" aria-pressed="${A.db.get("ai_model") === m}">${A.esc(m)}</button>`).join("")}</div>` : ""}
        <div class="row wrap"><button class="btn quiet" data-action="aimodels">Find models</button>
        <button class="btn" data-action="aiscan" ${A.aiReady() ? "" : "disabled"}>${A.icon("spark")}Find missing canon with ${A.esc(pr.label.replace(/ \(.*/, ""))}</button></div>`;
          return `
        ${field("ai_key", `${pr.label} API key`, { secret: true, hint: `From ${pr.keys}.` })}
        ${field("ai_model", "Model", { placeholder: pr.model || "model name", hint: `Leave empty for ${pr.model || "the service's default"}.${A.db.get("ai_model_used") ? ` Last used: ${A.esc(A.db.get("ai_model_used"))}.` : ""}` })}
        ${A.db.get("ai_preset") === "custom" ? field("ai_base", "Address (ends in /v1)", { placeholder: "https://example.com/v1" }) : ""}
        <button class="btn" data-action="aiscan" ${A.aiReady() ? "" : "disabled"}>${A.icon("spark")}Find missing canon with ${A.esc(pr.label)}</button>`; })()}
      </section>
      <section>
        <h2>Matching</h2>
        <label class="field"><span id="thrLabel">Title similarity needed: ${A.esc(A.db.get("threshold", "90"))}%</span>
        <input type="range" min="70" max="100" step="1" value="${A.esc(A.db.get("threshold", "90"))}" data-setting="threshold" data-input="threshold"></label>
        <p class="small muted">Lower values match more loosely spelled titles from Gemini, but risk false matches like Alien and Aliens.</p>
      </section>
      <section>
        <h2>Marked as seen</h2>
        ${ex.length ? `<ul class="plain">${ex.map(x => `<li class="row"><span class="grow">${A.esc(x.title)}${A.esc(A.yr(x.year))}</span>${A.medTag(x.medium)}<button class="btn quiet" data-action="unexclude" data-key="${A.esc(x.key)}">Undo</button></li>`).join("")}</ul>`
          : `<p class="muted small">Titles you mark as seen in the app appear here.</p>`}
        <h2 style="margin-top:18px">Not canon</h2>
        ${(() => {
          const seenT = new Set(), nc = Object.entries(A.db.notCanon()).filter(([k, v]) => { const id = v.title + "|" + v.year; if (seenT.has(id)) return false; seenT.add(id); return true; });
          return nc.length ? `<ul class="plain">${nc.map(([k, v]) => `<li class="row"><span class="grow">${A.esc(v.title)}${A.esc(A.yr(v.year))}<span class="small muted">${v.franchise ? `, ${A.esc(v.franchise)}` : ""}</span></span>${A.medTag(v.medium)}<button class="btn quiet" data-action="uncanon" data-key="${A.esc(k)}">Undo</button></li>`).join("")}</ul>`
            : `<p class="muted small">Compilations and other entries you mark as not canon appear here.</p>`;
        })()}
        <h2 style="margin-top:18px">Hidden from Upcoming</h2>
        ${(() => { const h = Object.entries(A.db.upHidden());
          return h.length ? `<ul class="plain">${h.map(([k, v]) => `<li class="row"><span class="grow">${A.esc(v.label || k)}<span class="small muted">${k.startsWith("show|") ? ", all episodes" : ""}</span></span><button class="btn quiet" data-action="upshow" data-key="${A.esc(k)}">Show</button></li>`).join("")}</ul>`
            : `<p class="muted small">Shows and releases you hide in the calendar appear here.</p>`; })()}
        <label class="switch"><input type="checkbox" data-setting="home_calendar" ${A.db.get("home_calendar", "1") === "1" ? "checked" : ""}><span>Show the next two weeks on Home</span></label>
        <label class="switch"><input type="checkbox" data-setting="side_pane" ${A.db.get("side_pane", "1") === "1" ? "checked" : ""}><span>Details beside the list on wide screens<small class="muted" style="display:block">An opened Fold, a tablet or the website (from 680 px wide): a title opens next to the list. Off: it opens over the page, as on a phone</small></span></label>
        <h2 style="margin-top:18px">Hidden franchises</h2>
        ${hidden.length ? `<ul class="plain">${hidden.map(h => `<li class="row"><span class="grow">${A.esc(h)}</span><button class="btn quiet" data-action="unhide" data-f="${A.esc(h)}">Show</button></li>`).join("")}</ul>`
          : `<p class="muted small">Franchises you hide on the Missing tab appear here.</p>`}
      </section>
      <section class="stack">
        <h2>Notifications</h2>
        <label class="switch"><input type="checkbox" data-setting="sync_notify" ${A.db.get("sync_notify", "1") === "1" ? "checked" : ""}><span>Show sync and scan progress as a notification</span></label>
        <label class="switch"><input type="checkbox" data-setting="bg_enabled" ${A.db.get("bg_enabled", "1") === "1" ? "checked" : ""}><span>Check for new releases in the background</span></label>
        <label class="field"><span>How often</span><select data-setting="bg_hours">${[["6", "Every 6 hours"], ["12", "Every 12 hours"], ["24", "Once a day"]].map(([v, l]) =>
          `<option value="${v}" ${A.db.get("bg_hours", "12") === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="switch"><input type="checkbox" data-setting="bg_night" ${A.db.get("bg_night", "1") === "1" ? "checked" : ""}><span>Refresh everything at night (around 3:30: a full sync, your website, every series; the phone must be on)</span></label>
        <label class="switch"><input type="checkbox" data-setting="bg_tv" ${A.db.get("bg_tv", "1") === "1" ? "checked" : ""}><span>Include new seasons of shows I've watched</span></label>
        <label class="switch"><input type="checkbox" data-setting="bg_eps" ${A.db.get("bg_eps", "0") === "1" ? "checked" : ""}><span>Also notify for every new episode on its air day</span></label>
        <p class="small muted">In the background Saga syncs Trakt and checks TMDB for new films in your collections and new seasons. IMDb and Gemini only run with the app open. Android picks the exact time to save battery, so a check can run a little late.</p>
        <div class="row wrap"><button class="btn" data-action="bgnow" ${A.ui.job ? "disabled" : ""}>Check now</button>
        <span class="small muted">${(() => { const t = parseFloat(A.db.get("bg_last", "0")) || 0; return t ? `Last check ${new Date(t * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "No check yet"; })()}</span></div>
        ${A.db.get("bg_report") ? A.reportHtml(A.db.get("bg_report")) : ""}
      </section>
      <section>
        <h2 id="files">IMDb, Trakt and Refract files</h2>
        <p class="muted small">For anything sync can't reach, like private IMDb ratings. These feed the canon finder; the titles also join your library.</p>
        <div class="stack">
          <button class="btn block" data-action="import" data-kind="imdb" ${A.ui.job ? "disabled" : ""}>${A.icon("upload")}IMDb ratings or watched CSV</button>
          <button class="btn block" data-action="import" data-kind="imdblist" ${A.ui.job ? "disabled" : ""}>${A.icon("upload")}IMDb list CSVs</button>
          <button class="btn block" data-action="import" data-kind="trakt" ${A.ui.job ? "disabled" : ""}>${A.icon("upload")}Trakt export ZIP</button>
          <button class="btn block" data-action="import" data-kind="refract" ${A.ui.job ? "disabled" : ""}>${A.icon("upload")}Refract export ZIP</button>
          ${(() => { let r; try { r = JSON.parse(A.db.get("refract_last", "")); } catch (e) { r = null; } if (!r) return `<p class="small muted" style="margin:0">Refract: Settings › Export Data, then pick the ZIP here (don't unzip it). Importing again replaces the previous Refract import.</p>`;
            const c = r.counts || {}; return `<p class="small muted" style="margin:0">Refract, ${A.esc(new Date(r.at).toLocaleDateString())}: ${A.fmt(c.watched || 0)} watched, ${A.fmt(c.rated || 0)} ratings, ${A.fmt(c.watchlist || 0)} on the watchlist, ${A.fmt(c.list || 0)} in lists.${r.skipped && r.skipped.length ? ` Not understood: ${A.esc(r.skipped.slice(0, 5).join(", "))}${r.skipped.length > 5 ? "…" : ""}.` : ""}</p>`; })()}
          <button class="btn block" data-action="import" data-kind="franchise" ${A.ui.job ? "disabled" : ""}>${A.icon("upload")}Franchise mapping file</button>
        </div>
        <label class="switch" style="margin-top:8px"><input type="checkbox" data-setting="auto_sync" ${A.db.get("auto_sync") === "1" ? "checked" : ""}><span>Sync when the app opens (at most every ${A.AUTO_SYNC_HOURS} hours)</span></label>
      </section>
      <section class="stack">
        <h2 id="lookup">Why isn’t a title showing?</h2>
        <p class="small muted" style="margin:0">Type a title to see every record of it from IMDb, Trakt and your imports, and what Saga did with each one.</p>
        <input type="search" id="lookupQ" data-input="lookupq" placeholder="e.g. Tokyo Revengers" value="${A.esc(A.ui.lookupQ || "")}" autocomplete="off">
        ${A.lookupHtml(A.ui.lookupQ)}
      </section>
      <section class="stack">
        <h2>Error log</h2>
        ${(() => { const l = A.errLog().slice().reverse(); return l.length ? `<p class="small muted" style="margin:0">Problems Saga ran into on this phone, newest first. Copy it and send it along when something breaks.</p>
          <div class="row wrap"><button class="btn small" data-action="errcopy">${A.icon("copy")}Copy the log</button><button class="btn quiet small" data-action="errclear">Clear</button></div>
          <div class="errlog">${l.slice(0, 40).map(x => `<div><small>${A.esc(new Date(x.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))} · ${A.esc(x.k)}${x.s ? " · " + A.esc(x.s) : ""}${x.n > 1 ? ` · ×${x.n}` : ""}</small>${A.esc(x.m)}</div>`).join("")}</div>`
          : `<p class="small muted" style="margin:0">Nothing has gone wrong. Errors and failed syncs are listed here so they can be copied and reported.</p>`; })()}
      </section>
      ${window.SagaExtras ? window.SagaExtras.exportHtml() : ""}
      <section class="stack">
        <h2>Speed on this phone</h2>
        <p class="small muted" style="margin:0">How long each screen takes to draw here, and the pauses during syncs. Copy it and send it along when something feels slow.</p>
        ${A.diagHtml()}
        <div class="row wrap"><button class="btn small" data-action="diagcopy">${A.icon("copy")}Copy</button><button class="btn quiet small" data-action="diagclear">Clear</button></div>
      </section>
      <section class="stack">
        <h2>Keys in backup files</h2>
        <label class="switch"><input type="checkbox" data-setting="backup_secrets" ${A.db.get("backup_secrets", "0") === "1" ? "checked" : ""}><span>Include API keys and sign-ins in backup files</span></label>
        <p class="small muted" style="margin:0">Off: backup files you save or share hold your library but not your Trakt sign-in or API keys; restoring one keeps the keys already on the phone. On this phone the keys are kept encrypted with Android's Keystore${A.db.secretsOn() ? "" : " (not available on this phone: they're kept in the app's private storage)"}.</p>
        ${field("backup_password", "Backup password (optional)", { secret: true, hint: "When set, backup files you save or pick are locked with it (AES-256). Saga can't open a locked backup without it, so write it down." })}
        ${A.db.get("restore_undo_at") ? `<button class="btn small" data-action="undorestore">${A.icon("undo")}Undo the restore from ${A.esc(new Date(+A.db.get("restore_undo_at")).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</button>` : ""}
      </section>
      <section class="stack">
        <h2>Spoilers</h2>
        <label class="switch"><input type="checkbox" data-setting="spoiler_hide" ${A.db.get("spoiler_hide", "1") === "1" ? "checked" : ""}><span>Hide the names of episodes I haven't watched<small class="muted" style="display:block">The next episode's name still shows. Synopses stay folded.</small></span></label>
      </section>
      <section class="stack">
        <h2>About</h2>
        <p class="small muted" style="margin:0">Saga ${A.esc(A.VERSION)}, pre-alpha.</p>
        <p class="small muted" style="margin:0">This product uses the TMDB API but is not endorsed or certified by TMDB. Other data comes from Trakt, IMDb, TVmaze, Jikan, AniList, Open Library, Google Books, Steam, IsThereAnyDeal and CheapShark.</p>
        <button class="btn small" data-action="whatsnew">What's new</button>
        <button class="btn small" data-action="updcheck">Check for updates</button>
        ${A.Native.otaInfo() ? (() => { const oi = A.Native.otaInfo(); return `<label class="switch"><input type="checkbox" data-action="otaauto" ${A.db.get("ota_auto", "1") === "1" ? "checked" : ""}><span>Update by itself<small class="muted" style="display:block">New screens and features download in the background (checked against Saga's signing key) and start the next time you open Saga. No install. Only changes to the Android part still come as an APK.${oi.active ? ` Now running update ${A.esc(oi.active)} on app ${A.esc(oi.apk)}.` : ""}${oi.disabled ? ` Update ${A.esc(oi.disabled)} didn't start and was put aside.` : ""}</small></span></label>${oi.active ? `<button class="btn quiet small" data-action="otareset">Go back to the built-in screens</button>` : ""}`; })() : ""}
      </section>
      <section>
        <h2>Data</h2>
        <button class="btn danger" data-action="clear">Clear imported data</button>
        <p class="small muted">Removes synced and imported titles, scans and caches. Keeps your settings and the titles you marked as seen. Keys are stored only on this phone, unencrypted.</p>
        <p class="small muted">Saga ${A.VERSION}${A.Native.native ? "" : " (browser preview)"}</p>
      </section>`;
  }

  // ---- Settings in groups: a front page with the groups and a search box, then one group at a time
  const SET_GROUPS = [
    ["accounts", "Accounts and sync", "sync", "Trakt, IMDb, Steam, AniList, MAL, Letterboxd, Goodreads, live sync", ["Trakt", "IMDb", "Steam", "Lists that go into the library", "More services", "Release radar"]],
    ["imports", "Import and export", "upload", "Files from IMDb, Trakt, Letterboxd and more; exports", ["Import from other apps", "IMDb, Trakt and Refract files"]],
    ["backup", "Backup", "box", "Automatic backup file, restore, old screens", ["Backup"]],
    ["general", "Look, language and tabs", "globe", "Theme, accent colour, text size, language, which tabs show, country", ["Look", "Language", "Features", "Region, streaming and TMDB"]],
    ["ai", "Canon finder and AI", "spark", "Gemini, Claude, ChatGPT, Mistral, Groq, OpenRouter, DeepSeek; canon lists", ["Gemini (free)", "Claude (optional, paid)", "Other AI services", "Canon lists", "Matching"]],
    ["alerts", "Notifications and widgets", "bell", "Background checks, alerts, home-screen widgets", ["Notifications"]],
    ["hidden", "Hidden and marked", "eyeoff", "Seen, not canon, hidden franchises and releases", ["Marked as seen"]],
    ["data", "Data and about", "settings", "Find a missing title, error log, clear data, version", ["Why isn’t a title showing?", "Error log", "Speed on this phone", "Keys in backup files", "About", "Data"]],
  ];
  // which group a link (data-scroll) belongs to, for the old "Settings › …" buttons around the app
  const SET_ANCHOR = { accounts: "accounts", importhub: "imports", features: "general", backup: "backup", files: "imports" };
  const stripTags = h => h.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
  function settingsSections() {
    const out = {};
    for (const g of SET_GROUPS) out[g[0]] = [];
    for (const part of settingsAll().split(/(?=<section[\s>])/)) {
      if (!/<section/.test(part)) continue;
      const h = stripTags((part.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [])[1] || "");
      const g = SET_GROUPS.find(x => x[4].includes(h)) || SET_GROUPS.find(x => x[0] === "data");
      out[g[0]].push(part);
    }
    return out;
  }
  function widgetHelp() {
    return `<section class="stack"><h2>Home-screen widgets</h2>
      <label class="switch"><input type="checkbox" data-feature="widget" ${feat("widget") ? "checked" : ""}><span>Keep widgets up to date</span></label>
      <p class="small muted">Long-press your home screen › Widgets › Saga. Six to choose from: Up next, Next episodes (with a Mark watched button), Coming up, Games, Reading and Your year. They refresh whenever Saga changes something.</p>
      <label class="field"><span>Background opacity: <b id="walphaV">${A.esc(A.db.get("widget_alpha", "95"))}%</b></span><input type="range" min="0" max="100" step="5" value="${A.esc(A.db.get("widget_alpha", "95"))}" data-setting="widget_alpha" aria-label="Widget background opacity"></label>
      <label class="field"><span>Look</span><select data-setting="widget_look">${[["dark", "Dark background, light text"], ["light", "Light background, dark text"]].map(([v, l]) => `<option value="${v}" ${A.db.get("widget_look", "dark") === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="field"><span>Text size</span><select data-setting="widget_size">${[["12", "Small"], ["14", "Normal"], ["16", "Large"], ["18", "Extra large"]].map(([v, l]) => `<option value="${v}" ${A.db.get("widget_size", "14") === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <p class="small muted">At low opacity, pick the look that reads best on your wallpaper: light text for dark wallpapers, dark text for light ones.</p></section>`;
  }
  try { matchMedia("(min-width: 1100px)").addEventListener("change", () => { if (A.ui.sec === "settings") A.render(); }); } catch (e) { /* older browser */ }
  function renderSettings() {
    const secs = settingsSections();
    // 0.7.8: one block (the page grid no longer scatters its parts), and on a wide screen two panes: the groups on the
    // left, the open group on the right (the first one when none is open)
    const wide = matchMedia("(min-width: 1100px)").matches;
    const back = wide ? "" : `<div class="row" style="margin-bottom:6px"><button class="btn quiet small" data-action="setgroup" data-v="">${A.icon("back")}Settings</button></div>`;
    const q = (A.ui.setQ || "").trim().toLowerCase();
    let found = "";
    if (q.length >= 2) {
      const hits = [];
      for (const g of SET_GROUPS) for (const part of secs[g[0]]) {
        const text = stripTags(part), i = text.toLowerCase().indexOf(q);
        if (i < 0) continue;
        const h = stripTags((part.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [])[1] || g[1]);
        hits.push(`<button class="setrow" data-action="setgroup" data-v="${g[0]}"><span class="grow"><b>${A.esc(h)}</b><small>${A.esc(g[1])} · …${A.esc(text.slice(Math.max(0, i - 30), i + 60))}…</small></span>${A.icon("chev")}</button>`);
      }
      found = hits.length ? `<div class="setlist">${hits.join("")}</div>` : `<p class="muted">No setting matches “${A.esc(A.ui.setQ)}”.</p>`;
    }
    let cur = A.ui.setGroup || "";
    if (wide && !cur && !found) cur = SET_GROUPS[0][0];
    const nav = `<input type="search" class="setsearch" id="setQ" placeholder="Find a setting (e.g. Steam, backup, Gemini)" value="${A.esc(A.ui.setQ || "")}" data-input="setq" autocomplete="off">
      ${found || `<div class="setlist">${SET_GROUPS.map(g => `<button class="setrow" data-action="setgroup" data-v="${g[0]}" ${cur === g[0] ? 'aria-current="true"' : ""}><span class="seticon">${A.icon(g[2])}</span><span class="grow"><b>${A.esc(g[1])}</b><small>${A.esc(g[3])}</small></span>${A.icon("chev")}</button>`).join("")}</div>`}
      <div style="text-align:center;margin-top:14px"><button class="btn quiet small" data-action="setgroup" data-v="*" ${cur === "*" ? 'aria-pressed="true"' : ""}>Show every setting on one page</button></div>
      <p class="small muted" style="text-align:center;margin-top:10px">Saga ${A.VERSION}${A.Native.native ? "" : " (browser preview)"}</p>`;
    let body = "";
    if (cur === "*") body = back + SET_GROUPS.map(g => `<div class="kicker" style="margin:22px 0 4px">${A.esc(g[1])}</div>${secs[g[0]].join("")}${g[0] === "alerts" ? widgetHelp() : ""}`).join("");
    else { const grp = cur && SET_GROUPS.find(g => g[0] === cur); if (grp) body = `${back}<h2 class="sethead">${A.esc(grp[1])}</h2>${secs[grp[0]].join("")}${grp[0] === "alerts" ? widgetHelp() : ""}`; }
    if (!wide) return `<div class="setpage">${body || nav}</div>`;
    return `<div class="setpage two"><aside class="setnav">${nav}</aside><div class="setbody">${body || (found ? `<p class="muted">Pick a result on the left.</p>` : "")}</div></div>`;
  }


  // ============================================================ 4.0: across tabs, backups, Trakt, watch order
  const SH = BantaShell.shared;
  const feat = k => BantaShell.feature(k);
  const FEATURES = [
    ["games", "Games", "The Games section in the bar at the bottom"],
    ["books", "Books", "The Books section in the bar at the bottom"],
    ["dw", "Doctor Who timeline", "The fixed Doctor Who timeline (off until you switch it on)"],
    ["music", "Music", "The Music section: your listening from Last.fm and Spotify"],
    ["bookPrices", "Book price alerts", "Ebook prices and alerts for books you want to read"],
    ["gemini", "AI tools (Gemini)", "Off until you switch it on. Multiverse grouping, canon search, verification and news through the Gemini app or your API key, in every tab"],
    ["vpn", "Worldwide streaming (VPN)", "Where a title streams in other countries, and the VPN badge"],
    ["streamAlerts", "Streaming alerts", "Notify when something you're missing arrives on one of your services"],
    ["priceAlerts", "Game price alerts", "Notify when a game you want hits your target price or a big discount"],
    ["subs", "Game subscriptions", "Subscription tags and the subscription check in the Games tab"],
    ["trakt", "Mark on Trakt", "Buttons to mark watched or add to your watchlist on Trakt"],
    ["widget", "Home-screen widget", "Keep the widget's Up next list updated"],
  ];
  // index files the Games and Doctor Who tabs publish; re-read only when they change
  const xrow = (app, id, tab, title, sub, tag) => `<div class="item" data-action="xopen" data-app="${app}" data-id="${A.esc(id)}" data-tabid="${A.esc(tab || "")}">
      <span class="xic ${app}">${A.icon(app === "games" ? "pad" : app === "books" ? "book" : "box")}</span>
      <div class="grow"><div class="row"><b class="grow ell">${A.esc(title)}</b>${tag ? `<span class="pbadge">${A.esc(tag)}</span>` : ""}</div><div class="small muted ell">${sub}</div></div>${A.icon("chev")}</div>`;

    return { SET_ANCHOR, renderSettings, SH, feat, FEATURES, xrow };
  };
})(typeof window !== "undefined" ? window : this);
