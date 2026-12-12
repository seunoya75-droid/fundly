import { STATE_TAX, stateSlug, stateCodeBySlug } from "./stateTax.js";

// Dedicated high-intent retirement SEO landing pages. Each maps to a clean URL path
// that pre-renders crawlable HTML at build time and boots the live planner in the matching focus.
export const RETIREMENT_SEO_PAGES = [
  {
    slug: "surviving-spouse-retirement-calculator",
    title: "Surviving Spouse Retirement Calculator: Widow Social Security & Single-Filer Tax | Fundly",
    h1: "Surviving Spouse Retirement Calculator",
    description: "Model what happens to your retirement plan if one partner dies early: survivor Social Security, single-filer tax brackets, Medicare IRMAA, and pension continuation. Free and private, with no signup.",
    summary: "Compare how a couple’s plan holds up if one spouse dies early. The survivor keeps the higher Social Security benefit, files as a single taxpayer, and adjusts household spending.",
    preset: { hh: 2, openPanel: "survivor" },
    faq: [
      ["What happens to Social Security when a spouse dies?", "The surviving spouse keeps the larger of the two Social Security benefits and the smaller check stops. Survivor benefits can be claimed as early as age 60 at a permanently reduced rate, or in full at full retirement age (67)."],
      ["Why do taxes often rise after a spouse passes away?", "Starting the year after death, the surviving spouse files as a Single taxpayer instead of Married Filing Jointly, which cuts tax bracket widths and standard deductions roughly in half (often called the widow’s tax penalty)."],
    ],
  },
  {
    slug: "irmaa-retirement-calculator",
    title: "Medicare IRMAA & Retirement Healthcare Calculator (2027 Brackets) | Fundly",
    h1: "Medicare IRMAA & Retirement Healthcare Calculator",
    description: "Estimate retirement healthcare costs and Medicare Part B & Part D IRMAA surcharges using 2027 income brackets with the 2-year MAGI lookback. 100% browser-based, no signup.",
    summary: "Model pre-Medicare and Medicare costs year by year, including 2027 Medicare IRMAA income surcharges based on your modified adjusted gross income two years earlier.",
    preset: { openPanel: "health" },
    faq: [
      ["How does the 2-year Medicare IRMAA lookback work?", "Medicare uses your Modified Adjusted Gross Income (MAGI) from two tax years prior to set Part B and Part D surcharges. Even $1 over an IRMAA cliff triggers the full tier surcharge for that year."],
      ["Are IRMAA brackets adjusted for inflation?", "Yes. Fundly indexes 2027 IRMAA income thresholds and surcharge amounts for inflation and healthcare cost growth across your retirement timeline."],
    ],
  },
  {
    slug: "early-retirement-rule-of-55",
    title: "Early Retirement & Rule of 55 Calculator: 401(k) Penalty & Bridge Modeling | Fundly",
    h1: "Early Retirement & Rule of 55 Calculator",
    description: "Plan retiring at 55 or earlier: models the 10% early-withdrawal penalty under 59½, Rule of 55 401(k) withdrawals, bridge years before Social Security, and 500 simulated markets. Free and private.",
    summary: "See how stopping work at 55 changes your savings runway, healthcare bridge before Medicare at 65, withdrawal order across taxable/Roth/pre-tax accounts, and the chance your money lasts across 500 simulated markets.",
    preset: { retAge: 55, openPanel: "taxes" },
    faq: [
      ["How does the Rule of 55 work for 401(k) withdrawals?", "If you leave your job in or after the calendar year you turn 55, IRS rules generally allow penalty-free withdrawals from that employer’s 401(k) or 403(b) plan before age 59½ (ordinary income tax still applies)."],
      ["What if I retire before age 55?", "Pre-tax retirement withdrawals before 55 normally carry a 10% early-withdrawal penalty in addition to income tax, so Fundly draws from taxable brokerage and Roth accounts first to avoid penalties where possible."],
    ],
  },
  {
    slug: "social-security-claiming-age-calculator",
    title: "Social Security Claiming Age Calculator: Compare 62 vs 65 vs 67 vs 70 | Fundly",
    h1: "Social Security Claiming Age Calculator (62 vs 67 vs 70)",
    description: "Compare claiming Social Security at 62, 65, 67, or 70 inside your full retirement plan, including 2027 PIA bend points, spousal benefits, taxes on SS, and sustainable spending.",
    summary: "See how delaying Social Security raises your inflation-adjusted monthly check for life (~8%/yr from 67 to 70) and changes the annual spending your full portfolio can sustain.",
    preset: { openPanel: "ss" },
    faq: [
      ["How much more do I get by waiting until 70 to claim Social Security?", "For anyone born in 1960 or later (full retirement age 67), claiming at 62 permanently reduces your monthly check to 70% of full benefit, while waiting until 70 raises it to 124%. That works out to a 77% higher monthly check for life."],
      ["Does claiming Social Security early affect my taxes or spouse?", "Yes. Up to 85% of Social Security can be federally taxable depending on combined income, and for couples, a higher earner delaying to 70 also locks in a larger survivor benefit if they pass away first."],
    ],
  },
];

// Parse the current browser pathname into an initial preset for App / College / Retirement.
// URL hashes (#p=..., #r=...) always take priority over pathname presets.
export function routePreset(pathname = typeof location !== "undefined" ? location.pathname : "/") {
  const clean = String(pathname || "/").replace(/\/+$/, "") || "/";
  const stateMatch = /^\/529-tax-deduction\/([a-z0-9-]+)$/i.exec(clean);
  if (stateMatch) {
    const code = stateCodeBySlug(stateMatch[1]);
    if (code && STATE_TAX[code]) {
      return { goal: "college", taxState: code, taxOpen: true, slug: stateSlug(STATE_TAX[code].name) };
    }
  }
  const retSlug = clean.slice(1);
  const ret = RETIREMENT_SEO_PAGES.find((p) => p.slug === retSlug);
  if (ret) {
    return { goal: "retirement", ...ret.preset, slug: ret.slug };
  }
  return null;
}
