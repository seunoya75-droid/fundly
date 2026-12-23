import { STATE_TAX, retirementStateInfo } from "./stateTax.js";

// Retirement planning engine — pure functions, no React. One canonical plan in NOMINAL dollars
// (like the college planner): the UI's "Today's $" view is a display lens that deflates by
// (1 + inflation)^years, so the plan itself never changes between views.
//
// Tax-year parameters are the announced 2027 figures (t = 0 is tax year 2027) and are indexed forward
// at the plan's inflation rate. They are hand-maintained constants (see "Data refresh" in CLAUDE.md).
//   IRS Notice 2026-66 (2027 plan limits) · IRS Rev. Proc. 2026-35 (2027 brackets, deductions, cap-gains
//   thresholds) · SSA 2027 COLA fact sheet · IRS Pub. 590-B (Uniform Lifetime Table).
// ESTIMATES for planning only.

export const BASE_YEAR = 2027;

export const LIMITS = {
  deferral: 25500, catchUp: 8500, superCatchUp: 11750, // 401(k)/403(b)/457: 2027; catch-up 50+; 60–63
  ira: 7500, iraCatchUp: 1100,
  rothPhase: { single: [158000, 173000], joint: [250000, 260000] }, // MAGI phase-out for Roth IRA contributions
  rothCatchUpWages: 155000, // prior-year FICA wages above which catch-up contributions must be Roth (SECURE 2.0)
};

// Saver's Match (2027): 50% of each eligible person's first $2,000 in qualified
// contributions, phasing down in whole percentage points as MAGI rises.
export function saversMatch(magi, joint = false, contribution = 0, f = 1) {
  const rawMagi = Number(magi), rawContribution = Number(contribution), rawFactor = Number(f);
  const income = Number.isNaN(rawMagi) ? 0 : rawMagi;
  const saved = Number.isNaN(rawContribution) || rawContribution < 0 ? 0 : Math.min(2000, rawContribution);
  const factor = Number.isFinite(rawFactor) && rawFactor >= 0 ? rawFactor : 1;
  const start = (joint ? 41000 : 20500) * factor;
  const range = joint ? 30000 : 15000; // phaseout ranges are not inflation adjusted
  const reduction = Math.floor(50 * Math.max(0, income - start) / range);
  const pct = Math.max(0, 50 - reduction);
  return saved * pct / 100;
}

const BRACKETS = {
  single: [[0, 0.10], [12800, 0.12], [52025, 0.22], [109125, 0.24], [208325, 0.32], [264550, 0.35], [661375, 0.37]],
  joint: [[0, 0.10], [25600, 0.12], [104050, 0.22], [218250, 0.24], [416650, 0.32], [529100, 0.35], [793650, 0.37]],
};
const STD_DED = { single: 16600, joint: 33200 };
const EXTRA_STD_65 = { single: 2100, jointEach: 1700 };
const SENIOR_DED = { amount: 6000, phaseStart: { single: 75000, joint: 150000 }, through: 2028 }; // OBBBA, 2025–2028
const LTCG = { single: [51050, 563200], joint: [102100, 633600] }; // 0% up to [0]; 15% up to [1]; 20% above
const SS_TAX = { single: [25000, 34000], joint: [32000, 44000] }; // provisional-income thresholds: NOT indexed
export const SS = {
  wageBase: 192300, bend: [1340, 8077], fra: 67,
};
// Net investment income tax: 3.8% of the lesser of investment income and MAGI over the (unindexed) threshold.
const NIIT = { rate: 0.038, threshold: { single: 200000, joint: 250000 } };
// Medicare IRMAA (CMS 2027 fact sheet, based on 2025 MAGI): MAGI above each lower bound adds a monthly Part B and
// Part D surcharge per person. Bounds are indexed forward with inflation; the dollar surcharges grow with healthcare costs.
export const IRMAA = {
  single: [112000, 141000, 177000, 212000, 500000],
  joint: [224000, 282000, 354000, 424000, 750000],
  partB: [83.7, 209.4, 335.0, 460.6, 502.4],
  partD: [15.4, 39.7, 64.0, 88.3, 96.4],
};
export function irmaaMonthly(magi, joint, f = 1) {
  const lo = IRMAA[joint ? "joint" : "single"];
  let tier = -1;
  for (let i = 0; i < lo.length; i++) if (i === lo.length - 1 ? magi >= lo[i] * f : magi > lo[i] * f) tier = i; // the top tier is "$500,000 or more" (single) / "$750,000 or more" (joint)
  return tier < 0 ? 0 : IRMAA.partB[tier] + IRMAA.partD[tier];
}
const FICA = { ss: 0.062, med: 0.0145, addl: 0.009, addlThreshold: { single: 200000, joint: 250000 } };

// IRS Uniform Lifetime Table (distribution periods), ages 72–120+.
const ULT = {
  72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0, 79: 21.1, 80: 20.2, 81: 19.4, 82: 18.5,
  83: 17.7, 84: 16.8, 85: 16.0, 86: 15.2, 87: 14.4, 88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1,
  94: 9.5, 95: 8.9, 96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4, 101: 6.0, 102: 5.6, 103: 5.2, 104: 4.9,
  105: 4.6, 106: 4.3, 107: 4.1, 108: 3.9, 109: 3.7, 110: 3.5, 111: 3.4, 112: 3.3, 113: 3.1, 114: 3.0, 115: 2.9,
  116: 2.8, 117: 2.7, 118: 2.5, 119: 2.3, 120: 2.0,
};
export const ultDivisor = (age) => ULT[Math.min(120, Math.max(72, Math.floor(age)))];
// Age RMDs begin: 73 if born 1951–1959, 75 if born 1960 or later (SECURE 2.0).
export const rmdAgeForBirthYear = (y) => (y >= 1960 ? 75 : 73);

// ── Social Security ──────────────────────────────────────
// Monthly benefit at full retirement age (67) estimated from today's salary, assuming a steady real
// career: AIME = covered earnings / 12 × (years worked / 35), then the PIA bend-point formula.
export function estimatePIA(income, retAge, coveredYears = null) {
  const years = Number.isFinite(coveredYears)
    ? Math.min(35, Math.max(0, coveredYears))
    : Math.min(35, Math.max(10, retAge - 22));
  const aime = (Math.min(income, SS.wageBase) / 12) * (years / 35);
  const [b1, b2] = SS.bend;
  return 0.9 * Math.min(aime, b1) + 0.32 * Math.max(0, Math.min(aime, b2) - b1) + 0.15 * Math.max(0, aime - b2);
}
// Benefit as a multiple of PIA when claimed at `age` (FRA 67): −5/9 % per month for the first 36 months
// early, −5/12 % beyond; +2/3 % per month (8%/yr) delayed, to 70.
// Survivor benefits can start at 60 (71.5% of the deceased's check), rising linearly to 100% at full retirement age.
export const SURV_MIN_AGE = 60;
export function survivorFactor(age) {
  if (age >= SS.fra) return 1;
  return 0.715 + 0.285 * Math.max(0, age - SURV_MIN_AGE) / (SS.fra - SURV_MIN_AGE);
}
export function claimFactor(age) {
  const m = Math.round((Math.min(70, Math.max(62, age)) - SS.fra) * 12);
  if (m >= 0) return 1 + (2 / 3 / 100) * m;
  const e = -m;
  return 1 - (Math.min(e, 36) * (5 / 9) + Math.max(0, e - 36) * (5 / 12)) / 100;
}
// Spousal (excess) benefit multiple when claimed at `age`: −25/36 % per month for 36 months, −5/12 % beyond; no delayed credits.
export function spousalFactor(age) {
  const e = Math.max(0, Math.round((SS.fra - Math.min(SS.fra, Math.max(62, age))) * 12));
  return 1 - (Math.min(e, 36) * (25 / 36) + Math.max(0, e - 36) * (5 / 12)) / 100;
}

