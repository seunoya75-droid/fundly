// 2026 state rules for Social Security and retirement income, applied to the preset state rate.
// Sources (checked Dec 2026): state-by-state summaries at simretire.com/guides/state-taxes-on-retirement-income,
// clearmoneyguide.com/state-tax-on-401k-and-ira-withdrawals and benefitsusa.org/en/blog/states-that-tax-social-security.
// These are summaries, not the statutes: recheck with each state's revenue department in the annual refresh.
// Every state with a rule here, and IL, IA, MS and PA, was checked against official state pages or statute on
// Dec 23, 2026, and the other taxing states were checked for general private-retirement breaks
// (docs/validation/2026-12-23-state-rules.md says how deeply).
// Simplified on purpose, leaning toward more tax: small income-tested breaks, credits and government-pension
// rules are left out. IL, IA, MS and PA exempt retirement income and are handled in the engine.
// Dollar limits that states index by law are multiplied by `f`; the rest stay fixed.

const by = (joint, single, couple) => (joint ? couple : single);
const fade = (x, from, to) => Math.min(1, Math.max(0, (to - x) / (to - from))); // 1 below `from`, 0 above `to`

// Connecticut's share of retirement income still deductible: fixed steps (not indexed). Single bands are half as
// wide as joint ones, so single income over $75,000 counts double against the joint table.
const CT_STEPS = [[5000, 0.85], [10000, 0.7], [15000, 0.55], [20000, 0.4], [25000, 0.25], [30000, 0.1], [40000, 0.05], [50000, 0.025]];
const ctShare = (agi, joint) => {
  const over = joint ? agi - 100000 : (agi - 75000) * 2;
  return over < 0 ? 1 : (CT_STEPS.find(([to]) => over < to)?.[1] ?? 0);
};

// cap(person, ctx): the most retirement income (pre-tax withdrawals + pension) one person can exclude.
const perPerson = (cap) => (c) => c.people.reduce((s, p) => s + (p ? Math.min(p.draw + p.pension, cap(p, c)) : 0), 0);

