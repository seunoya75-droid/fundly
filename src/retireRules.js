// Tax, Medicare and Social Security rules used by the retirement engine. Tax-year parameters are the
// announced 2027 figures, indexed forward at the plan's inflation rate (see "Data refresh" in CLAUDE.md).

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

export const BRACKETS = {
  single: [[0, 0.10], [12800, 0.12], [52025, 0.22], [109125, 0.24], [208325, 0.32], [264550, 0.35], [661375, 0.37]],
  joint: [[0, 0.10], [25600, 0.12], [104050, 0.22], [218250, 0.24], [416650, 0.32], [529100, 0.35], [793650, 0.37]],
};
export const STD_DED = { single: 16600, joint: 33200 };
export const EXTRA_STD_65 = { single: 2100, jointEach: 1700 };
export const SENIOR_DED = { amount: 6000, phaseStart: { single: 75000, joint: 150000 }, through: 2028 }; // OBBBA, 2025–2028
export const LTCG = { single: [51050, 563200], joint: [102100, 633600] }; // 0% up to [0]; 15% up to [1]; 20% above
export const SS_TAX = { single: [25000, 34000], joint: [32000, 44000] }; // provisional-income thresholds: NOT indexed
export const SS = {
  wageBase: 192300, bend: [1340, 8077], fra: 67,
};
// Net investment income tax: 3.8% of the lesser of investment income and MAGI over the (unindexed) threshold.
export const NIIT = { rate: 0.038, threshold: { single: 200000, joint: 250000 } };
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
export const FICA = { ss: 0.062, med: 0.0145, addl: 0.009, addlThreshold: { single: 200000, joint: 250000 } };

// IRS Uniform Lifetime Table (distribution periods), ages 72–120+.
export const ULT = {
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
export function bracketTax(income, table, f) {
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
// `interest` is the part of `ordinary` that is investment income, which also counts for the NIIT.
export function federalTax({ ordinary, ltcg = 0, interest = 0, ssGross = 0, joint, f, year, nSeniors = 0 }) {
  const k = joint ? "joint" : "single";
  const [t1, t2] = SS_TAX[k];
  const pi = ordinary + ltcg + 0.5 * ssGross;
  let taxableSS = 0;
  if (ssGross > 0) {
    if (pi > t2) taxableSS = Math.min(0.85 * ssGross, 0.85 * (pi - t2) + Math.min(0.5 * (t2 - t1), 0.5 * ssGross));
    else if (pi > t1) taxableSS = Math.min(0.5 * (pi - t1), 0.5 * ssGross);
  }
  const agi = ordinary + taxableSS + ltcg;
  const std = (STD_DED[k] + (joint ? EXTRA_STD_65.jointEach : EXTRA_STD_65.single) * nSeniors) * f;
  let ded = std;
  if (year <= SENIOR_DED.through && nSeniors > 0) {
    // $6,000 per eligible person, each reduced by 6% of income over the threshold (gone at $175k single / $250k joint).
    ded += Math.max(0, SENIOR_DED.amount - 0.06 * Math.max(0, agi - SENIOR_DED.phaseStart[k])) * nSeniors;
  }
  const ordInc = agi - ltcg;
  const ordTaxable = Math.max(0, ordInc - ded);
  const ltcgTaxable = Math.max(0, ltcg - Math.max(0, ded - Math.max(0, ordInc)));
  const ordTax = bracketTax(ordTaxable, BRACKETS[k], f);
  const niit = NIIT.rate * Math.min(ltcg + interest, Math.max(0, agi - NIIT.threshold[k]));
  // Long-term gains stack on top of ordinary taxable income.
  const [c0, c1] = LTCG[k];
  const lo = ordTaxable, hi = ordTaxable + ltcgTaxable;
  const band = (a, b) => Math.max(0, Math.min(hi, b) - Math.max(lo, a));
  const gainTax = band(c0 * f, c1 * f) * 0.15 + band(c1 * f, Infinity) * 0.20;
  const top = bracketTop(ordTaxable, BRACKETS[k], f);
  return { fed: ordTax + gainTax + niit, ordTax, gainTax, niit, taxableSS, agi, ordTaxable, marginal: top, std, senior: ded - std };
}
export function bracketTop(income, table, f) {
  let r = table[0][1];
  for (let i = 0; i < table.length; i++) if (income > table[i][0] * f) r = table[i][1];
  return r;
}
// Taxable income at which the 22% bracket ends (the ceiling of the "pre-tax first, to 22%" order, id "smart").
export const top22 = (joint, f) => (joint ? 218250 : 109125) * f;