// ── Federal tax ──────────────────────────────────────────
function bracketTax(income, table, f) {
  let tax = 0;
  for (let i = 0; i < table.length; i++) {
    const lo = table[i][0] * f, hi = i + 1 < table.length ? table[i + 1][0] * f : Infinity;
    if (income > lo) tax += (Math.min(income, hi) - lo) * table[i][1];
    else break;
  }
  return tax;
}
// ordinary: wages + pension + pre-tax withdrawals + taxable interest... (excluding Social Security)
// ltcg: long-term gains realized. f: index factor for inflation-indexed parameters. nSeniors: people 65+.
export function federalTax({ ordinary, ltcg = 0, ssGross = 0, joint, f, year, nSeniors = 0 }) {
  const k = joint ? "joint" : "single";
  const [t1, t2] = SS_TAX[k];
  const pi = ordinary + ltcg + 0.5 * ssGross;
  let taxableSS = 0;
  if (ssGross > 0) {
    if (pi > t2) taxableSS = Math.min(0.85 * ssGross, 0.85 * (pi - t2) + Math.min(0.5 * (t2 - t1), 0.5 * ssGross));
    else if (pi > t1) taxableSS = Math.min(0.5 * (pi - t1), 0.5 * ssGross);
  }
  const agi = ordinary + taxableSS + ltcg;
  let ded = STD_DED[k] * f;
  ded += (joint ? EXTRA_STD_65.jointEach : EXTRA_STD_65.single) * nSeniors * f;
  if (year <= SENIOR_DED.through && nSeniors > 0) {
    // $6,000 per eligible person, each reduced by 6% of income over the threshold (gone at $175k single / $250k joint).
    ded += Math.max(0, SENIOR_DED.amount - 0.06 * Math.max(0, agi - SENIOR_DED.phaseStart[k])) * nSeniors;
  }
  const ordInc = agi - ltcg;
  const ordTaxable = Math.max(0, ordInc - ded);
  const ltcgTaxable = Math.max(0, ltcg - Math.max(0, ded - Math.max(0, ordInc)));
  const ordTax = bracketTax(ordTaxable, BRACKETS[k], f);
  const niit = NIIT.rate * Math.min(ltcg, Math.max(0, agi - NIIT.threshold[k]));
  // Long-term gains stack on top of ordinary taxable income.
  const [c0, c1] = LTCG[k];
  const lo = ordTaxable, hi = ordTaxable + ltcgTaxable;
  const band = (a, b) => Math.max(0, Math.min(hi, b) - Math.max(lo, a));
  const gainTax = band(c0 * f, c1 * f) * 0.15 + band(c1 * f, Infinity) * 0.20;
  const top = bracketTop(ordTaxable, BRACKETS[k], f);
  return { fed: ordTax + gainTax + niit, ordTax, gainTax, niit, taxableSS, agi, ordTaxable, marginal: top };
}
function bracketTop(income, table, f) {
  let r = table[0][1];
  for (let i = 0; i < table.length; i++) if (income > table[i][0] * f) r = table[i][1];
  return r;
}
// Taxable income at which the 22% bracket ends (the ceiling of the "pre-tax first, to 22%" order, id "smart").
const top22 = (joint, f) => (joint ? 218250 : 109125) * f;

// ── Plan sanitizing / defaults ───────────────────────────
export const MAX_PEOPLE = 2;
export const NAME_MAX = 24;
const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

export const personDefaults = (i) => (i === 0
  ? { name: "", age: 40, retAge: 67, income: 90000, preTax: 120000, rule55: 0, roth: 20000, taxable: 15000,
      defPct: 10, rothShare: 0, matchPct: 4, matchRate: 100, matchMode: "match", otherMo: 300, otherDest: "roth",
      ssMode: "est", ssPia: 2600, ssYears: 35, claimAge: 67, pension: 0, pensionAge: 65, pensionCola: false, saverMatchEligible: false, lock: false }
  : { name: "", age: 38, retAge: 67, income: 70000, preTax: 60000, rule55: 0, roth: 10000, taxable: 5000,
      defPct: 8, rothShare: 0, matchPct: 3, matchRate: 100, matchMode: "match", otherMo: 0, otherDest: "roth",
      ssMode: "est", ssPia: 2200, ssYears: 35, claimAge: 67, pension: 0, pensionAge: 65, pensionCola: false, saverMatchEligible: false, lock: false });

export const planDefaults = () => ({
  hh: 1,
  people: [personDefaults(0), personDefaults(1)],
  spend: 66000,        // annual after-tax household spending in retirement, today's dollars
  healthPre: 10000,    // per person per year before Medicare (today's $)
  healthMed: 6500,     // per person per year at 65+ (today's $)
  rAcc: 7, rRet: 5, fee: 0, infl: 2.5, wage: 3, vol: 11, planTo: 95,
  drift: 0,            // real change in spending per year of retirement (%)
  healthPremium: 1.5,  // health costs rise this much faster than inflation (%/yr)
  stateTax: 3,         // % on retirement income other than Social Security
  retState: "",        // optional 2-letter US state code for retirement (prefills stateTax & basisStepUp)
  order: "conv",       // withdrawal order: conv | smart | prop
  gainPct: 25,         // share of today's taxable balance that is unrealized gain (taxed as LTCG when sold)
  rothBasisPct: 50,    // share of today's Roth balance that is your own contributions (withdrawable tax- and penalty-free at any age)
  divYield: 1.5,       // dividends & interest paid by taxable accounts each year (%), taxed as it is paid
  jointTaxable: 0,     // couples only: joint brokerage & savings balance (pooled with any individual taxable balances)
  stress: null,        // couples only: { who, age } — that person dies at that age (surviving-spouse test)
  basisStepUp: "common", // couples survivor test: "common" (50% joint, 100% deceased indiv., 0% survivor indiv.) | "community" (100% all) | "none" (0%)
  pensionSurv: 0,      // % of a deceased spouse's pension that continues to the survivor (joint-and-survivor); 0 = stops
  survivorSpend: 75,   // spending after a death, as % of the couple's spending
});

