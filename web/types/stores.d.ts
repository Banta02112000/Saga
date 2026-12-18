// 0.9.1: the shapes of Saga's stores and of the phone bridge, for the type check (tsc --noEmit) and for whoever reads
// the code. AndroidBridge is generated from Bridge.java's @JavascriptInterface methods by hand-run script; keep in step.
export {};
declare global {
  /** java/com/banta/canonsync/Bridge.java, as window.Android (web-shim.js stands in for it on the website) */
  interface AndroidBridge {
  secretsLoad(): string;
  secretsSave(text: string): boolean;
  bufAdd(key: string, part: string): void;
  bufDrop(key: string): void;
  saveBuf(name: string, key: string): boolean;
  appendLater(name: string, text: string): boolean;
  writeUriBuf(id: string, uri: string, key: string): void;
  saveLater(name: string, text: string): boolean;
  ownStamp(name: string): string;
  load(name: string): string;
  stamp(name: string): string;
  save(name: string, text: string): boolean;
  otaInfo(): string;
  otaOk(): void;
  otaReset(): void;
  otaInstall(id: string, bundleUrl: string, sigUrl: string): void;
  http(id: string, method: string, url: string, headers: string, body: string): void;
  takeBody(id: string): string;
  takeBodyPart(id: string, start: number, end: number): string;
  take(id: string): string;
  takeLength(id: string): number;
  takePart(id: string, start: number, end: number): string;
  saveAs(id: string, filename: string, text: string): void;
  pickBackupFile(filename: string): void;
  writeUri(uri: string, text: string): boolean;
  setBars(color: string, light: boolean): void;
  takeShared(): string;
  notifyAction(id: number, title: string, text: string, tab: string, label: string, payload: string): void;
  pick(id: string, multiple: boolean): void;
  pickSkip(id: string, multiple: boolean, skip: string): void;
  browse(id: string, url: string, probe: string, timeoutMs: number): void;
  cancelBrowse(id: string): void;
  watchScreen(on: boolean): void;
  screenReport(): string;
  openInApp(url: string): void;
  openUrl(url: string): void;
  copy(text: string): void;
  paste(): string;
  sha256url(s: string): string;
  linkScheme(): string;
  takeOauth(): string;
  randomUrl(n: number): string;
  version(): string;
  notify(id: number, title: string, text: string, tab: string): void;
  openClassic(app: string): void;
  openApp(app: string): void;
  status(title: string, text: string, pct: number, ongoing: boolean): void;
  clearStatus(): void;
  setBackground(on: boolean, hours: number): boolean;
  setNight(on: boolean): boolean;
  requestNotifications(): void;
  isBackground(): boolean;
  done(report: string): void;
  }
  /** library.json: films and series */
  interface LibItem {
    id: string; type: "movie" | "show"; title: string; year?: number; imdb?: string; tmdb?: number; mal?: number;
    status: "watchlist" | "watching" | "watched" | "dropped" | "paused"; rating?: number; runtime?: number; poster?: string; added?: number;
    /** watched episodes, "season:episode" → date */ eps?: Record<string, string>;
    /** episode list: [season, episode, airdate, name, minutes] */ epl?: [number, number, string, string, number?][];
    watches?: (string | number)[]; notes?: string;
  }
  /** games.json */
  interface Game {
    id: string; title: string; date?: string; platform?: string; status: string; rating?: number; hours?: number; steam?: number;
    franchise?: string; multiverse?: string; owned?: string; next?: boolean; story?: boolean | null;
    sessions?: { d: string; mins: number; note?: string }[]; plays: { d: string }[]; versions?: { title: string; kind?: string; date?: string; status?: string }[];
  }
  /** books.json */
  interface Book {
    id: string; title: string; authors: string[]; pages?: number; currentPage?: number; status: "want" | "reading" | "read" | "dropped";
    isbn13?: string; isbn10?: string; cover?: string; started?: number; finished?: number;
    /** progress entries: time and page */ log?: { t: number; p: number }[];
  }
  /** an entry of the shelf (canonsync.json settings, key "shelf") */
  interface ShelfEntry { id: string; at: number; title: string; fmt: string; year?: number | null; edition?: string; ean?: string; kind: "film" | "show" | "game"; ref?: { lib?: string; game?: string } | null; k4?: string }
  /** one dated event of the Diary (activity.js build) */
  interface ActivityEvent { d: string; kind: string; key?: string; id?: string; app?: string; mins?: number; hours?: number; pages?: number; bulk?: boolean }
}
