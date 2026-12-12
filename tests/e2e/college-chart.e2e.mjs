// Real-browser check that the college chart's y-scale covers every curve (e.g. a −5% return with a large
// starting balance peaks at the start, not at 18): no curve may rise above the highest labelled tick or leave
// the plot area. Single-child, multi-child and focused views, with no console errors.
// Needs a running build: `npm run build && npx vite preview --port 4789 --strictPort`, then `npm run e2e`.
// Uses the Playwright install named by PLAYWRIGHT (default: the sandbox's global copy).
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || "/opt/npm-tools/node_modules/playwright/index.js");
const BASE = process.env.BASE_URL || "http://localhost:4789/";

const kid = (o) => ({ name: "", age: 5, start: 200000, monthly: 100, lock: false, goalOverride: null, ...o });
const link = (c, r, d = false) => "#p=" + Buffer.from(JSON.stringify({ c, s: "In-state public", r, i: 2.5, d, a: 0 })).toString("base64");
const cases = [
  ["negative, one child", link([kid({})], -5), null],
  ["negative, two children", link([kid({}), kid({ age: 10, start: 5000 })], -5), null],
  ["negative, focused child", link([kid({}), kid({ age: 10, start: 5000 })], -5), "Child 1"],
  ["negative, Today's $", link([kid({ age: 2 })], -5, true), null],
  ["default plan", "", null],
  ["default plan, focused", "", "Child 2"],
];

const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined });
let failed = 0;
for (const [name, hash, focus] of cases) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, serviceWorkers: "block" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.route("**cloudflareinsights**", (r) => r.abort());
  await page.goto(BASE + hash, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".recharts-area-curve");
  if (focus) await page.getByRole("tab", { name: focus }).click();
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const svg = document.querySelector(".chart-wrap svg");
    const clip = svg.querySelector("clipPath rect");
    const top = +clip.getAttribute("y"), bottom = top + +clip.getAttribute("height");
    const curves = [...svg.querySelectorAll(".recharts-area-curve")].map((p) => p.getBBox()).filter((b) => b.height || b.width);
    const ticks = [...svg.querySelectorAll(".recharts-yAxis .recharts-cartesian-axis-tick-value")].map((t) => +t.getAttribute("y"));
    return { top, bottom, topTick: Math.min(...ticks), curves: curves.map((b) => [b.y, b.y + b.height]), n: curves.length };
  });
  const bad = out.curves.filter(([y0, y1]) => y0 < out.top - 1 || y1 > out.bottom + 1 || y0 < out.topTick - 1);
  const ok = out.n > 0 && !bad.length && !errors.length;
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${out.n} curves, top tick at ${out.topTick.toFixed(0)}px${bad.length ? `; outside: ${JSON.stringify(bad)}` : ""}${errors.length ? `; errors: ${errors.join(" | ")}` : ""}`);
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
