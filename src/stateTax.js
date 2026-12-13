// ─────────────────────────────────────────────────────────────────────────────
// State 529 income-tax benefits. ESTIMATES for planning only — rules, caps and
// rates change; verify for your situation. Sources: savingforcollege.com,
// Tax Foundation (2026). Maintained via the annual refresh task.
//   type:       "deduction" | "credit" | "none"
//   capS/capJ:  annual contribution deductible, single / married-filing-jointly.
//               Per-beneficiary unless perReturn:true. BIG = effectively uncapped.
//   rate:       representative state marginal income-tax rate used to value a
//               deduction (the user can override to their own bracket).
//   pct/maxS/maxJ (credit states): credit = min(contributions × pct, max), per return.
//   parity:     deduction applies to any state's plan (else in-state plan only).
//   note:       extra condition surfaced in the UI.
// ─────────────────────────────────────────────────────────────────────────────
export const BIG = 1e9;

export const STATE_TAX = {
  AL: { name: "Alabama", type: "deduction", capS: 5000, capJ: 10000, rate: 0.05, perReturn: true },
  AK: { name: "Alaska", type: "none", note: "no state income tax" },
  AZ: { name: "Arizona", type: "deduction", capS: 2000, capJ: 4000, rate: 0.025, parity: true, perReturn: true },
  AR: { name: "Arkansas", type: "deduction", capS: 5000, capJ: 10000, rate: 0.039, parity: true, perReturn: true },
  CA: { name: "California", type: "none", note: "no 529 contribution deduction" },
  CO: { name: "Colorado", type: "deduction", capS: 26200, capJ: 39200, rate: 0.044 },
  CT: { name: "Connecticut", type: "deduction", capS: 5000, capJ: 10000, rate: 0.055, perReturn: true, note: "5-year carryforward" },
  DE: { name: "Delaware", type: "deduction", capS: 1000, capJ: 2000, rate: 0.066, perReturn: true, note: "AGI limits apply ($100k/$200k)" },
  DC: { name: "District of Columbia", type: "deduction", capS: 4000, capJ: 8000, rate: 0.085, perReturn: true },
  FL: { name: "Florida", type: "none", note: "no state income tax" },
  GA: { name: "Georgia", type: "deduction", capS: 4000, capJ: 8000, rate: 0.0519 },
  HI: { name: "Hawaii", type: "none", note: "no 529 contribution deduction" },
  ID: { name: "Idaho", type: "deduction", capS: 6000, capJ: 12000, rate: 0.053 },
  IL: { name: "Illinois", type: "deduction", capS: 10000, capJ: 20000, rate: 0.0495, perReturn: true },
  IN: { name: "Indiana", type: "credit", pct: 0.20, maxS: 1500, maxJ: 1500, rate: 0.0295 },
  IA: { name: "Iowa", type: "deduction", capS: 6100, capJ: 12200, rate: 0.038 },
  KS: { name: "Kansas", type: "deduction", capS: 3000, capJ: 6000, rate: 0.0558, parity: true },
  KY: { name: "Kentucky", type: "none", note: "no 529 contribution deduction" },
  LA: { name: "Louisiana", type: "deduction", capS: 2400, capJ: 4800, rate: 0.03, note: "unlimited carryforward" },
  ME: { name: "Maine", type: "deduction", capS: 1000, capJ: 1000, rate: 0.0715, parity: true, note: "AGI limits apply" },
  MD: { name: "Maryland", type: "deduction", capS: 2500, capJ: 5000, rate: 0.05, note: "state rate only (local tax adds), with a 10-year carryforward" },
  MA: { name: "Massachusetts", type: "deduction", capS: 1000, capJ: 2000, rate: 0.05, perReturn: true },
  MI: { name: "Michigan", type: "deduction", capS: 5000, capJ: 10000, rate: 0.0425, perReturn: true },
  MN: { name: "Minnesota", type: "deduction", capS: 1500, capJ: 3000, rate: 0.068, parity: true, perReturn: true, note: "or a credit up to $500 (income-based)" },
  MS: { name: "Mississippi", type: "deduction", capS: 10000, capJ: 20000, rate: 0.04, perReturn: true },
  MO: { name: "Missouri", type: "deduction", capS: 8000, capJ: 16000, rate: 0.047, parity: true, perReturn: true },
  MT: { name: "Montana", type: "deduction", capS: 4600, capJ: 9200, rate: 0.0565, parity: true, perReturn: true },
  NE: { name: "Nebraska", type: "deduction", capS: 10000, capJ: 10000, rate: 0.0455, perReturn: true },
  NV: { name: "Nevada", type: "none", note: "no state income tax" },
  NH: { name: "New Hampshire", type: "none", note: "no state income tax" },
  NJ: { name: "New Jersey", type: "deduction", capS: 10000, capJ: 10000, rate: 0.0637, perReturn: true, note: "gross income ≤ $200k" },
  NM: { name: "New Mexico", type: "deduction", capS: BIG, capJ: BIG, rate: 0.049 },
  NY: { name: "New York", type: "deduction", capS: 5000, capJ: 10000, rate: 0.0685, perReturn: true },
  NC: { name: "North Carolina", type: "none", note: "no 529 contribution deduction" },
  ND: { name: "North Dakota", type: "deduction", capS: 5000, capJ: 10000, rate: 0.0195, perReturn: true },
  OH: { name: "Ohio", type: "deduction", capS: 4000, capJ: 4000, rate: 0.0275, parity: true, note: "per beneficiary, with unlimited carryforward" },
  OK: { name: "Oklahoma", type: "deduction", capS: 10000, capJ: 20000, rate: 0.045, note: "5-year carryforward" },
  OR: { name: "Oregon", type: "credit", pct: 0.05, maxS: 180, maxJ: 360, rate: 0.099, note: "refundable credit, income-dependent" },
  PA: { name: "Pennsylvania", type: "deduction", capS: 19000, capJ: 38000, rate: 0.0307, parity: true },
  RI: { name: "Rhode Island", type: "deduction", capS: 500, capJ: 1000, rate: 0.0475, perReturn: true, note: "unlimited carryforward" },
  SC: { name: "South Carolina", type: "deduction", capS: BIG, capJ: BIG, rate: 0.062 },
  SD: { name: "South Dakota", type: "none", note: "no state income tax" },
  TN: { name: "Tennessee", type: "none", note: "no state income tax" },
  TX: { name: "Texas", type: "none", note: "no state income tax" },
  UT: { name: "Utah", type: "credit", pct: 0.0445, maxS: 113.92, maxJ: 227.84, rate: 0.045, perReturn: false },
  VT: { name: "Vermont", type: "credit", pct: 0.10, maxS: 250, maxJ: 500, rate: 0.066, perReturn: false },
  VA: { name: "Virginia", type: "deduction", capS: 4000, capJ: 4000, rate: 0.0575, note: "per account, with unlimited carryforward" },
  WA: { name: "Washington", type: "none", note: "no state income tax" },
  WV: { name: "West Virginia", type: "deduction", capS: BIG, capJ: BIG, rate: 0.0482, note: "5-year carryforward" },
  WI: { name: "Wisconsin", type: "deduction", capS: 5280, capJ: 5280, rate: 0.053, note: "unlimited carryforward" },
  WY: { name: "Wyoming", type: "none", note: "no state income tax" },
};

