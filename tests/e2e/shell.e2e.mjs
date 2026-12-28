// Real-browser checks of the app shell and retirement controls that unit tests can't see.
// Needs a running build: `npm run build && npx vite preview --port 4789 --strictPort`, then `npm run e2e`.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const BASE = process.env.BASE_URL || "http://localhost:4789/";
const rlink = (plan) => "#r=" + Buffer.from(JSON.stringify({ p: plan, d: 1 })).toString("base64");

const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined });
let failed = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${name}${extra ? " — " + extra : ""}`); if (!ok) failed++; };
const open = async (w = 1280, opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block", ...opts });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.route("**cloudflareinsights**", (r) => r.abort());
  return page;
};

{ // Arrow-key goal switching keeps focus even when the retirement chunk loads slowly.
  const page = await open();
  await page.route(/Retirement[^/]*\.js/, async (r) => { await new Promise((x) => setTimeout(x, 700)); r.continue(); });
  await page.goto(BASE + "#college", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  await page.focus('.goal-grid [role="radio"][aria-checked="true"]');
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(3000);
  check("goal switch by arrow key keeps focus on the picker (slow chunk)", await page.evaluate(() => !!document.activeElement?.closest?.(".goal-grid")));
  check("  no console errors", page.errors.length === 0, page.errors.join("; "));
}
{ // A plan link pasted into a tab already showing that planner loads it.
  const page = await open();
  await page.goto(BASE + "#college", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  const ONE = '[aria-label="1 child"], button:text-is("1")', THREE = '[aria-label="3 children"], button:text-is("3")';
  await page.click(ONE);
  await page.waitForTimeout(500);
  const one = await page.evaluate(() => location.hash);
  await page.click(THREE);
  await page.waitForTimeout(500);
  await page.evaluate((h) => { location.hash = h; }, one);
  await page.waitForTimeout(800);
  check("pasting a plan link into the open planner loads it", (await page.getAttribute(ONE, "aria-pressed")) === "true");
}
{ // The top nav stays on one row at phone width with a mouse/pen pointer.
  const page = await open(390);
  await page.goto(BASE + "#retirement", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const h = await page.evaluate(() => document.querySelector("nav.tapnav").getBoundingClientRect().height);
  check("top nav is one row at 390px", h < 60, `${Math.round(h)}px`);
}
{ // A lock whose answer can't be reached is cleared, so it can't re-engage when spending comes back down.
  const page = await open();
  await page.goto(BASE + rlink({ spend: 250000, people: [{ lock: true }] }), { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(7000);
  const lock = await page.evaluate(() => JSON.parse(atob(location.hash.slice(3))).p.people[0].lock);
  check("unreachable saving clears the lock", lock === false);
}
{ // On track already: no Apply button that would raise saving and lower the odds.
  const page = await open();
  await page.goto(BASE + rlink({ people: [{ defPct: 0, matchMode: "auto", otherMo: 1600, otherDest: "taxable" }] }), { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4500);
  await page.click('button:has-text("What would it take")');
  await page.waitForTimeout(500);
  check("no saving Apply offered when the plan already reaches 85%", (await page.locator('button[aria-label^="Apply: save"]').count()) === 0);
}
{ // The year-by-year table shows saving while one partner still works.
  const page = await open();
  await page.goto(BASE + rlink({ hh: 2, people: [{ age: 62, retAge: 62, income: 0, preTax: 500000 }, { age: 58, retAge: 67, income: 90000, defPct: 10, matchPct: 4, otherMo: 300 }] }), { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3500);
  await page.click('button:has-text("Year by year")');
  await page.waitForTimeout(400);
  check("Saved column shows the working partner's saving", /\$16,200/.test(await page.locator("table tbody tr").first().innerText()));
}
{ // First screen on a phone: the hero number is visible without scrolling, in both planners.
  for (const [name, hash] of [["college", ""], ["retirement", "#retirement"]]) {
    const page = await open(390);
    await page.goto(BASE + "/" + hash, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    const bottom = await page.evaluate(() => {
      const el = [...document.querySelectorAll("*")].find((e) => e.children.length === 0 && /^\$[\d,.]+[KMB]?$/.test(e.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) >= 30);
      return el ? el.getBoundingClientRect().bottom : 9999;
    });
    check(`${name} hero number is above the fold at 390x844`, bottom < 780, `${Math.round(bottom)}px`);
  }
}
{ // Clicking an age textbox highlights it so typing a 2-digit age replaces cleanly without switching to Already retired; Example plan pill hides on edit.
  const page = await open();
  await page.goto(BASE + "#retirement", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  check("Example plan pill visible on untouched Retirement default", (await page.locator('text="Example plan"').count()) > 0);
  const retBox = page.getByLabel(/Retire at \(type a value\)/);
  await retBox.click();
  await page.keyboard.type("55");
  await retBox.press("Enter");
  await page.waitForTimeout(300);
  check("typing 55 in Retire at keeps Still working and sets 55", (await retBox.inputValue()) === "55" && (await page.getByRole("button", { name: /already retired/i }).count()) > 0);
  check("Example plan pill hides after editing", (await page.locator('text="Example plan"').count()) === 0);
  check("  no console errors", page.errors.length === 0, page.errors.join("; "));
}
{ // 320px reflow floor: zero horizontal overflow in both planners and /legal/.
  for (const [name, urlPath] of [["college", "#college"], ["retirement", "#retirement"], ["legal", "legal/"]]) {
    const page = await open(320);
    await page.goto(BASE + urlPath, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    check(`${name} has zero horizontal overflow at 320px`, sw <= cw, `${sw}/${cw}`);
    check(`  ${name} has no console errors`, page.errors.length === 0, page.errors.join("; "));
  }
}
{ // Couple mode: Joint & taxable savings card + expandable individual brokerages + surviving-spouse basis step-up, 0 overflow at 320px.
  const page = await open(320);
  await page.goto(BASE + "#retirement", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  await page.getByRole("radio", { name: "Me + partner" }).click();
  await page.waitForTimeout(400);
  const jointRow = page.getByRole("button", { name: /^Joint & taxable/ });
  if ((await jointRow.getAttribute("aria-expanded")) === "false") await jointRow.click();
  const jointVal = await page.getByLabel(/Joint brokerage/).inputValue();
  await page.getByRole("button", { name: /Separate individual brokerages/ }).click();
  await page.waitForTimeout(200);
  const indVisible = await page.getByLabel(/Your individual/).isVisible();
  await page.getByRole("button", { name: /If one partner dies early/ }).click();
  await page.waitForTimeout(200);
  await page.getByRole("radio", { name: "Partner", exact: true }).click();
  await page.waitForTimeout(200);
  // A pasted link is not the untouched example, so Plan age & state starts folded: open it first
  const lifeRow = page.getByRole("button", { name: /^Plan age & state/ });
  if ((await lifeRow.getAttribute("aria-expanded")) === "false") await lifeRow.click();
  await page.locator("#ret-state").selectOption("CA");
  await page.waitForTimeout(200);
  const caChecked = (await page.getByRole("radio", { name: "Community prop." }).getAttribute("aria-checked")) === "true";
  const stepVisible = await page.getByRole("radio", { name: "Community prop." }).isVisible();
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  check("couple mode shows Joint brokerage & savings ($20,000), expandable individual brokerages, CA state sync, and basis step-up", jointVal === "20,000" && indVisible && stepVisible && caChecked, `${jointVal}, ind=${indVisible}, step=${stepVisible}, ca=${caChecked}`);
  check("couple mode with joint brokerage + survivor panel has zero horizontal overflow at 320px", sw <= cw, `${sw}/${cw}`);
  check("  no console errors", page.errors.length === 0, page.errors.join("; "));
}
{ // Saver’s Match eligibility is a quiet opt-in inside the existing savings disclosure.
  const page = await open();
  await page.goto(BASE + "#retirement", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: /^Saving from now/ }).click();
  await page.waitForTimeout(300);
  const moreClip = await page.getByRole("button", { name: /More saving options/ }).evaluate((el) => { const s = el.querySelector(".setup-sum strong"); return { clipped: s.scrollWidth > s.clientWidth + 1, text: s.innerText }; });
  check("the More saving options summary is never cut off (it wraps to its own line)", !moreClip.clipped && /match/.test(moreClip.text), JSON.stringify(moreClip));
  await page.getByRole("button", { name: /More saving options/ }).click();
  const optIn = page.getByLabel("You — Assume Saver’s Match eligibility");
  check("Saver’s Match estimate is hidden until More saving options opens and starts off", await optIn.isVisible() && !(await optIn.isChecked()));
  await optIn.check();
  check("Saver’s Match eligibility can be enabled without a browser error", await optIn.isChecked() && page.errors.length === 0, page.errors.join("; "));
}
{ // The retirement report stays on one Letter page for single people and long-name couples.
  const page = await open();
  const cases = [
    ["single", { hh: 1, people: [{ name: "", age: 40, retAge: 67 }] }],
    ["long-name couple", { hh: 2, people: [
      { name: "Alexandria-Fredericka Verylongsurname-Windsor III", age: 40, retAge: 67 },
      { name: "Christopher Emmanuel Longer-Name IV", age: 38, retAge: 67 },
    ] }],
  ];
  for (const [label, plan] of cases) {
    await page.goto(BASE + rlink(plan), { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1400);
    const pdf = await page.pdf({ format: "Letter", preferCSSPageSize: true });
    const pageCount = [...pdf.toString("latin1").matchAll(/\/Type\s*\/Page\b/g)].length;
    check(`retirement PDF for ${label} fits one Letter page`, pageCount === 1, `${pageCount} page(s)`);
  }
}
{ // Setup column: one person stays pinned and fits after an edit; a couple flows with the page (no inner scroll) and keeps its top in view when you switch
  const page = await open(1280);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + "#retirement", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const info = () => page.evaluate(() => { const a = document.querySelector("#controls"); return { pos: getComputedStyle(a).position, content: a.scrollHeight, box: a.clientHeight, top: Math.round(a.getBoundingClientRect().top) }; });
  await page.getByLabel(/Current age \(type a value\)/).fill("41");
  await page.getByLabel(/Current age \(type a value\)/).press("Enter");
  await page.waitForTimeout(500);
  const one = await info();
  check("one person's Setup stays pinned and fits in a 900px window after one edit", one.pos === "sticky" && one.content <= one.box + 1, JSON.stringify(one));
  // A short laptop window (800px tall) keeps one person pinned with the summary bar showing; the spending chips and note cost about 75px, so the panel may scroll a little inside itself
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.waitForTimeout(300);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(500);
  const short = await info();
  check("one person's Setup stays pinned in an 800px-tall laptop window and overflows by under 90px", short.pos === "sticky" && short.content <= short.box + 90, JSON.stringify(short));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.mouse.wheel(0, -2000);
  await page.waitForTimeout(300);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(400);
  await page.getByRole("radio", { name: "Me + partner" }).click();
  await page.waitForTimeout(700);
  const two = await info();
  check("a couple's Setup flows with the page: no inner scroll, and its top stays in view after switching while scrolled", two.pos === "static" && two.content <= two.box + 1 && two.top >= 0, JSON.stringify(two));
  check("  no console errors", page.errors.length === 0, page.errors.join("; "));
}
{ // In-page links scroll without adding history, so neither a reload nor Back drops what was typed.
  for (const [goal, val, link] of [["retirement", "47", /^How it works/], ["college", "11", /^How it works/]]) {
    const page = await open();
    await page.goto(BASE + "#" + goal, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    const box = page.getByRole("textbox", { name: /Current age|age \(type a value\)/i }).first();
    await box.fill(val); await box.press("Enter"); await page.waitForTimeout(400);
    const before = await page.evaluate(() => ({ len: history.length, hash: location.hash }));
    await page.getByRole("link", { name: link }).first().click();
    await page.waitForTimeout(500);
    const after = await page.evaluate(() => ({ len: history.length, hash: location.hash, focusId: document.activeElement?.id }));
    check(`${goal}: "How it works" adds no history entry and keeps the plan in the URL`, after.len === before.len && after.hash === before.hash && after.focusId === "how", JSON.stringify({ before, after }));
    await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForTimeout(1800);
    check(`${goal}: a reload after the link keeps the typed value`, (await page.getByRole("textbox", { name: /Current age|age \(type a value\)/i }).first().inputValue()) === val);
    check(`  ${goal}: no console errors`, page.errors.length === 0, page.errors.join("; "));
  }
}
await browser.close();
if (failed) { console.error(`${failed} shell check(s) failed`); process.exit(1); }
