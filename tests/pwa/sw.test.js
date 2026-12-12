// Runs public/sw.js inside a fake service-worker scope and checks each caching rule.
import { readFileSync } from "node:fs";
import { describe, it, expect, beforeEach } from "vitest";

const SRC = readFileSync("public/sw.js", "utf8");
const ORIGIN = "https://fundlysavings.com";

function boot({ online = true, pages = {} } = {}) {
  const handlers = {};
  const stores = new Map(); // cache name -> Map(url -> Response)
  const store = (n) => { if (!stores.has(n)) stores.set(n, new Map()); return stores.get(n); };
  const key = (r) => (typeof r === "string" ? new URL(r, ORIGIN).href : r.url);
  const caches = {
    open: async (n) => ({ add: async (u) => { if (!(u in pages)) throw new Error("404"); store(n).set(key(u), new Response(pages[u].body, pages[u])); },
                          put: async (r, res) => { store(n).set(key(r), res); } }),
    match: async (r) => { for (const s of stores.values()) if (s.has(key(r))) return s.get(key(r)).clone(); return undefined; },
    keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n),
  };
  const net = [];
  const fetchFn = async (req) => {
    net.push(req.url);
    if (!online) throw new Error("offline");
    const p = new URL(req.url).pathname;
    const spec = pages[p] || { status: 404, body: "nope" };
    const res = new Response(spec.body, { status: spec.status || 200 });
    Object.defineProperty(res, "type", { value: "basic" }); // what a real same-origin fetch returns
    return res;
  };
  const self = { addEventListener: (t, f) => (handlers[t] = f), location: new URL(ORIGIN), skipWaiting: async () => {}, clients: { claim: async () => {} } };
  new Function("self", "caches", "fetch", "URL", SRC)(self, caches, fetchFn, URL);
  const run = async (name, ev) => { const waits = []; ev.waitUntil = (p) => waits.push(p); await handlers[name](ev); await Promise.all(waits); return ev; };
  const fire = async (url, mode = "same-origin", method = "GET") => {
    let resp; const ev = { request: { url, method, mode }, respondWith: (p) => (resp = p) };
    await run("fetch", ev);
    return resp ? await resp : undefined;
  };
  return { run, fire, stores, net, handlers, setOnline: (v) => (online = v) };
}
const pages = { "/": { body: "home" }, "/index.html": { body: "shell" }, "/assets/app-abc.js": { body: "js" }, "/og.png": { body: "img" }, "/manifest.webmanifest": { body: "m" } };

describe("service worker", () => {
  let w;
  beforeEach(() => { w = boot({ pages }); });

  it("installs a best-effort shell and tolerates a missing optional asset", async () => {
    await w.run("install", {});
    const cached = [...[...w.stores.values()][0].keys()];
    expect(cached).toContain(ORIGIN + "/index.html");
    expect(w.stores.has("fundly-v4")).toBe(true);
  });

  it("drops old caches on activate", async () => {
    w.stores.set("fundly-v1", new Map());
    await w.run("activate", {});
    expect([...w.stores.keys()]).not.toContain("fundly-v1");
  });

  it("ignores non-GET and cross-origin requests", async () => {
    expect(await w.fire(ORIGIN + "/x", "same-origin", "POST")).toBeUndefined();
    expect(await w.fire("https://static.cloudflareinsights.com/beacon.min.js")).toBeUndefined();
  });

  it("navigations are network-first and cache the page only when ok", async () => {
    const res = await w.fire(ORIGIN + "/", "navigate");
    expect(await res.text()).toBe("home");
    await new Promise((r) => setTimeout(r, 0));
    expect(w.stores.get("fundly-v4").get(ORIGIN + "/index.html")).toBeDefined();
  });

  it("does not cache an error page as the offline shell", async () => {
    const bad = boot({ pages: { ...pages, "/gone": { status: 500, body: "boom" } } });
    await bad.run("install", {});
    await bad.fire(ORIGIN + "/gone", "navigate");
    await new Promise((r) => setTimeout(r, 0));
    bad.setOnline(false);
    expect(await (await bad.fire(ORIGIN + "/", "navigate")).text()).toBe("shell");
  });

  it("serves the cached shell when offline", async () => {
    await w.run("install", {});
    w.setOnline(false);
    expect(await (await w.fire(ORIGIN + "/", "navigate")).text()).toBe("shell");
  });

  it("hashed assets are cache-first (second load never hits the network)", async () => {
    await w.fire(ORIGIN + "/assets/app-abc.js");
    await new Promise((r) => setTimeout(r, 0));
    const before = w.net.length;
    expect(await (await w.fire(ORIGIN + "/assets/app-abc.js")).text()).toBe("js");
    expect(w.net.length).toBe(before);
  });

  it("other files answer from cache at once and refresh in the background", async () => {
    await w.fire(ORIGIN + "/og.png");                       // first visit: network, then stored
    await new Promise((r) => setTimeout(r, 0));
    pages["/og.png"].body = "img2";                          // the file changes on the server
    const again = await w.fire(ORIGIN + "/og.png");
    expect(await again.text()).toBe("img");                  // answered from cache (stale)
    await new Promise((r) => setTimeout(r, 0));
    expect(await (await w.fire(ORIGIN + "/og.png")).text()).toBe("img2"); // refreshed by the previous request
    pages["/og.png"].body = "img";
  });

  it("only stores same-origin ok responses", async () => {
    const r = await w.fire(ORIGIN + "/missing.png");
    expect(r.status).toBe(404);
    await new Promise((x) => setTimeout(x, 0));
    expect([...w.stores.values()].some((s) => s.has(ORIGIN + "/missing.png"))).toBe(false);
  });
});