export const stateSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const SLUG_TO_CODE = Object.assign(
  Object.create(null),
  Object.fromEntries(Object.entries(STATE_TAX).map(([code, info]) => [stateSlug(info.name), code]))
);

export const stateCodeBySlug = (slug) => SLUG_TO_CODE[String(slug || "").toLowerCase()] || null;

// ── Retirement state income-tax metadata (2026, Tax Foundation) ───────────────
// Four taxed states have no 529 deduction (so STATE_TAX omits `rate`); supply their
// representative 2026 income-tax rates here so all 50 states + DC are covered.
const EXTRA_INCOME_RATES = {
  CA: 0.093,   // 9.3% middle-upper bracket (~$71k–$360k single / $141k–$721k joint)
  HI: 0.079,   // 7.9% middle retiree bracket
  KY: 0.035,   // 3.5% flat (2026)
  NC: 0.0399,  // 3.99% flat (2026)
};
export const NO_INCOME_TAX_STATES = new Set(["AK", "FL", "NV", "NH", "SD", "TN", "TX", "WA", "WY"]);
export const RETIREMENT_EXEMPT_STATES = new Set(["IL", "IA", "MS", "PA"]);
export const COMMUNITY_PROPERTY_STATES = new Set(["AZ", "CA", "ID", "LA", "NV", "NM", "TX", "WA", "WI"]);
export const SS_TAXING_STATES = new Set(["CO", "CT", "MN", "MT", "NM", "RI", "UT", "VT"]);

const roundPct = (r) => Math.round(r * 10000) / 100;

export function retirementStateInfo(code) {
  const k = typeof code === "string" ? code.toUpperCase() : "";
  if (!Object.prototype.hasOwnProperty.call(STATE_TAX, k)) return null;
  const base = STATE_TAX[k];
  const noIncomeTax = NO_INCOME_TAX_STATES.has(k);
  const retExempt = RETIREMENT_EXEMPT_STATES.has(k);
  const rawRate = noIncomeTax ? 0 : (base.rate ?? EXTRA_INCOME_RATES[k] ?? 0);
  const wageRatePct = roundPct(rawRate);
  const ratePct = noIncomeTax || retExempt ? 0 : wageRatePct;
  return {
    code: k,
    name: base.name,
    ratePct,
    wageRatePct,
    noIncomeTax,
    retExempt,
    // Iowa's age threshold is 55; age 60 is a conservative proxy for early-distribution/plan tests in MS and PA.
    retExemptAge: k === "IA" ? 55 : (k === "MS" || k === "PA" ? 60 : null),
    communityProp: COMMUNITY_PROPERTY_STATES.has(k),
    taxesSS: SS_TAXING_STATES.has(k),
  };
}

export const RETIREMENT_STATES = Object.keys(STATE_TAX)
  .map(retirementStateInfo)
  .sort((a, b) => a.name.localeCompare(b.name));