export const STATE_RETIREMENT_RULES = {
  AL: { note: "Pensions are exempt, plus $6,000 of other retirement income from age 65.",
    exclude: (c) => c.people.reduce((s, p) => s + (p ? p.pension + (p.age >= 65 ? Math.min(p.draw, 6000) : 0) : 0), 0) },
  AR: { note: "Up to $6,000 of retirement income per person is excluded.",
    exclude: perPerson((p) => (p.age >= 59.5 ? 6000 : Math.min(6000, p.pension))) },
  CO: { note: "Social Security is deductible from 65 (55 to 64 under an income limit), and up to $24,000 of retirement income is excluded ($20,000 before 65).",
    // Social Security subtracted counts against the same per-person limit.
    exclude: (c) => c.people.reduce((s, p) => {
      if (!p || p.age < 55) return s;
      const cap = p.age >= 65 ? 24000 : 20000;
      // Over the income limit, up to $20,000 of Social Security still counts against the same cap (ss() taxes the rest).
      return s + Math.min(p.draw + p.pension, Math.max(0, cap - p.taxableSS));
    }, 0),
    ss: (c) => c.people.reduce((s, p) => {
      if (!p || p.age >= 65) return s;
      if (p.age < 55) return s + p.taxableSS;
      return s + (c.agi <= by(c.joint, 75000, 95000) ? 0 : Math.max(0, p.taxableSS - 20000));
    }, 0) },
  CT: { note: "Retirement income and Social Security are exempt under $75,000 single or $100,000 joint, phasing out quickly above.",
    exclude: (c) => ctShare(c.agi, c.joint) * perPerson(() => Infinity)(c),
    ss: (c) => (c.agi < by(c.joint, 75000, 100000) ? 0 : Math.min(c.taxableSS, 0.25 * c.ssGross)) },
  DE: { note: "From 60, up to $12,500 per person of retirement income, interest and gains is excluded. Before 60, up to $2,000 of pension.",
    exclude: (c) => {
      let used = 0, spare = 0; // `spare` is unused 60+ limit, which interest and gains can fill
      for (const p of c.people) {
        if (!p) continue;
        if (p.age < 60) { used += Math.min(p.pension, 2000); continue; }
        const own = Math.min(p.draw + p.pension, 12500);
        used += own;
        spare += 12500 - own;
      }
      return used + Math.min(spare, c.investment);
    } },
  // Ga. Comp. R. & Regs. 560-7-4-.02: each spouse qualifies separately, and jointly held income is split 50/50.
  GA: { note: "Up to $35,000 per person at 62 to 64, and $70,000 from 65, including half each of a couple’s interest and gains. Spouses can’t share limits.",
    exclude: (c) => {
      const share = c.investment / c.people.filter(Boolean).length;
      return c.people.reduce((s, p) => {
        const cap = !p ? 0 : p.age >= 65 ? 70000 : p.age >= 62 ? 35000 : 0;
        return s + (cap ? Math.min(cap, p.draw + p.pension + share) : 0);
      }, 0);
    } },
  // TIR 96-5: pensions and the employer-funded part of a plan are excluded; the person's own deferrals and IRAs are not.
  HI: { note: "Employer pensions are exempt, and so is the employer-funded part of pre-tax withdrawals from age 59½. Your own contributions are taxed, and today's balance is counted as yours.",
    exclude: (c) => c.people.reduce((s, p) => s + (p ? p.pension + (p.age >= 59.5 ? p.draw * (p.empShare || 0) : 0) : 0), 0) },
  KY: { note: "Up to $31,110 of retirement income per person is excluded.", exclude: perPerson(() => 31110) },
  LA: { note: "Up to $12,000 of retirement income per person is excluded from age 65.",
    exclude: perPerson((p, c) => (p.age >= 65 ? 12000 * c.f : 0)) },
  MD: { note: "From 65, employer-plan income up to $40,600 less Social Security is excluded. IRAs don’t qualify in law; this plan treats pre-tax savings as employer-plan money.",
    exclude: perPerson((p, c) => (p.age >= 65 ? Math.max(0, 40600 * c.f - p.ss) : 0)) },
  // 36 M.R.S. §5122(2)(M-3): the whole deduction shrinks evenly over $100,000 of federal AGI above the threshold.
  ME: { note: "Up to $49,824 of retirement income per person is excluded, less Social Security. It phases out above $125,000 single or $250,000 joint.",
    exclude: (c) => {
      const start = by(c.joint, 125000, 250000) * c.f;
      return fade(c.agi, start, start + 100000) * perPerson((p) => Math.max(0, 49824 * c.f - p.ss))(c);
    } },
  MI: { note: "Up to $67,610 single or $135,220 joint of retirement income is excluded.",
    exclude: (c) => Math.min(by(c.joint, 67610, 135220) * c.f, perPerson(() => Infinity)(c)) },
  MN: { note: "Social Security is exempt under about $86,000 single or $111,000 joint, phasing out above.",
    ss: (c) => c.taxableSS * Math.min(1, 0.1 * Math.ceil(Math.max(0, c.agi - by(c.joint, 86410, 110780) * c.f) / (4000 * c.f))) },
  MT: { note: "Federally taxable Social Security is taxed, less a subtraction of at least $5,660 per person from 65.",
    exclude: (c) => c.people.reduce((s, p) => s + (p && p.age >= 65 ? 5660 * c.f : 0), 0), ss: (c) => c.taxableSS },
  NJ: { note: "From 62, up to $75,000 single or $100,000 joint is excluded when income is $100,000 or less, with less up to $150,000.",
    exclude: (c) => {
      const eligible = c.people.reduce((s, p) => s + (p && p.age >= 62 ? p.draw + p.pension : 0), 0);
      const income = c.agi - c.taxableSS;
      if (income <= 100000) return Math.min(by(c.joint, 75000, 100000), eligible);
      if (income <= 125000) return by(c.joint, 0.375, 0.5) * eligible;
      return income <= 150000 ? by(c.joint, 0.1875, 0.25) * eligible : 0;
    } },
  NM: { note: "Social Security is exempt under $100,000 single or $150,000 joint.",
    ss: (c) => (c.agi <= by(c.joint, 100000, 150000) ? 0 : c.taxableSS) },
  NY: { note: "Up to $20,000 of retirement income per person is excluded from age 59½.",
    exclude: perPerson((p) => (p.age >= 59.5 ? 20000 : 0)) },
  OK: { note: "Up to $10,000 of retirement income per person is excluded.", exclude: perPerson(() => 10000) },
  RI: { note: "Under the income limit, Social Security is exempt at any age, and from 67 so is up to $50,000 of retirement income per person. IRAs don’t qualify in law; this plan treats pre-tax savings as employer-plan money.",
    exclude: (c) => (c.agi <= by(c.joint, 110500, 138100) * c.f ? perPerson((p) => (p.age >= 67 ? 50000 * c.f : 0))(c) : 0),
    ss: (c) => (c.agi <= by(c.joint, 110500, 138100) * c.f ? 0 : c.taxableSS) }, // no age test from 2027
  SC: { note: "Up to $3,000 of retirement income per person before 65 is excluded. From 65, up to $15,000 per person of any income is, including the retirement deduction.",
    // The under-65 deduction is for that person's own retirement income. The 65+ one covers the household's other income too.
    exclude: (c) => {
      let young = 0, cap = 0, income = c.investment;
      for (const p of c.people) {
        if (!p) continue;
        income += p.draw + p.pension;
        if (p.age >= 65) cap += 15000;
        else young += Math.min(p.draw + p.pension, 3000);
      }
      return young + Math.min(cap, income - young);
    } },
  UT: { note: "A credit offsets tax on Social Security under $54,000 single or $90,000 joint, fading above.",
    ss: (c) => (c.rate > 0 ? Math.min(c.taxableSS, 0.025 * Math.max(0, c.agi - by(c.joint, 54000, 90000)) / c.rate) : 0) },
  VA: { note: "A $12,000 deduction per person from 65, reduced dollar for dollar over $50,000 single or $75,000 joint.",
    exclude: (c) => {
      const max = c.people.reduce((s, p) => s + (p && p.age >= 65 ? 12000 : 0), 0);
      const room = Math.max(0, max - Math.max(0, c.agi - c.taxableSS - by(c.joint, 50000, 75000)));
      return Math.min(room, perPerson(() => Infinity)(c));
    } },
  VT: { note: "Social Security is exempt under $55,000 single or $70,000 joint, phasing out over the next $10,000.",
    ss: (c) => c.taxableSS * (1 - fade(c.agi, by(c.joint, 55000, 70000), by(c.joint, 65000, 80000))) },
  WI: { note: "Up to $24,000 of retirement income per person is excluded from age 67.",
    exclude: perPerson((p) => (p.age >= 67 ? 24000 : 0)) },
  WV: { note: "Up to $8,000 of retirement income per person is excluded from age 65, less any Social Security left out of state income.",
    exclude: perPerson((p) => (p.age >= 65 ? Math.max(0, 8000 - p.taxableSS) : 0)) },
};

// Change to the state's taxable base: `exclude` comes off retirement income, `ss` (taxable Social Security) goes on.
// people[i] is null once that person has died; `draw` is their share of this year's taxed withdrawals.
export function stateRetirementAdjustment(code, { joint, f, rate, people, investment, agi, taxableSS, ssGross }) {
  const rule = STATE_RETIREMENT_RULES[code];
  if (!rule) return { exclude: 0, ss: 0 };
  const ctx = {
    joint, f, rate, investment, agi, taxableSS, ssGross,
    people: people.map((p) => p && { ...p, taxableSS: ssGross > 0 ? taxableSS * p.ss / ssGross : 0 }),
  };
  return { exclude: rule.exclude ? rule.exclude(ctx) : 0, ss: rule.ss ? rule.ss(ctx) : 0 };
}