export function sanitizePlan(o) {
  const d = planDefaults();
  const hh = o && Number(o.hh) === 2 ? 2 : 1;
  const src = Array.isArray(o?.people) ? o.people : [];
  const people = [0, 1].map((i) => {
    const q = src[i] && typeof src[i] === "object" ? src[i] : {}, pd = personDefaults(i);
    const age = Math.round(num(q.age, 18, 85, pd.age));
    const retAge = (() => {
      let ra = Math.round(num(q.retAge, 18, 86, Math.max(age, pd.retAge)));
      if (ra <= age) return age;
      return Math.min(Math.max(ra, 40, age + 1), Math.max(80, age + 1));
    })();
    return {
      name: typeof q.name === "string" ? q.name.replace(/[\r\n\t\x00-\x1f\x7f]+/g, " ").slice(0, NAME_MAX) : "",
      age,
      // Retirement age: today's age means already retired; a future retirement is 40–80 (or age+1 if working past 79).
      retAge,
      income: Math.round(num(q.income, 0, 5e6, pd.income)),
      preTax: Math.round(num(q.preTax, 0, 1e9, pd.preTax)),
      rule55: Math.round(num(q.rule55, 0, Math.min(1e9, num(q.preTax, 0, 1e9, pd.preTax)), 0)),
      roth: Math.round(num(q.roth, 0, 1e9, pd.roth)),
      taxable: Math.round(num(q.taxable, 0, 1e9, pd.taxable)),
      defPct: num(q.defPct, 0, 100, pd.defPct),
      rothShare: num(q.rothShare, 0, 100, pd.rothShare),
      matchPct: num(q.matchPct, 0, 30, pd.matchPct),
      matchRate: num(q.matchRate, 1, 200, pd.matchRate),
      matchMode: q.matchMode === "auto" ? "auto" : "match",
      otherMo: Math.round(num(q.otherMo, 0, 1e6, pd.otherMo)),
      otherDest: ["roth", "trad", "taxable"].includes(q.otherDest) ? q.otherDest : pd.otherDest,
      ssMode: q.ssMode === "manual" ? "manual" : "est",
      ssPia: Math.round(num(q.ssPia, 0, 12000, pd.ssPia)),
      ssYears: Math.round(num(q.ssYears, 0, 35, Math.min(35, Math.max(10, retAge - 22)))),
      claimAge: Math.round(num(q.claimAge, 62, 70, pd.claimAge)),
      pension: Math.round(num(q.pension, 0, 1e5, pd.pension)),
      pensionAge: Math.round(num(q.pensionAge, 50, 80, pd.pensionAge)),
      pensionCola: !!q.pensionCola,
      saverMatchEligible: !!q.saverMatchEligible,
      lock: !!q.lock,
    };
  });
  // Only one person's lock at a time (a hand-edited link could set both).
  if (people[0].lock && people[1].lock) people[1].lock = false;
  return {
    hh, people,
    spend: Math.round(num(o?.spend, 0, 5e7, d.spend)),
    healthPre: Math.round(num(o?.healthPre, 0, 1e6, d.healthPre)),
    healthMed: Math.round(num(o?.healthMed, 0, 1e6, d.healthMed)),
    rAcc: num(o?.rAcc, -5, 30, d.rAcc), rRet: num(o?.rRet, -5, 30, d.rRet), fee: num(o?.fee, 0, 5, d.fee),
    infl: num(o?.infl, 0, 20, d.infl), wage: num(o?.wage, -5, 20, d.wage),
    vol: num(o?.vol, 0, 40, d.vol), planTo: Math.round(num(o?.planTo, 70, 110, d.planTo)),
    drift: num(o?.drift, -5, 5, d.drift), healthPremium: num(o?.healthPremium, 0, 10, d.healthPremium),
    stateTax: num(o?.stateTax, 0, 15, d.stateTax),
    retState: (() => {
      const k = typeof o?.retState === "string" ? o.retState.toUpperCase() : "";
      return Object.prototype.hasOwnProperty.call(STATE_TAX, k) ? k : "";
    })(),
    order: ["conv", "smart", "prop"].includes(o?.order) ? o.order : d.order,
    gainPct: num(o?.gainPct, 0, 100, d.gainPct),
    rothBasisPct: num(o?.rothBasisPct, 0, 100, d.rothBasisPct),
    divYield: num(o?.divYield, 0, 10, d.divYield),
    jointTaxable: hh === 2 ? Math.round(num(o?.jointTaxable, 0, 1e9, d.jointTaxable)) : 0,
    stress: hh === 2 && o?.stress && [0, 1, "0", "1"].includes(o.stress.who)
      ? { who: Number(o.stress.who), age: Math.max(people[Number(o.stress.who)].age, Math.round(num(o.stress.age ?? 80, 50, 100, 80))) } : null,
    basisStepUp: ["common", "community", "none"].includes(o?.basisStepUp) ? o.basisStepUp : d.basisStepUp,
    survivorSpend: num(o?.survivorSpend, 40, 100, d.survivorSpend),
    pensionSurv: Math.round(num(o?.pensionSurv, 0, 100, 0)),
  };
}

// Strip only personal names for anonymized peer/forum sharing (keeps numbers & strategy).
export function stripRetirementAnon(plan) {
  return {
    ...plan,
    people: (Array.isArray(plan?.people) ? plan.people : planDefaults().people).map((p) => ({ ...p, name: "" })),
  };
}

// Strip personal names, salaries, account balances, savings rates, SSA figures, pensions, gain share,
// healthcare overrides, and spending for template sharing — builds from planDefaults() with an explicit
// whitelist of structural/strategy settings (ages, retirement/claim ages, withdrawal order, tax/return
// assumptions, and surviving-spouse test setup).
export function stripRetirementTemplate(plan) {
  const def = planDefaults();
  const hh = plan?.hh === 2 ? 2 : 1;
  return {
    ...def,
    hh,
    order: plan?.order ?? def.order,
    rAcc: plan?.rAcc ?? def.rAcc,
    rRet: plan?.rRet ?? def.rRet,
    fee: plan?.fee ?? def.fee,
    infl: plan?.infl ?? def.infl,
    wage: plan?.wage ?? def.wage,
    vol: plan?.vol ?? def.vol,
    planTo: plan?.planTo ?? def.planTo,
    drift: 0,
    healthPremium: plan?.healthPremium ?? def.healthPremium,
    stateTax: plan?.stateTax ?? def.stateTax,
    retState: plan?.retState ?? def.retState,
    stress: hh === 2 && plan?.stress ? { who: plan.stress.who, age: plan.stress.age } : null,
    basisStepUp: plan?.basisStepUp ?? def.basisStepUp,
    rothBasisPct: plan?.rothBasisPct ?? def.rothBasisPct,
    divYield: plan?.divYield ?? def.divYield,
    survivorSpend: plan?.survivorSpend ?? def.survivorSpend,
    people: (Array.isArray(plan?.people) ? plan.people : def.people).map((p, i) => {
      const pd = personDefaults(i);
      const retiredNow = isRetiredNow(p);
      return {
        ...pd,
        age: p.age,
        retAge: p.retAge,
        claimAge: p.claimAge,
        ssYears: Math.min(35, Math.max(10, p.retAge - 22)),
        otherDest: p.otherDest,
        // Keep default final-salary placeholder for already-retired people (wages=0 when retired; used only for default SS estimate).
        defPct: retiredNow ? 0 : pd.defPct,
        matchPct: retiredNow ? 0 : pd.matchPct,
        matchRate: p.matchRate ?? pd.matchRate,
        matchMode: p.matchMode === "auto" ? "auto" : "match",
        otherMo: retiredNow ? 0 : pd.otherMo,
      };
    }),
  };
}

// PIA (monthly, today's $) actually used for a person.
export const piaOf = (p) => (p.ssMode === "manual" ? p.ssPia : estimatePIA(p.income, p.retAge, p.ssYears));

// ── Solver helper: root of a monotone-increasing fn on [lo, hi] (Illinois false position). ──
function solveUp(fn, lo, hi, tol = 0.5, maxIter = 40) {
  let flo = fn(lo), fhi = fn(hi);
  if (flo >= 0) return lo;
  if (fhi < 0) return hi;
  let side = 0;
  for (let i = 0; i < maxIter; i++) {
    const x = (lo * fhi - hi * flo) / (fhi - flo);
    const fx = fn(x);
    if (Math.abs(fx) <= tol || hi - lo <= 1e-9) return x;
    if (fx < 0) { lo = x; flo = fx; if (side === -1) fhi /= 2; side = -1; }
    else { hi = x; fhi = fx; if (side === 1) flo /= 2; side = 1; }
  }
  return (lo + hi) / 2;
}

// Effective Social Security start age.
// - Claim age at or below today's age: already collecting, at that age's (reduced or raised) amount.
// - Claiming before full retirement age while still working: the earnings test would withhold benefits,
//   so the check starts when the person stops working — or at full retirement age (67), when the earnings test ends.
export function ssStartAge(p) {
  if (p.claimAge <= p.age) return Math.min(70, Math.max(62, p.claimAge));
  const a = p.claimAge < SS.fra ? Math.max(p.claimAge, Math.min(SS.fra, p.retAge)) : p.claimAge;
  return Math.min(70, Math.max(62, a));
}
export const isRetiredNow = (p) => p.retAge <= p.age;

