// 0.9.4: the website's caches. /api/fetch answers JustWatch and blu-ray.com from the Pi's copy (12 hours, and a stale
// copy when the site doesn't answer) and refuses every other site; /api/img refuses hosts that aren't image hosts and
// serves a cached poster. A real server process on a free port with a temporary data folder. Run: node test_103.js
const { spawn } = require("child_process"), fs = require("fs"), os = require("os"), path = require("path"), http = require("http"), crypto = require("crypto");
const ok = (c, m) => { if (!c) { console.error("FAIL " + m); process.exit(1); } console.log("ok  " + m); };
const sha = t => crypto.createHash("sha256").update(t || "").digest("hex");
const req = (port, method, p, body) => new Promise(res => { const r = http.request({ host: "127.0.0.1", port, method, path: p, headers: body ? { "Content-Type": "application/json" } : {} }, x => { const b = []; x.on("data", d => b.push(d)); x.on("end", () => res({ status: x.statusCode, type: x.headers["content-type"], body: Buffer.concat(b) })); }); r.on("error", () => res({ status: 0, body: Buffer.alloc(0) })); if (body) r.write(JSON.stringify(body)); r.end(); });
(async () => {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), "saga103-")), port = 18000 + Math.floor(Math.random() * 900);
  const srv = spawn(process.execPath, [path.join(__dirname, "../site/server.js")], { env: Object.assign({}, process.env, { SAGA_DATA: data, SAGA_WEB: __dirname, SAGA_PORT: String(port) }), stdio: "ignore" });
  try {
    for (let i = 0; i < 50; i++) { const r = await req(port, "GET", "/api/health"); if (r.status === 200) break; await new Promise(r => setTimeout(r, 100)); }
    // a fresh copy in the cache: answered from it, without asking the site
    const url = "https://apis.justwatch.com/graphql", body = '{"query":"x"}', key = sha("POST " + url + " " + body);
    fs.mkdirSync(path.join(data, "fetch-cache"), { recursive: true });
    fs.writeFileSync(path.join(data, "fetch-cache", key + ".json"), JSON.stringify({ status: 200, body: '{"data":{"popularTitles":{"edges":[]}}}', at: Date.now() - 3600e3 }));
    let r = await req(port, "POST", "/api/fetch", { url, method: "POST", body }); let j = JSON.parse(r.body.toString() || "{}");
    ok(r.status === 200 && j.cached && j.status === 200 && /popularTitles/.test(j.body), "JustWatch: an answer from the last 12 hours comes from the Pi's copy");
    // an old copy, and the site can't be reached (no network here): the old copy, marked stale
    // (an address that answers 404 where there's a network, and nothing here: either way not a good answer)
    const u404 = "https://apis.justwatch.com/__saga_test_not_a_page", k404 = sha("GET " + u404 + " ");
    fs.writeFileSync(path.join(data, "fetch-cache", k404 + ".json"), JSON.stringify({ status: 200, body: "old", at: Date.now() - 48 * 3600e3 }));
    r = await req(port, "POST", "/api/fetch", { url: u404, method: "GET" }); j = JSON.parse(r.body.toString() || "{}");
    ok(j.cached && j.stale && j.body === "old", "the site doesn't answer: the Pi's older copy, marked stale");
    r = await req(port, "POST", "/api/fetch", { url: "https://example.org/x", method: "GET" });
    ok(r.status === 403, "any other site: refused");
    r = await req(port, "POST", "/api/fetch", { url: "http://www.blu-ray.com/search/", method: "GET" });
    ok(r.status === 403, "plain http: refused");
    // posters
    r = await req(port, "GET", "/api/img?u=" + encodeURIComponent("https://example.org/a.jpg"));
    ok(r.status === 403, "an address that isn't an image host: refused");
    const img = "https://image.tmdb.org/t/p/w342/abc.jpg", ik = sha(img);
    fs.mkdirSync(path.join(data, "img-cache"), { recursive: true }); fs.writeFileSync(path.join(data, "img-cache", ik + ".webp"), Buffer.from("RIFF0000WEBP"));
    r = await req(port, "GET", "/api/img?u=" + encodeURIComponent(img));
    ok(r.status === 200 && r.type === "image/webp" && r.body.toString() === "RIFF0000WEBP", "a cached poster is served from the Pi, as WebP");
    console.log("ALL OK");
  } finally { srv.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
