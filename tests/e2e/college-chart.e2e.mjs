// Real-browser check that the college chart's y-scale covers every curve (e.g. a −5% return with a large
// starting balance peaks at the start, not at 18): no curve may rise above the highest labelled tick or leave
// the plot area. Single-child, multi-child and focused views, with no console errors.
// Needs a running build: `npm run build && npx vite preview --port 4789 --strictPort`, then `npm run e2e`.
// Uses the Playwright install named by PLAYWRIGHT (default: the sandbox's global copy).
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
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
// On-chart labels (goal names, crossing ages) never print over each other; in-page jumps don't animate with reduced motion.
const near = [3, 5, 7, 9].map((age, i) => kid({ age, start: 2000, monthly: 300, goalOverride: 40000 - i * 1000 }));
const locked = [4, 5, 6, 8].map((age, i) => kid({ age, start: 2000, monthly: 300, lock: i === 0 }));
for (const [name, c] of [["near-equal goals", near], ["locked first child", locked]]) {
  for (const [width, height] of [[1280, 900], [390, 844], [320, 700]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, serviceWorkers: "block", reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.route("**cloudflareinsights**", (r) => r.abort());
    await page.goto(BASE + link(c, 7), { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".recharts-area-curve");
    await page.waitForTimeout(500);
    const out = await page.evaluate(() => {
      const t = [...document.querySelectorAll(".chart-wrap svg text")].filter((e) => /goal$|^✓ age/i.test(e.textContent)).map((e) => ({ s: e.textContent, b: e.getBBox() }));
      const hit = [];
      t.forEach((a, i) => t.slice(i + 1).forEach((z) => {
        const w = Math.min(a.b.x + a.b.width, z.b.x + z.b.width) - Math.max(a.b.x, z.b.x), h = Math.min(a.b.y + a.b.height, z.b.y + z.b.height) - Math.max(a.b.y, z.b.y);
        if (w > 1 && h > 3) hit.push(`${a.s} / ${z.s}`);
      }));
      return { n: t.length, hit };
    });
    const ok = out.n >= 4 && !out.hit.length;
    if (!ok) failed++;
    console.log(`${ok ? "ok  " : "FAIL"} ${name} at ${width}px: ${out.n} chart labels${out.hit.length ? `; overlapping: ${out.hit.join(", ")}` : ""}`);
    if (width === 1280) {
      const [first, last] = await page.evaluate(() => { document.querySelector('a[href="#how"]').click(); const a = scrollY; return new Promise((done) => setTimeout(() => done([a, scrollY]), 600)); });
      const jumped = first > 0 && first === last;
      if (!jumped) failed++;
      console.log(`${jumped ? "ok  " : "FAIL"} reduced motion: "How it works" jumps at once (${first} then ${last})`);
    }
    await ctx.close();
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