// ── The simulation ───────────────────────────────────────
// growth: optional per-year growth multipliers (Monte Carlo) as an array, or a function (t, retired) => multiplier; default is the plan's constant rate.
// over: optional overrides { spend, retAge:[...], defPct:[...] } used by the solvers.
export function simulate(plan, { growth = null, over = null, keepRows = true } = {}) {
  const n = plan.hh;
  const P = plan.people.slice(0, n).map((p, i) => ({
    ...p,
    retAge: over?.retAge?.[i] ?? p.retAge,
    defPct: over?.defPct?.[i] ?? p.defPct,
    otherMo: over?.otherMo?.[i] ?? p.otherMo,
  }));
  const joint = n === 2;
  const st = joint && plan.stress && (plan.stress.who === 0 || plan.stress.who === 1) ? plan.stress : null; // surviving-spouse test
  const infl = plan.infl / 100, wg = plan.wage / 100, hp = plan.healthPremium / 100;
  const spendToday = over?.spend ?? plan.spend;
  const minAge = Math.min(...P.map((p) => p.age));
  const T = Math.max(1, plan.planTo - minAge); // years simulated; ends when the younger person reaches planTo

  // Someone who dies before their retirement age only worked until then (their record, and so the survivor's benefit, stops there).
  const diesBeforeRet = (i) => !!st && st.who === i && st.age < P[i].retAge;
  const pia = P.map((p, i) => piaOf(diesBeforeRet(i) ? { ...p, retAge: st.age } : { ...p }));
  // Effective Social Security start age: never before the person stops working (earnings test).
  const ssStart = P.map(ssStartAge);
  const firstRetT = Math.min(...P.map((p, i) => (diesBeforeRet(i) ? Infinity : Math.max(0, p.retAge - p.age)))); // a person who dies first never retires
  const oldest = P.reduce((a, b) => (a.age >= b.age ? a : b));
  const birthYearOldest = BASE_YEAR - oldest.age;
  const rmdAge = rmdAgeForBirthYear(birthYearOldest);

  // Survivor benefit (SSA rules, simplified): the survivor claims once, and an early claim locks its reduction for life.
  //  - If the deceased's check is the bigger one, claiming early would cut the survivor's main lifelong check, so they bridge on their
  //    own benefit and take the survivor benefit at full retirement age (or the first widowed year, if later).
  //  - Otherwise they take it as early as allowed (from 60, and not before they stop working if that is under full retirement age).
  let survStart = null, survLock = 1;
  if (st) {
    const d = st.who, sv = 1 - d;
    const widowAge = P[sv].age + (st.age - P[d].age + 1);
    const base = (i, startAge) => pia[i] * 12 * claimFactor(i === d && st.age < startAge ? Math.max(SS.fra, Math.min(startAge, st.age)) : startAge);
    const early = Math.max(SURV_MIN_AGE, widowAge, Math.min(P[sv].retAge, SS.fra));
    survStart = base(d, ssStart[d]) > base(sv, ssStart[sv]) ? Math.max(SS.fra, widowAge) : early;
    survLock = survivorFactor(survStart);
  }

  const preTaxByPerson = P.map((p) => p.preTax);
  const rule55ByPerson = P.map((p) => Math.min(p.preTax, p.rule55 || 0));
  let bP = preTaxByPerson.reduce((s, v) => s + v, 0);
  const rothByPerson = P.map((p) => p.roth);
  const rothBasisByPerson = P.map((p) => p.roth * (plan.rothBasisPct ?? 50) / 100); // contributions, not earnings
  let bR = rothByPerson.reduce((s, v) => s + v, 0);
  const yieldRate = (plan.divYield ?? 0) / 100;
  const keepBasis = 1 - (plan.gainPct ?? 0) / 100;
  let bXJ = joint ? (plan.jointTaxable || 0) : 0;
  let bXInd = P.map((p) => p.taxable);
  let basJ = bXJ * keepBasis;
  let basInd = bXInd.map((v) => v * keepBasis);
  let bX = bXJ + bXInd.reduce((s, v) => s + v, 0);
  let basis = basJ + basInd.reduce((s, v) => s + v, 0); // cost basis of today's taxable balance; the rest is unrealized gain
  let wasWidowed = false;

  const rows = [];
  let depletedT = null, lifetimeTax = 0, lifetimeNeed = 0, firstRet = null, shortfallTotal = 0;
  let ssTaxableLife = 0, ssLife = 0;

  for (let t = 0; t <= T; t++) {
    const f = Math.pow(1 + infl, t);
    const year = BASE_YEAR + t;
    const ages = P.map((p) => p.age + t);
    // Surviving-spouse test: the person dies at the end of the year they reach st.age; the household files jointly
    // for that year and as a single filer afterwards.
    const alive = P.map((p, i) => !(st && st.who === i && ages[i] > st.age));
    const widowed = alive.some((a) => !a);
    const jointY = joint && !widowed;
    // Step-up in cost basis at date of death (IRC §1014), applied once at the start of the first widowed year.
    if (widowed && !wasWidowed) {
      const mode = plan.basisStepUp ?? "common";
      if (mode === "community") {
        basJ = bXJ;
        basInd = bXInd.slice();
      } else if (mode === "common") {
        const d = st.who;
        if (bXJ > 0) basJ = basJ + 0.5 * (bXJ - basJ);
        if (bXInd[d] > 0) basInd[d] = bXInd[d];
      }
      basis = basJ + basInd.reduce((s, v) => s + v, 0);
      // The survivor takes over the Roth balance and its contribution basis as their own.
      const d = st.who, sv = 1 - d;
      rothByPerson[sv] += rothByPerson[d]; rothByPerson[d] = 0;
      rothBasisByPerson[sv] += rothBasisByPerson[d]; rothBasisByPerson[d] = 0;
      wasWidowed = true;
    }
    const working = P.map((p, i) => alive[i] && ages[i] < p.retAge);
    const anyRet = P.some((p, i) => alive[i] && !working[i]);
    const row = { t, year, age: ages[0], age2: n === 2 ? ages[1] : null, P: bP, R: bR, X: bX, total: bP + bR + bX, retired: anyRet, joint: jointY };
    if (t === T) {
      Object.assign(row, {
        wages: 0, contribPre: 0, contribRoth: 0, contribTaxable: 0, employer: 0, saverMatch: 0, overflow: 0,
        ss: 0, pension: 0, wP: 0, wR: 0, wX: 0, withdrawal: 0,
        tax: 0, fedTax: 0, stateTax: 0, penalty: 0, taxableSS: 0,
        need: 0, health: 0, irmaa: 0, niit: 0, magi: 0, widowed, spendOnly: 0, shortfall: 0, surplus: 0, rmd: 0, marginal: 0, netWork: 0, fica: 0,
      });
      rows.push(row);
      break;
    }
    if (anyRet && firstRet == null) firstRet = { t, total: bP + bR + bX, age: ages[0], P: bP, R: bR, X: bX };

    // ---- contributions (working people)
    const wages = P.map((p, i) => (working[i] ? p.income * Math.pow(1 + wg, t) : 0));
    const hhWages = wages.reduce((a, b) => a + b, 0);
    let cPre = 0, cRoth = 0, cTax = 0, outOfPay = 0, tradIRA = 0, employer = 0, overflow = 0, defPreTotal = 0;
    const cRothByPerson = P.map(() => 0);
    const cPreByPerson = P.map(() => 0), cRule55ByPerson = P.map(() => 0), qualifiedByPerson = P.map(() => 0);
    const warn = [];
    // pass 1 — 401(k)/403(b) deferrals (limit-capped; the excess is still saved, in a taxable account)
    const defs = P.map((p, i) => {
      if (!working[i]) return null;
      const a = ages[i];
      const baseLim = LIMITS.deferral * f;
      const catchUp = a >= 60 && a <= 63 ? LIMITS.superCatchUp : a >= 50 ? LIMITS.catchUp : 0;
      const limit = baseLim + catchUp * f;
      const want = (p.defPct / 100) * wages[i];
      const def = Math.min(want, limit);
      let rothDef = def * (p.rothShare / 100);
      // SECURE 2.0: above the prior-year wage threshold, catch-up dollars must go in as Roth.
      if (a >= 50 && wages[i] > LIMITS.rothCatchUpWages * f) rothDef = Math.max(rothDef, Math.max(0, def - baseLim));
      rothDef = Math.min(def, rothDef);
      return { def, rothDef, want, limit };
    });
    defs.forEach((d, i) => {
      if (!d) return;
      cPre += d.def - d.rothDef; cPreByPerson[i] += d.def - d.rothDef; cRule55ByPerson[i] += d.def - d.rothDef;
      cRoth += d.rothDef; cRothByPerson[i] += d.rothDef; defPreTotal += d.def - d.rothDef;
      qualifiedByPerson[i] += d.def;
      outOfPay += d.want; cTax += d.want - d.def; overflow += d.want - d.def;
      const empMax = (P[i].matchPct / 100) * wages[i];
      const mRate = (P[i].matchRate ?? 100) / 100;
      const emp = P[i].matchMode === "auto" ? empMax : Math.min(d.def * mRate, empMax);
      employer += emp; cPreByPerson[i] += emp; cRule55ByPerson[i] += emp;
    });
    // pass 2 — other monthly saving (IRA limits; Roth IRA income phase-out on modified AGI)
    const magi = Math.max(0, hhWages - defPreTotal);
    P.forEach((p, i) => {
      if (!working[i]) return;
      const a = ages[i];
      const other = p.otherMo * 12 * Math.pow(1 + wg, t);
      if (other <= 0) return;
      outOfPay += other;
      if (p.otherDest === "taxable") { cTax += other; return; }
      const iraLim = (LIMITS.ira + (a >= 50 ? LIMITS.iraCatchUp : 0)) * f;
      let allowed = iraLim;
      if (p.otherDest === "roth") {
        const [lo, hi] = LIMITS.rothPhase[jointY ? "joint" : "single"];
        allowed = iraLim * (1 - Math.min(1, Math.max(0, (magi - lo * f) / ((hi - lo) * f))));
      }
      const ira = Math.min(other, allowed);
      cTax += other - ira; overflow += other - ira;
      qualifiedByPerson[i] += ira;
      if (p.otherDest === "roth") { cRoth += ira; cRothByPerson[i] += ira; } else { cPre += ira; cPreByPerson[i] += ira; tradIRA += ira; }
    });
    cPre += employer;

    // ---- income streams
    let ssGross = 0, pensionGross = 0;
    // Someone who dies before claiming leaves the survivor their PIA (no early-claiming cut, and no delayed credits they never earned).
    const own = P.map((p, i) => pia[i] * 12 * claimFactor(st && st.who === i && st.age < ssStart[i] ? Math.max(SS.fra, Math.min(ssStart[i], st.age)) : ssStart[i]) * f);
    P.forEach((p, i) => {
      if (alive[i] && widowed) {
        // A surviving spouse is paid the larger of their own check (from their claim age) and the survivor check, whose reduction was locked when it started.
        const ownPaid = ages[i] >= ssStart[i] ? own[i] : 0;
        const survPaid = !alive[1 - i] && ages[i] >= survStart ? own[1 - i] * survLock : 0;
        ssGross += Math.max(ownPaid, survPaid);
      } else if (alive[i] && ages[i] >= ssStart[i]) {
        ssGross += own[i];
      }
      // A typed "check now" from someone already collecting is the whole check, spousal part included.
      const typedTotal = p.ssMode === "manual" && p.claimAge <= p.age;
      if (joint && !widowed && !typedTotal && ages[i] >= ssStart[i]) {
        const o = 1 - i;
        if (ages[o] >= ssStart[o]) {
          const excess = Math.max(0, 0.5 * pia[o] - pia[i]);
          ssGross += excess * 12 * spousalFactor(ssStart[i]) * f;
        }
      }
      if ((alive[i] || (widowed && plan.pensionSurv > 0)) && ages[i] >= p.pensionAge && p.pension > 0) {
        const yrsToStart = Math.max(0, p.pensionAge - p.age);
        // A pension keeps paying the survivor `pensionSurv`% (joint-and-survivor) once the deceased's would-be start age is reached.
        pensionGross += p.pension * 12 * (p.pensionCola ? f : Math.pow(1 + infl, yrsToStart)) * (alive[i] ? 1 : plan.pensionSurv / 100);
      }
    });

    // ---- FICA on wages
    let fica = 0;
    P.forEach((p, i) => { if (wages[i] > 0) fica += FICA.ss * Math.min(wages[i], SS.wageBase * f) + FICA.med * wages[i]; });
    if (hhWages > FICA.addlThreshold[jointY ? "joint" : "single"]) fica += FICA.addl * (hhWages - FICA.addlThreshold[jointY ? "joint" : "single"]);

    const nSeniors = ages.filter((a, i) => alive[i] && a >= 65).length;
    const workOrd = hhWages - defPreTotal - tradIRA; // taxable wages after pre-tax deferrals
    const stateRate = plan.stateTax / 100;
    const stateInfo = plan.retState ? retirementStateInfo(plan.retState) : null;
    const customStateRate = stateInfo && Math.abs(plan.stateTax - stateInfo.ratePct) > 0.005;
    const wageStateRate = stateInfo?.retExempt && !customStateRate ? stateInfo.wageRatePct / 100 : stateRate;
    const stateExemptionQualified = !stateInfo?.retExemptAge || ages.every((age, i) => !alive[i] || age >= stateInfo.retExemptAge);
    const retirementStateRate = stateInfo?.retExempt && !customStateRate && !stateExemptionQualified ? wageStateRate : stateRate;
    const netWork = hhWages - outOfPay - fica;

    // ---- RMD floor
    const rmdAges = ages.filter((a, i) => alive[i] && a >= rmdAge);
    const rmdFloor = (bP > 0 && rmdAges.length) ? bP / ultDivisor(Math.max(...rmdAges)) : 0;

    // ---- spending need (only once someone has retired)
    let need = 0, health = 0, irmaa = 0;
    if (anyRet) {
      const yrsRet = t - firstRetT;
      need = spendToday * f * Math.pow(1 + (plan.drift / 100), yrsRet) * (widowed ? plan.survivorSpend / 100 : 1);
      // Medicare IRMAA uses income from two years earlier; until then, a pre-withdrawal estimate stands in.
      const priorMagi = t >= 2 ? rows[t - 2].magi : workOrd + pensionGross + rmdFloor + 0.85 * ssGross;
      const priorJoint = t >= 2 ? rows[t - 2].joint : jointY; // the lookback return was filed with that year's status
      const irmaaPerPerson = irmaaMonthly(priorMagi, priorJoint, f) * 12 * f * Math.pow(1 + hp, t);
      P.forEach((p, i) => {
        if (alive[i] && !working[i]) {
          health += (ages[i] >= 65 ? plan.healthMed : plan.healthPre) * f * Math.pow(1 + hp, t);
          if (ages[i] >= 65) irmaa += irmaaPerPerson;
        }
      });
      health += irmaa;
      need += health;
    }

    // Early distributions are penalty-free only from that person's qualifying employer plan after
    // separation at/after 55, or from that person's pre-tax accounts from age 59½. IRAs and a
    // spouse's accounts do not inherit another person's Rule of 55 eligibility.
    const freePByPerson = P.map((p, i) => !alive[i] ? 0
      : ages[i] >= 59.5 ? preTaxByPerson[i]
        : !working[i] && p.retAge >= 55 ? rule55ByPerson[i] : 0);
    const penaltyFreeP = freePByPerson.reduce((sum, v) => sum + v, 0);
    const penaltyOn = anyRet && penaltyFreeP < bP;
    // Roth money that comes out free: everything from 59½, contributions only before that.
    const freeRothByPerson = P.map((p, i) => (ages[i] >= 59.5 ? rothByPerson[i] : Math.min(rothByPerson[i], rothBasisByPerson[i])));
    const freeR = freeRothByPerson.reduce((s, v) => s + v, 0);
    const dividends = bX * yieldRate;
    const gainFrac = bX > 0 ? Math.max(0, 1 - basis / bX) : 0;

    // Pre-tax room up to the top of the 22% bracket (only for "smart" order when no early-withdrawal penalty applies).
    // Uses federalTax directly so 65+ extra standard deduction, 2025–2028 senior deduction phase-out,
    // and exact taxable Social Security (up to 85%) are all reflected.
    let pfillRoom = 0;
    if (plan.order === "smart" && !penaltyOn && bP > rmdFloor) {
      const ceil = top22(jointY, f);
      const rmdTaken = Math.min(bP, rmdFloor);
      const base = Math.max(0, workOrd + pensionGross + rmdTaken);
      const avail = bP - rmdTaken;
      const ordAt = (w) => federalTax({ ordinary: base + w, ltcg: 0, ssGross, joint: jointY, f, year, nSeniors }).ordTaxable;
      if (ordAt(0) < ceil) {
        if (ordAt(avail) <= ceil) {
          pfillRoom = avail;
        } else {
          let w = solveUp((x) => ordAt(x) - ceil, 0, avail, 0.5);
          const over = ordAt(w) - ceil;
          if (over > 0) w = Math.max(0, w - over);
          pfillRoom = w;
        }
      }
    }

    // allocation of a total withdrawal W across buckets per the chosen order
    const alloc = (W) => {
      W = Math.min(W, bP + bR + bX);
      let wP = Math.min(bP, rmdFloor), rest = Math.max(0, W - wP), wR = 0, wX = 0;
      if (plan.order === "prop") {
        const tot = (bP - wP) + bR + bX;
        if (tot > 0) { const k = Math.min(1, rest / tot); wP += (bP - wP) * k; wR = bR * k; wX = bX * k; }
      } else {
        // "Re" is Roth earnings before 59½ (taxed and penalized), so it is drawn last.
        const seq = penaltyOn ? ["X", "R", "P", "Re"] : (plan.order === "smart" ? ["Pfill", "X", "R", "P", "Re"] : ["X", "P", "R", "Re"]);
        for (const s of seq) {
          if (rest <= 0) break;
          if (s === "X") { const w = Math.min(bX, rest); wX += w; rest -= w; }
          else if (s === "R") { const w = Math.min(freeR, rest); wR += w; rest -= w; }
          else if (s === "Re") { const w = Math.min(bR - wR, rest); wR += w; rest -= w; }
          else if (s === "P") { const w = Math.min(bP - wP, rest); wP += w; rest -= w; }
          else if (s === "Pfill") {
            const w = Math.min(bP - wP, rest, pfillRoom); wP += w; rest -= w;
          }
        }
      }
      return { wP, wR, wX };
    };
    const taxFor = (a, div = dividends) => {
      const gains = a.wX * gainFrac + div; // dividends & interest are taxed like realized gains
      const rothEarn = Math.max(0, a.wR - freeR);
      const ordinary = Math.max(0, workOrd + pensionGross + a.wP + rothEarn);
      const r = federalTax({ ordinary, ltcg: gains, ssGross, joint: jointY, f, year, nSeniors });
      const state = stateInfo?.retExempt && !customStateRate
        ? wageStateRate * Math.max(0, workOrd + gains) + retirementStateRate * Math.max(0, pensionGross + a.wP + rothEarn)
        : stateRate * (ordinary + gains);
      const penaltyBase = Math.max(0, a.wP - Math.max(rmdFloor, penaltyFreeP));
      const pen = 0.10 * (penaltyBase + rothEarn);
      return { total: r.fed + state + pen, fed: r.fed, state, pen, taxableSS: r.taxableSS, marginal: r.marginal, gains, niit: r.niit, agi: r.agi };
    };

    let W = 0, a = { wP: 0, wR: 0, wX: 0 }, tx = null, shortfall = 0, surplus = 0;
    if (anyRet) {
      const cashFor = (w) => { const al = alloc(w); const x = taxFor(al); return netWork + ssGross + pensionGross + al.wP + al.wR + al.wX - x.total; };
      const maxW = bP + bR + bX;
      if (cashFor(maxW) < need) { W = maxW; shortfall = need - cashFor(maxW); }
      else W = solveUp((w) => cashFor(w) - need, Math.min(maxW, rmdFloor), maxW, 0.5);
      a = alloc(W); tx = taxFor(a);
      const cash = netWork + ssGross + pensionGross + a.wP + a.wR + a.wX - tx.total;
      surplus = Math.max(0, cash - need);
      if (shortfall > 0.5 && depletedT == null) depletedT = t;
    } else {
      // Still working everywhere: tax shown for information (tax saved by pre-tax contributions)
      tx = taxFor(a);
    }
    // While working, the tax on dividends & interest is paid out of the taxable account itself.
    const yieldTax = !anyRet && dividends > 0 ? Math.max(0, tx.total - taxFor(a, 0).total) : 0;
    // MAGI for this estimate adds back pre-tax workplace and deductible IRA saving.
    // Eligibility (18+, not a student/dependent) is an explicit household assumption.
    const saverMatchByPerson = P.map((p, i) => working[i] && p.saverMatchEligible
      ? saversMatch((tx.agi || 0) + defPreTotal + tradIRA, jointY, qualifiedByPerson[i], f) : 0);
    const saverMatch = saverMatchByPerson.reduce((sum, v) => sum + v, 0);
    saverMatchByPerson.forEach((amount, i) => { cPreByPerson[i] += amount; });
    cPre += saverMatch;
    lifetimeTax += tx.total; lifetimeNeed += need; shortfallTotal += shortfall;
    ssLife += ssGross; ssTaxableLife += tx.taxableSS || 0;

    // taxable-account basis bookkeeping (proportional draw across joint & individual sub-buckets)
    if (a.wX > 0 && bX > 0) {
      const keep = Math.max(0, 1 - a.wX / bX);
      bXJ *= keep; basJ *= keep;
      for (let i = 0; i < bXInd.length; i++) { bXInd[i] *= keep; basInd[i] *= keep; }
    }
    // Assume penalty-free pre-tax assets are drawn first within the pooled pre-tax withdrawal.
    let remainingP = a.wP;
    for (let i = 0; i < P.length && remainingP > 0; i++) {
      const free = Math.min(preTaxByPerson[i], freePByPerson[i]);
      const take = Math.min(remainingP, free);
      preTaxByPerson[i] -= take;
      rule55ByPerson[i] = Math.max(0, rule55ByPerson[i] - take);
      remainingP -= take;
    }
    for (let i = 0; i < P.length && remainingP > 0; i++) {
      const stillFree = alive[i] && ages[i] >= 59.5 ? preTaxByPerson[i]
        : alive[i] && !working[i] && P[i].retAge >= 55 ? rule55ByPerson[i] : 0;
      const take = Math.min(remainingP, Math.max(0, preTaxByPerson[i] - stillFree));
      preTaxByPerson[i] -= take; remainingP -= take;
    }
    bP -= a.wP;
    // Take Roth money from contributions and qualified balances first, then from unqualified earnings.
    let remainingR = a.wR;
    for (let i = 0; i < P.length && remainingR > 0; i++) {
      const take = Math.min(remainingR, freeRothByPerson[i]);
      rothByPerson[i] -= take; rothBasisByPerson[i] = Math.max(0, rothBasisByPerson[i] - take); remainingR -= take;
    }
    for (let i = 0; i < P.length && remainingR > 0; i++) {
      const take = Math.min(remainingR, rothByPerson[i]);
      rothByPerson[i] -= take; remainingR -= take;
    }
    // Reinvested dividends have been taxed, so they add to cost basis.
    if (dividends > 0 && bX > 0) {
      const left = Math.max(0, 1 - a.wX / bX) * yieldRate;
      basJ += bXJ * left;
      for (let i = 0; i < bXInd.length; i++) basInd[i] += bXInd[i] * left;
    }
    const cTaxAll = cTax + surplus - yieldTax;
    if (joint) basJ += cTaxAll; else basInd[0] += cTaxAll;

    // grow the year (annual expense ratio / fees reduce the effective return)
    const rAnn = (anyRet ? plan.rRet : plan.rAcc) - (plan.fee || 0);
    const gDet = 1 + rAnn / 100; // the entered return is an annual (effective) rate
    const g = growth ? (typeof growth === "function" ? growth(t, anyRet) : growth[t]) : gDet; // a function gets (year, anyRet) so market returns follow the same accumulation/retirement regime as the plan
    const rm = Math.pow(g, 1 / 12) - 1;
    const fv = Math.abs(rm) < 1e-12 ? 1 : (g - 1) / (12 * rm);
    for (let i = 0; i < P.length; i++) {
      preTaxByPerson[i] = preTaxByPerson[i] * g + cPreByPerson[i] * fv;
      rule55ByPerson[i] = rule55ByPerson[i] * g + cRule55ByPerson[i] * fv;
    }
    bP = preTaxByPerson.reduce((s, v) => s + v, 0);
    for (let i = 0; i < P.length; i++) {
      rothByPerson[i] = rothByPerson[i] * g + cRothByPerson[i] * fv;
      rothBasisByPerson[i] += cRothByPerson[i];
    }
    bR = rothByPerson.reduce((s, v) => s + v, 0);
    if (joint) {
      bXJ = bXJ * g + cTaxAll * fv;
      for (let i = 0; i < bXInd.length; i++) bXInd[i] *= g;
    } else {
      bXInd[0] = bXInd[0] * g + cTaxAll * fv;
    }
    bX = bXJ + bXInd.reduce((s, v) => s + v, 0);
    basis = basJ + basInd.reduce((s, v) => s + v, 0);

    Object.assign(row, {
      wages: hhWages, contribPre: cPre - employer - saverMatch, contribRoth: cRoth, contribTaxable: cTax, employer, saverMatch, overflow,
      ss: ssGross, pension: pensionGross, wP: a.wP, wR: a.wR, wX: a.wX, withdrawal: a.wP + a.wR + a.wX,
      tax: tx.total, fedTax: tx.fed, stateTax: tx.state, penalty: tx.pen, taxableSS: tx.taxableSS,
      need, health, irmaa, niit: tx.niit || 0, magi: tx.agi || 0, widowed, spendOnly: need - health, shortfall, surplus, rmd: rmdFloor, marginal: tx.marginal, netWork, fica,
    });
    rows.push(row);
    if (!keepRows && depletedT != null && growth) break; // success-only Monte Carlo: the outcome is decided
  }
  const last = rows[rows.length - 1];
  return {
    rows: keepRows ? rows : null, T, firstRet, depletedT, shortfallTotal, lifetimeTax, lifetimeNeed,
    endTotal: last.total, endAge: last.age, rmdAge, ssStart, pia, ssLife, ssTaxableLife,
    ok: depletedT == null,
  };
}

