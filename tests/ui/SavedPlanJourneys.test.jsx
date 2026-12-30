import React from "react";
import { render, screen, fireEvent, cleanup, act } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import App from "../../src/App.jsx";
import { setActiveTheme, dropPendingUrl, encodeB64 } from "../../src/ui.jsx";
import { planDefaults } from "../../src/retireEngine.js";

// Random journeys through one tab, checked against the rule in one line: what you typed last in a calculator is what
// that calculator's home page shows, until you Reset that very plan. Visiting anything else changes nothing.
// JOURNEYS=2000 npx vitest run tests/ui/SavedPlanJourneys.test.jsx for a longer run.
const COUNT = Number(process.env.JOURNEYS || 40), FROM = Number(process.env.SEED || 1), STEPS = 12;

const friendCollege = `#p=${encodeB64({ c: [{ name: "", age: 5, start: 1000, monthly: 111 }], r: 7, i: 2.5, d: false, a: 0 })}`;
const friendRet = (() => { const p = planDefaults(); return `#r=${encodeB64({ p: { ...p, spend: 211000, people: p.people.slice(0, 1) }, d: 0 })}`; })();
const GOALS = {
  college: {
    field: () => screen.queryAllByRole("textbox", { name: /Child 1.*Monthly contribution/ })[0],
    radio: /^College savings/, untouched: "450", typed: (n) => String(500 + n),
    pages: ["/529-tax-deduction/", "/529-tax-deduction/ohio/", "/529-tax-deduction/texas/", `/s/plan/${friendCollege}`, "/s/template/"],
  },
  retirement: {
    field: () => screen.queryAllByRole("textbox", { name: /Lifestyle spending per year/ })[0],
    radio: /^Retirement savings/, untouched: "60,000", typed: (n) => (70000 + n * 1000).toLocaleString("en-US"),
    pages: ["/irmaa-retirement-calculator/", "/surviving-spouse-retirement-calculator/", `/s/plan/${friendRet}`],
  },
};

let page = null;
const goal = () => (screen.getByRole("radio", { name: GOALS.college.radio }).getAttribute("aria-checked") === "true" ? "college" : "retirement");
const ready = async () => { await screen.findAllByRole("textbox", { name: /Child 1.*Monthly contribution|Lifestyle spending per year/ }); };
const value = () => GOALS[goal()].field()?.value;
const load = async (path) => { page?.unmount(); history.pushState(null, "", path); page = render(<App />); await ready(); };
const reload = async () => { page.unmount(); page = render(<App />); await ready(); };
const click = async (el) => { fireEvent.click(el); await ready(); };
const switchTo = (g) => click(screen.getByRole("radio", { name: GOALS[g].radio }));
const type = async (v) => { const el = GOALS[goal()].field(); fireEvent.change(el, { target: { value: v } }); fireEvent.blur(el); await ready(); };
const button = (name) => screen.queryAllByRole("button", { name })[0];

async function journey(seed) {
  let s = seed * 2654435761 % 4294967296;
  const rnd = (n) => { s = (s * 1664525 + 1013904223) % 4294967296; return Math.floor((s / 4294967296) * n); };
  cleanup(); page = null; dropPendingUrl(); setActiveTheme("light"); sessionStorage.clear(); localStorage.clear(); history.replaceState(null, "", "/");
  const mine = {}, log = [];
  let n = 0;
  await load("/");
  for (let step = 0; step < STEPS; step++) {
    const g = goal(), G = GOALS[g], act_ = rnd(10);
    if (act_ <= 1) { const v = G.typed(++n + rnd(3) * 40); await type(v); mine[g] = v; log.push(`type ${v} at ${location.pathname}`); }
    else if (act_ === 2) { const to = g === "college" ? "retirement" : "college"; await switchTo(to); log.push(`switch to ${to}`); }
    else if (act_ === 3) { await reload(); log.push("reload"); }
    else if (act_ === 4) { const p = G.pages[rnd(G.pages.length)]; await load(p); log.push(`open ${p.slice(0, 40)}`); }
    else if (act_ === 5) { await load(rnd(2) ? "/" : `/#${g}`); log.push(`open ${location.pathname}${location.hash.slice(0, 12)}`); }
    else if (act_ === 6) { const logo = screen.queryAllByRole("link", { name: "Fundly home" })[0]; if (logo && location.pathname !== "/") { await click(logo); log.push("logo"); } }
    else if (act_ === 7) { const d = button(/Today.s \$/); if (d) { await click(d); log.push("today's $"); } }
    else if (act_ >= 8) {
      const reset = button(/Reset$/);
      if (!reset) continue;
      const before = value(), had = mine[g];
      await click(reset); log.push(`reset (showing ${before})`);
      // Resetting your own plan forgets it; resetting anything else leaves it alone.
      if (mine[g] !== undefined && before === mine[g]) mine[g] = G.untouched;
      const undo = button(/^Undo$/);
      // (A second Reset in a row leaves the first one's Undo up, so only undo a Reset that changed something.)
      if (act_ === 9 && undo && before !== G.untouched) { await click(undo); log.push("undo"); mine[g] = had; }
    }
  }
  // The end of every journey: each calculator's home page shows what was typed last.
  for (const g of ["college", "retirement"]) {
    if (mine[g] === undefined) continue;
    await load(`/#${g}`);
    expect({ seed, g, shows: value(), log }).toEqual({ seed, g, shows: mine[g], log });
  }
}

describe("Random journeys keep the visitor's plan", () => {
  it(`${COUNT} journeys from seed ${FROM}`, async () => {
    const failed = [];
    for (let seed = FROM; seed < FROM + COUNT; seed++) {
      try { await act(async () => {}); await journey(seed); } catch (e) { failed.push({ seed, shows: e.actual?.shows, expected: e.expected?.shows, log: e.actual?.log || String(e.message).slice(0, 300) }); if (failed.length >= 6) break; }
    }
    expect(failed).toEqual([]);
  }, 900000);
});
