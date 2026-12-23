import { ODDS_BAR } from "../retireEngine.js";

export const BAR_PCT = Math.round(ODDS_BAR * 100);

// Three odds tiers, shown to the user: 85%+ on track · 70–84% borderline · under 70% at risk.
export const RISK_BAR = 0.70;

export const TIERS_TXT = `On track: ${BAR_PCT}%+ · borderline: ${Math.round(RISK_BAR * 100)}% to ${BAR_PCT - 1}% · at risk: under ${Math.round(RISK_BAR * 100)}%.`;

export const ORDERS = [
  {
    id: "conv",
    name: "Conventional",
    steps: [["Taxable", "X"], ["Pre-tax", "P"], ["Roth", "R"]],
    desc: "Spend brokerage savings first, then pre-tax accounts, saving tax-free Roth for last.",
  },
  {
    id: "smart",
    name: "Pre-tax first (to 22%)",
    steps: [["Pre-tax ≤22%", "P"], ["Taxable", "X"], ["Roth", "R"]],
    desc: "Fill up to the 22% bracket with pre-tax withdrawals before RMDs rise, then draw taxable and Roth. A rule of thumb, not an optimizer, so compare the tax on each card.",
  },
  {
    id: "prop",
    name: "Proportional",
    steps: null,
    desc: "Draw proportionally from taxable, pre-tax, and Roth each year to keep taxes steady.",
  },
];

export const SPEND_PRESETS = [
  { id: "lean", label: "Lean", pct: 50 },
  { id: "typical", label: "Typical", pct: 65 },
  { id: "comfortable", label: "Comfortable", pct: 80 },
];

// Fidelity's age-based savings guideline (multiples of salary): 1× at 30, 3× at 40, 6× at 50, 8× at 60, 10× at 67.
export const GUIDE = [[30, 1], [40, 3], [50, 6], [60, 8], [67, 10]];

export const guideMultiple = (age) => {
  if (age >= 67) return 10;
  if (age < 30) return Math.max(0, (age - 22) / 8);
  for (let i = 0; i < GUIDE.length - 1; i++) {
    const [a0, m0] = GUIDE[i], [a1, m1] = GUIDE[i + 1];
    if (age >= a0 && age <= a1) return m0 + ((m1 - m0) * (age - a0)) / (a1 - a0);
  }
  return 10;
};