// ── Monte Carlo ──────────────────────────────────────────
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const Z_CACHE = { sims: 0, years: 0, z: null };
// Random draws per simulated path: enough for the longest timeline sanitizePlan allows (age 18 → plan age 110).
const Z_YEARS = 100;
function normals(sims, years) {
  if (Z_CACHE.z && Z_CACHE.sims === sims && Z_CACHE.years >= years) return Z_CACHE.z;
  const rnd = mulberry32(20270101);
  const z = new Float32Array(sims * years);
  for (let i = 0; i < z.length; i += 2) {
    const u1 = Math.max(rnd(), 1e-12), u2 = rnd(), r = Math.sqrt(-2 * Math.log(u1));
    z[i] = r * Math.cos(2 * Math.PI * u2); if (i + 1 < z.length) z[i + 1] = r * Math.sin(2 * Math.PI * u2);
  }
  Z_CACHE.sims = sims; Z_CACHE.years = years; Z_CACHE.z = z; return z;
}
// Each year's growth is lognormal around the plan's constant rate (so the median path ≈ the projection).
export function monteCarlo(plan, sims = 500) {
  const n = plan.hh, minAge = Math.min(...plan.people.slice(0, n).map((p) => p.age));
  const T = Math.max(1, plan.planTo - minAge);
  const z = normals(sims, Z_YEARS);
  const sig = plan.vol / 100;
  const fee = plan.fee || 0;
  const gDetAcc = 1 + (plan.rAcc - fee) / 100, gDetRet = 1 + (plan.rRet - fee) / 100;
  const sl = (g) => Math.sqrt(Math.log(1 + (sig / g) * (sig / g)));
  const sAcc = sl(gDetAcc), sRet = sl(gDetRet), mAcc = Math.log(gDetAcc), mRet = Math.log(gDetRet);
  let ok = 0;
  const totals = Array.from({ length: T + 1 }, () => new Float64Array(sims));
  const ends = new Float64Array(sims);
  for (let s = 0; s < sims; s++) {
    const growth = (t, ret) => Math.exp((ret ? mRet : mAcc) + (ret ? sRet : sAcc) * z[s * Z_YEARS + t]);
    const r = simulate(plan, { growth });
    if (r.ok) ok++;
    r.rows.forEach((row, t) => { totals[t][s] = row.total; });
    ends[s] = r.endTotal;
  }
  const pct = (arr, p) => { const a = Float64Array.from(arr).sort(); return a[Math.min(a.length - 1, Math.max(0, Math.round(p * (a.length - 1))))]; };
  const bands = totals.map((arr, t) => ({ t, p10: pct(arr, 0.1), p50: pct(arr, 0.5), p90: pct(arr, 0.9) }));
  return { success: ok / sims, sims, bands, endMedian: pct(ends, 0.5), endP10: pct(ends, 0.1) };
}

