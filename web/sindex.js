// @ts-check
/* 0.9.4: one read-only index across everything you keep: films and series (IMDb, TMDB, MyAnimeList, title), games
   (Steam, title, franchise), books (ISBN-13 and -10, title, series) and your shelf (barcode, what each disc is).
   Built when first asked for and again only after something changed (the app's change counter or a store's size),
   so the screens that look things up across stores (the release radar, Tonight's shelf badges, the shelf's links)
   share one pass instead of each walking every store. Nothing here writes. */
(function (root) {
  "use strict";
  const norm = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  /** @type {any} */
  let ix = null, sig = "", at = 0;
  const A = () => root.__app;
  function signature() {
    const a = A(); if (!a) return "";
    const n = x => (x ? x.length : 0);
    const shelf = (() => { try { return root.SagaShelf ? root.SagaShelf.list().length : 0; } catch (e) { return 0; } })();
    return [a.dataVer || 0, n(a.lib && a.lib.all ? a.lib.all() : null), n(a.games && a.games.games), n(a.books && a.books.books), shelf].join("|");
  }
  function build() {
    const a = A();
    const x = { imdb: new Map(), tmdb: new Map(), mal: new Map(), libTitle: new Map(), steam: new Map(), gameTitle: new Map(), franchise: new Map(), isbn: new Map(), bookTitle: new Map(), series: new Map(), ean: new Map(), shelfOf: new Map() };
    const first = (m, k, v) => { if (k && !m.has(k)) m.set(k, v); };
    for (const it of (a.lib && a.lib.all ? a.lib.all() : [])) { first(x.imdb, it.imdb, it); first(x.tmdb, it.tmdb ? `${it.type}:${it.tmdb}` : "", it); first(x.mal, it.mal, it); first(x.libTitle, norm(it.title), it); }
    for (const g of (a.games && a.games.games ? a.games.games : [])) { if (g.hidden) continue; first(x.steam, g.steam ? +g.steam : 0, g); first(x.gameTitle, norm(g.title), g); first(x.franchise, norm(g.franchise || g.multiverse), g); }
    for (const b of (a.books && a.books.books ? a.books.books : [])) { first(x.isbn, b.isbn13, b); first(x.isbn, b.isbn10, b); first(x.bookTitle, norm(b.title), b); first(x.series, norm(b.series), b); }
    try { for (const e of (root.SagaShelf ? root.SagaShelf.list() : [])) { first(x.ean, e.ean, e); const id = e.ref && (e.ref.lib || e.ref.game); if (id) { const l = x.shelfOf.get(id) || []; l.push(e); x.shelfOf.set(id, l); } } } catch (e) { /* no shelf */ }
    return x;
  }
  // the index, rebuilt only when something changed (or, as a safety net, once a minute)
  function get() {
    const s = signature(), now = Date.now();
    if (!ix || s !== sig || now - at > 60000) { ix = build(); sig = s; at = now; }
    return ix;
  }
  const API = {
    norm, get, invalidate: () => { ix = null; },
    film: (imdb, title) => { const i = get(); return (imdb && i.imdb.get(imdb)) || (!imdb && title ? i.libTitle.get(norm(title)) : null) || null; },
    game: (steam, title) => { const i = get(); return (steam && i.steam.get(+steam)) || (title ? i.gameTitle.get(norm(title)) || i.franchise.get(norm(title)) : null) || null; },
    book: (isbn, title) => { const i = get(); return (isbn && i.isbn.get(isbn)) || (title ? i.bookTitle.get(norm(title)) || i.series.get(norm(title)) : null) || null; },
    shelfOf: id => (get().shelfOf.get(id) || []),
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.SagaIndex = API;
})(typeof window !== "undefined" ? window : globalThis);
