// Regression pins for chrome alignment, landmarks, focus rings, touch targets and axe.
// Needs a running build: `npm run build && npx vite preview --port 4789 --strictPort`, then `npm run e2e`.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT || "/opt/npm-tools/node_modules/playwright/index.js");
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = process.env.BASE_URL || "http://localhost:4789/";
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined });
let failed = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${name}${extra ? " — " + extra : ""}`); if (!ok) failed++; };
const open = async (path, opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block", ...opts });
  const page = await ctx.newPage();
  await page.route("**cloudflareinsights**", (r) => r.abort());
  await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("body");
  await page.waitForTimeout(path.startsWith("#") ? 3500 : 600);
  return { ctx, page };
};
const PAGES = ["#college", "#retirement", "about/", "legal/", "529-tax-deduction/", "529-tax-deduction/texas/", "early-retirement-rule-of-55/"];

{ // 1. The header sits on the same edges on every page type.
  const edges = [];
  for (const p of PAGES) {
    const { ctx, page } = await open(p);
    edges.push([p, await page.evaluate(() => {
      const brand = document.querySelector("a.brand, .brand-link, header a[href='/']");
      const nav = [...document.querySelectorAll("header a, header button")].filter((e) => e.offsetParent);
      return { l: Math.round(brand.getBoundingClientRect().left), r: Math.round(Math.max(...nav.map((e) => e.getBoundingClientRect().right))) };
    })]);
    await ctx.close();
  }
  const same = edges.every(([, e]) => e.l === edges[0][1].l && e.r === edges[0][1].r);
  check("header left/right edges are identical on every page type at 1280", same, same ? "" : JSON.stringify(edges));
}

{ // 2. Landmarks: one main, a header, every visible region named.
  for (const p of ["#college", "#retirement", "about/", "legal/"]) {
    const { ctx, page } = await open(p);
    const r = await page.evaluate(() => ({
      mains: document.querySelectorAll("main, [role=main]").length,
      banner: document.querySelectorAll("header, [role=banner]").length,
      unnamed: [...document.querySelectorAll("[role=region]")].filter((e) => e.offsetParent && !e.getAttribute("aria-label") && !e.getAttribute("aria-labelledby")).length,
    }));
    check(`landmarks on ${p}: one main, a header, no unnamed regions`, r.mains === 1 && r.banner >= 1 && r.unnamed === 0, JSON.stringify(r));
    await ctx.close();
  }
}

{ // 3. Focus ring: every text field shows a ring (the currency box draws it on its wrapper).
  for (const p of ["#college", "#retirement"]) {
    const { ctx, page } = await open(p);
    const bad = [];
    const fields = (await page.$$("input[type=text], select")).slice(0, 12);
    let n = 0;
    for (const f of fields) {
      if (!(await f.isVisible())) continue;
      n++;
      await f.focus();
      const ring = await f.evaluate((e) => { const ok = (el) => { const c = getComputedStyle(el); return c.outlineStyle !== "none" && parseFloat(c.outlineWidth) >= 2; }; return ok(e) || ok(e.parentElement); });
      if (!ring) bad.push(await f.getAttribute("aria-label"));
    }
    check(`focus ring visible on ${n} fields on ${p}`, n > 0 && bad.length === 0, bad.join(", "));
    await ctx.close();
  }
}

{ // 4. Touch: every visible control is at least 44px in both directions on a coarse pointer.
  for (const p of ["#college", "#retirement", "about/", "legal/"]) {
    const { ctx, page } = await open(p, { ...devices["Pixel 7"], serviceWorkers: "block" });
    const small = await page.evaluate(() => [...document.querySelectorAll("a[href], button, select, input:not([type=hidden]):not([type=range]), summary, [role=tab], [role=radio], [role=switch]")]
      .filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && !e.closest("[hidden], .print-report, .sr-only"); })
      .map((e) => { const r = (e.closest(".u-ui-11") || e).getBoundingClientRect(); return { n: (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })
      .filter((x) => x.h < 44 || x.w < 44));
    // Sliders are checked separately below: their target is the thumb, held to WCAG 2.5.8 (24px) with a 28px design size.
    check(`touch targets >= 44px on ${p} (Pixel 7, sliders excluded)`, small.length === 0, small.slice(0, 6).map((x) => `${x.n} ${x.w}x${x.h}`).join("; "));
    await ctx.close();
  }
}

{ // 4b. Sliders on touch: 28px thumb and 28px box, and the number input in the conditional state-rate field.
  for (const p of ["#college", "#retirement"]) {
    const { ctx, page } = await open(p, { ...devices["Pixel 7"], serviceWorkers: "block" });
    // Chromium does not return a pseudo-element's style from getComputedStyle, so read the thumb width from the active stylesheet rules (the last matching one wins).
    const thumbPx = await page.evaluate(() => {
      let w = null, h = null;
      const walk = (rules) => { for (const r of rules) { if (r.media) { if (matchMedia(r.media.mediaText).matches) walk(r.cssRules); } else if (r.selectorText && r.selectorText.includes("::-webkit-slider-thumb") && (r.style.width || r.style.height)) { if (r.style.width) w = parseFloat(r.style.width); if (r.style.height) h = parseFloat(r.style.height); } } };
      for (const s of document.styleSheets) { try { walk(s.cssRules); } catch {} }
      return { w, h };
    });
    const r = await page.evaluate((thumb) => [...document.querySelectorAll("input[type=range]")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => {
      const b = e.getBoundingClientRect();
      return { n: (e.getAttribute("aria-label") || "").slice(0, 28), thumb: Math.min(thumb.w ?? 0, thumb.h ?? 0), h: Math.round(b.height) };
    }), thumbPx);
    const bad = r.filter((x) => !(x.thumb >= 28) || x.h < 28);
    check(`sliders on ${p}: ${r.length} found, each has a >=28px thumb and box`, r.length > 0 && bad.length === 0, bad.slice(0, 4).map((x) => `${x.n} thumb ${x.thumb} box ${x.h}`).join("; "));
    await ctx.close();
  }
  // The Ohio route preloads a deduction state, which shows the state tax rate (a number input) under the college assumptions.
  const { ctx, page } = await open("529-tax-deduction/ohio/", { ...devices["Pixel 7"], serviceWorkers: "block" });
  await page.waitForSelector("input[type=number]", { state: "visible", timeout: 15000 }).catch(() => {});
  const rate = await page.evaluate(() => { const e = document.querySelector("input[type=number]"); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width) }; });
  check("state tax rate number input is >= 44px tall and >= 80px wide on touch", rate !== null && rate.h >= 44 && rate.w >= 80, JSON.stringify(rate));
  await ctx.close();
}

{ // 4c. A tap on a typed number (including its dashed underline) must reach the number, not the slider under it.
  const { ctx, page } = await open("#retirement", { ...devices["Pixel 7"], serviceWorkers: "block" });
  await page.addStyleTag({ content: "html{scroll-behavior:auto !important}" });
  const n = await page.evaluate(() => [...document.querySelectorAll(".num-edit, .u-ui-11")].filter((x) => x.getBoundingClientRect().width > 0).length);
  const stolen = [];
  for (let i = 0; i < n; i++) {
    const hit = await page.evaluate((i) => {
      const e = [...document.querySelectorAll(".num-edit, .u-ui-11")].filter((x) => x.getBoundingClientRect().width > 0)[i];
      e.scrollIntoView({ block: "center", behavior: "instant" });
      const r = e.getBoundingClientRect();
      return [0.03, 0.2, 0.5, 0.8, 0.97].map((f) => { const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * f); return el && (el === e || e.contains(el)); });
    }, i);
    if (hit.some((x) => !x)) stolen.push(i);
  }
  check(`typed numbers and currency boxes keep their whole tap box (${n} checked on #retirement)`, n > 0 && stolen.length === 0, "covered: " + stolen.join(","));
  await ctx.close();
}

{ // 5. axe: zero violations in both themes at desktop and phone width.
  let total = 0; const seen = [];
  for (const p of PAGES) for (const scheme of ["light", "dark"]) for (const w of [1280, 390]) {
    const { ctx, page } = await open(p, { colorScheme: scheme, viewport: { width: w, height: 900 } });
    await page.evaluate(AXE);
    const v = await page.evaluate(async () => (await axe.run(document, { resultTypes: ["violations"] })).violations.map((x) => `${x.id}x${x.nodes.length}`));
    if (v.length) { total += v.length; seen.push(`${p} ${scheme} ${w}: ${v.join(",")}`); }
    await ctx.close();
  }
  check("axe: no violations across 6 pages x light/dark x 1280/390", total === 0, seen.slice(0, 4).join(" | "));
}

await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