// ── Solvers ──────────────────────────────────────────────
// Highest after-tax annual spending (today's $) the plan supports to the plan age (deterministic).
export function sustainableSpend(plan) {
  const ok = (sp) => simulate(plan, { over: { spend: sp }, keepRows: false }).ok;
  if (!ok(0)) return 0;
  let lo = 0, hi = Math.max(20000, plan.spend * 3);
  while (ok(hi) && hi < 5e7) { lo = hi; hi *= 2; }
  for (let i = 0; i < 28; i++) { const mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
  return lo;
}
// Smallest 401(k) deferral % for person k (others unchanged) that makes the plan last; null if not reachable.
export function solveDeferral(plan, k) {
  const test = (pct) => { const d = plan.people.map((p) => p.defPct); d[k] = pct; return simulate(plan, { over: { defPct: d }, keepRows: false }).ok; };
  if (test(0)) return 0;
  if (!test(100)) return null;
  let lo = 0, hi = 100;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (test(mid)) hi = mid; else lo = mid; }
  return Math.ceil(hi * 10) / 10;
}
// Earliest retirement age (person 1; partner unchanged) that still lasts.
export function earliestRetirement(plan) {
  const p0 = plan.people[0];
  for (let a = Math.max(p0.age, 45); a <= 75; a++) {
    const r = [a, plan.people[1].retAge];
    if (simulate(plan, { over: { retAge: r }, keepRows: false }).ok) return a;
  }
  return null;
}

