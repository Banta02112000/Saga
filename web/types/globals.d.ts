// 0.9.1: what the type check (tsc --noEmit, in CI) needs to know about the page. The app has no build step: these files
// are read by the checker only. The browser is typed loosely on purpose: the check is there to catch unknown names, typos
// in property and function names of Saga's own modules, and calls with the wrong number of arguments.
declare var window: any, document: any, navigator: any, localStorage: any, location: any, history: any, screen: any;
declare var Saga: any, Kit: any, BarcodeDetector: any, Image: any, Blob: any, URL: any, Worker: any, FileReader: any, TextEncoder: any, TextDecoder: any;
declare var requestAnimationFrame: any, cancelAnimationFrame: any, getComputedStyle: any, matchMedia: any, performance: any, crypto: any, fetch: any, alert: any;
declare function setTimeout(f: any, ms?: number, ...a: any[]): any;
declare function clearTimeout(t: any): void;
declare function setInterval(f: any, ms?: number, ...a: any[]): any;
declare function clearInterval(t: any): void;
declare function atob(s: string): string;
declare function btoa(s: string): string;
declare var console: any;
declare var module: any;
declare var globalThis: any;