// ── Odds-based solvers (run in the worker) ─────────────────
// Share of simulated markets in which the plan lasts. Uses the first `sims` paths of the same seeded
// set as monteCarlo, so repeated calls are comparable (common random numbers) and solvers are stable.
export function successRate(plan, sims = 250, over = null) {
  const n = plan.hh, people = plan.people.slice(0, n);
  const minAge = Math.min(...people.map((p) => p.age));
  const T = Math.max(1, plan.planTo - minAge);
  const z = normals(500, Z_YEARS);
  const sig = plan.vol / 100;
  const fee = plan.fee || 0;
  const gA = 1 + (plan.rAcc - fee) / 100, gR = 1 + (plan.rRet - fee) / 100;
  const sl = (g) => Math.sqrt(Math.log(1 + (sig / g) * (sig / g)));
  const sA = sl(gA), sR = sl(gR), mA = Math.log(gA), mR = Math.log(gR);
  let ok = 0;
  for (let s = 0; s < Math.min(sims, 500); s++) {
    const growth = (t, r) => Math.exp((r ? mR : mA) + (r ? sR : sA) * z[s * Z_YEARS + t]);
    if (simulate(plan, { growth, over, keepRows: false }).ok) ok++;
  }
  return ok / Math.min(sims, 500);
}
export const ODDS_BAR = 0.85;
// Smallest 401(k) deferral % for person k (others unchanged) that reaches the odds bar; null if 100% can't.
export function deferralForOdds(plan, k, bar = ODDS_BAR, sims = 250) {
  const d = plan.people.map((p) => p.defPct);
  const at = (pct) => { const x = d.slice(); x[k] = pct; return successRate(plan, sims, { defPct: x }); };
  if (at(0) >= bar) return 0;
  if (at(100) < bar) return null;
  let lo = 0, hi = 100;
  while (hi - lo > 0.5) { const mid = (lo + hi) / 2; if (at(mid) >= bar) hi = mid; else lo = mid; }
  return Math.ceil(hi * 2) / 2;
}
// ── "How much do I need to save?" ────────────────────────
// A person's own saving (what comes out of pay, employer match excluded) in today's annual dollars, split the way
// a saver would: the 401(k) first (up to its limit and at most MAX_DEFER_PCT of pay), the rest as "other saving"
// (the simulation sends it to an IRA up to its limit and any overflow to a taxable account).
export const MAX_DEFER_PCT = 40;
export function splitSaving(p, annual) {
  const catchUp = p.age >= 60 && p.age <= 63 ? LIMITS.superCatchUp : p.age >= 50 ? LIMITS.catchUp : 0;
  const defCap = Math.max(0, Math.min(LIMITS.deferral + catchUp, (p.income * MAX_DEFER_PCT) / 100));
  if (!(p.income > 0)) return { defPct: 0, otherMo: Math.max(0, Math.round(annual / 12)) };
  // Under the 401(k) limit it all goes there, to the nearest tenth of a percent of pay (no stray dollars of "other saving").
  // Above it, round down so the 401(k) never passes its limit and the rest goes to other saving.
  const capPct = Math.floor((defCap / p.income) * 1000 + 1e-9) / 10;
  const defPct = annual <= defCap ? Math.min(capPct, Math.round((annual / p.income) * 1000) / 10) : capPct;
  const defActual = (defPct / 100) * p.income;
  return { defPct, otherMo: annual <= defCap ? 0 : Math.max(0, Math.round((annual - defActual) / 12)) };
}
// What the person saves from pay today (401(k) deferral + other saving), per month.
export const ownMonthly = (p) => (p.defPct / 100 / 12) * p.income + p.otherMo;
// Apply a solved saving to a person (used for the lock and the Apply buttons).
export const withSaving = (p, s) => ({ ...p, defPct: s.defPct, otherMo: s.otherMo });
// Smallest monthly saving for person k (others unchanged) that reaches the odds bar, in $10 steps, split by
// splitSaving. Returns { monthly, annual, defPct, otherMo, pctPay }; null if saving all of pay can't get there.
export function savingForOdds(plan, k, bar = ODDS_BAR, sims = 250) {
  const p = plan.people[k];
  if (!(p.income > 0)) return null;
  const STEP = 10;
  const build = (m) => {
    const sp = splitSaving(p, m * STEP * 12);
    const annual = (sp.defPct / 100) * p.income + sp.otherMo * 12; // what the rounded pair really saves
    return { annual, monthly: Math.round(annual / 12), ...sp };
  };
  const at = (m, sCount = sims) => {
    const b = build(m);
    const d = plan.people.map((q) => q.defPct), o = plan.people.map((q) => q.otherMo);
    d[k] = b.defPct; o[k] = b.otherMo;
    return successRate(plan, sCount, { defPct: d, otherMo: o });
  };
  const top = Math.ceil(p.income / 12 / STEP);
  let lo = 0, hi = top;
  if (at(0) >= bar) hi = 0;
  else if (at(top) < bar) {
    // Non-monotonicity only arises when a retired partner is already drawing down during person k's working years
    // (extra saving pulls netWork down while retired-partner draws trigger tax friction). Screen coarse first, then verify at full sims.
    const hasRetiredPartner = plan.hh === 2 && plan.people.some((q, idx) => idx !== k && Math.max(0, q.retAge - q.age) < Math.max(0, p.retAge - p.age));
    if (!hasRetiredPartner) return null;
    const G = 24, fastSims = Math.min(sims, 100);
    let first = -1;
    for (let g = 1; g < G; g++) {
      const m = Math.round((top * g) / G);
      if (m > lo && at(m, fastSims) >= bar - 0.08 && at(m, sims) >= bar) { first = m; break; }
    }
    if (first < 0) return null;
    hi = first;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (at(mid) >= bar) hi = mid; else lo = mid; }
  } else while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (at(mid) >= bar) hi = mid; else lo = mid; }
  const b = build(hi);
  return { ...b, pctPay: (b.annual / p.income) * 100 };
}
// Earliest retirement age for person k (partner unchanged) that reaches the odds bar; null if not by 75.
export function earliestForOdds(plan, bar = ODDS_BAR, sims = 250, k = 0) {
  const pk = plan.people[k];
  if (isRetiredNow(pk)) return null;
  const retAt = (a) => plan.people.map((p, i) => (i === k ? a : p.retAge));
  let start = Math.max(pk.age, 45);
  // Under the surviving-spouse test a retirement age after that person's death means nothing, so the search stops at it.
  const last = plan.hh === 2 && plan.stress && plan.stress.who === k ? Math.min(75, plan.stress.age) : 75;
  // A steady-return pass first: nothing earlier than the break-even age can reach the bar.
  while (start <= last && !simulate(plan, { over: { retAge: retAt(start) }, keepRows: false }).ok) start++;
  for (let a = start; a <= last; a++) {
    if (successRate(plan, sims, { retAge: retAt(a) }) >= bar) return a;
  }
  return null;
}
// Highest yearly spending (today's $) that reaches the odds bar; 0 if even no spending doesn't.
export function spendForOdds(plan, bar = ODDS_BAR, sims = 500) {
  const at = (sp) => successRate(plan, sims, { spend: sp });
  if (at(0) < bar) return 0;
  let lo = 0, hi = Math.max(1000, plan.spend);
  if (at(hi) >= bar) return hi;
  while (hi - lo > Math.max(250, plan.spend * 0.005)) { const mid = (lo + hi) / 2; if (at(mid) >= bar) lo = mid; else hi = mid; }
  return Math.floor(lo / 100) * 100;
}
