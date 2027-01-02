// 2027 state income-tax brackets (single filer first, joint below). Base: Tax Foundation, "State Individual Income Tax
// Rates and Brackets, 2026", with its retroactive 2026 changes, then the changes for 2027 checked in January 2027:
// Colorado (Amendment 87, Legislative Council ballot book), Hawaii (SB3125 CD1 and Act 46 deduction), Maine
// (2% surcharge), Mississippi, Indiana, New York, North Carolina (S.L. 2026-41), Rhode Island (1% surtax), Montana
// (revenue.mt.gov, HB 337) and Nebraska (2027 Form 1040N-ES). Indexed amounts not yet published for 2027 keep their
// 2026 values. Georgia's 2027 cut depends on a revenue test that was not confirmed, so 4.99% stays. Each entry:
// [[rate %, income it starts at], ...], standard deduction, personal exemption, credit. Local taxes are not modeled;
// retirement-income exclusions are in stateRetirement.js. The age and high-income rules below the tables are applied
// when the caller passes the household's details.
// Used by the retirement engine for a chosen state (unless the user types their own flat rate); 529 estimates
// use STATE_TAX's marginal rate.
export const REFERENCE_INCOME = 60000; // taxable retirement income other than Social Security

// phase = [from, to]: the standard deduction shrinks in a straight line to zero between these incomes.
const s = (brackets, ded = 0, exempt = 0, credit = 0, phase = null) => ({ brackets, ded, exempt, credit, phase });

export const STATE_BRACKETS = {
  AL: s([[2, 0], [4, 500], [5, 3000]], 3000, 1500),
  AZ: s([[2.5, 0]], 8350),
  AR: s([[2, 5600], [3, 11200], [3.4, 16000], [3.7, 26400]], 2470, 0, 29),
  CA: s([[1, 0], [2, 11456], [4, 27157], [6, 42861], [8, 59498], [9.3, 75197], [10.3, 384109], [11.3, 460927], [12.3, 768213], [13.3, 1000000]], 5900, 0, 158), // FTB 2026 indexed amounts
  CO: s([[3.7, 0], [4.2, 25000], [4.4, 100000], [7.4, 500000], [7.9, 750000], [8.4, 1000000]], 16100),
  CT: s([[2, 0], [4.5, 10000], [5.5, 50000], [6, 100000], [6.5, 200000], [6.9, 250000], [6.99, 500000]], 0, 15000),
  DE: s([[2.2, 2000], [3.9, 5000], [4.8, 10000], [5.2, 20000], [5.55, 25000], [6.6, 60000]], 3250, 0, 110),
  DC: s([[4, 0], [6, 10000], [6.5, 40000], [8.5, 60000], [9.25, 250000], [9.75, 500000], [10.75, 1000000]], 16100),
  GA: s([[4.99, 0]], 15000),
  HI: s([[1.4, 0], [2.5, 14400], [5, 19200], [6.4, 24000], [6.8, 36000], [7.2, 48000], [7.6, 125000], [8.25, 175000], [9, 225000], [10, 275000], [11, 325000], [13, 500000]], 8000, 1144),
  ID: s([[5.3, 4811]], 16100),
  IL: s([[4.95, 0]], 0, 2925),
  IN: s([[2.9, 0]], 0, 1000),
  IA: s([[3.8, 0]], 16100, 0, 40),
  KS: s([[5.2, 0], [5.58, 23000]], 3605, 9160),
  KY: s([[3.5, 0]], 3360),
  LA: s([[3, 0]], 12875),
  ME: s([[5.8, 0], [6.75, 27399], [7.15, 64849], [9.15, 1000000]], 8350, 5300),
  MD: s([[2, 0], [3, 1000], [4, 2000], [4.75, 3000], [5, 100000], [5.25, 125000], [5.5, 150000], [5.75, 250000], [6.25, 500000], [6.5, 1000000]], 3350, 3200),
  MA: s([[5, 0], [9, 1083150]], 0, 4400),
  MI: s([[4.25, 0]], 0, 5900),
  MN: s([[5.35, 0], [6.8, 33310], [7.85, 109430], [9.85, 203150]], 15300),
  MS: s([[3.75, 10000]], 2300, 6000),
  MO: s([[2, 1348], [2.5, 2696], [3, 4044], [3.5, 5392], [4, 6740], [4.5, 8088], [4.7, 9436]], 16100),
  MT: s([[4.7, 0], [5.4, 65000]], 16100),
  NE: s([[2.46, 0], [3.51, 4270], [3.99, 25570]], 9100, 0, 181),
  NJ: s([[1.4, 0], [1.75, 20000], [3.5, 35000], [5.53, 40000], [6.37, 75000], [8.97, 500000], [10.75, 1000000]], 0, 1000),
  NM: s([[1.5, 0], [3.2, 5500], [4.3, 16500], [4.7, 33500], [4.9, 66500], [5.9, 210000]], 16100),
  NY: s([[3.8, 0], [4.3, 8500], [5.05, 11700], [5.3, 13900], [5.8, 80650], [6.85, 215400], [9.65, 1077550], [10.3, 5000000], [10.9, 25000000]], 8000),
  NC: s([[3.49, 0]], 12750),
  ND: s([[1.95, 48475], [2.5, 244825]], 16100),
  OH: s([[2.75, 26050]], 0, 2400),
  OK: s([[2.5, 3750], [3.5, 4900], [4.5, 7200]], 6350, 1000),
  OR: s([[4.75, 0], [6.75, 4550], [8.75, 11400], [9.9, 125000]], 2910, 0, 256),
  PA: s([[3.07, 0]]),
  RI: s([[3.75, 0], [4.75, 82050], [5.99, 186450], [6.99, 1000000]], 11200, 5250),
  SC: s([[1.99, 0], [5.21, 30000]], 15000, 0, 0, [40000, 95000]),
  UT: s([[4.45, 0]]), // Utah's taxpayer credit phases out around this income and is left out
  VT: s([[3.35, 0], [6.6, 49400], [7.6, 119700], [8.75, 249700]], 7650, 5300),
  VA: s([[2, 0], [3, 3000], [5, 5000], [5.75, 17000]], 8750, 930),
  WV: s([[2.11, 0], [2.81, 10000], [3.16, 25000], [4.22, 40000], [4.58, 60000]], 0, 2000),
  WI: s([[3.5, 0], [4.4, 15110], [5.3, 51950], [7.65, 332720]], 13960, 700),
};

// Married filing jointly, same sources (South Carolina's joint deduction: SC DOR information letter 26-20).
export const STATE_BRACKETS_JOINT = {
  AL: s([[2, 0], [4, 1000], [5, 6000]], 8500, 3000),
  AZ: s([[2.5, 0]], 16700),
  AR: s([[2, 5600], [3, 11200], [3.4, 16000], [3.7, 26400]], 4940, 0, 58),
  CA: s([[1, 0], [2, 22912], [4, 54314], [6, 85722], [8, 118996], [9.3, 150394], [10.3, 768218], [11.3, 921854], [12.3, 1000000], [13.3, 1536426]], 11800, 0, 316),
  CO: s([[3.7, 0], [4.2, 25000], [4.4, 100000], [7.4, 500000], [7.9, 750000], [8.4, 1000000]], 32200),
  CT: s([[2, 0], [4.5, 20000], [5.5, 100000], [6, 200000], [6.5, 400000], [6.9, 500000], [6.99, 1000000]], 0, 24000),
  DE: s([[2.2, 2000], [3.9, 5000], [4.8, 10000], [5.2, 20000], [5.55, 25000], [6.6, 60000]], 6500, 0, 220),
  DC: s([[4, 0], [6, 10000], [6.5, 40000], [8.5, 60000], [9.25, 250000], [9.75, 500000], [10.75, 1000000]], 32200),
  GA: s([[4.99, 0]], 30000),
  HI: s([[1.4, 0], [2.5, 28800], [5, 38400], [6.4, 48000], [6.8, 72000], [7.2, 96000], [7.6, 250000], [8.25, 350000], [9, 450000], [10, 550000], [11, 650000], [13, 1000000]], 16000, 2288),
  ID: s([[5.3, 9622]], 32200),
  IL: s([[4.95, 0]], 0, 5850),
  IN: s([[2.9, 0]], 0, 2000),
  IA: s([[3.8, 0]], 32200, 0, 80),
  KS: s([[5.2, 0], [5.58, 46000]], 8240, 18320),
  KY: s([[3.5, 0]], 3360),
  LA: s([[3, 0]], 25750),
  ME: s([[5.8, 0], [6.75, 54849], [7.15, 129749], [9.15, 1500000]], 16700, 10600),
  MD: s([[2, 0], [3, 1000], [4, 2000], [4.75, 3000], [5, 150000], [5.25, 175000], [5.5, 225000], [5.75, 300000], [6.25, 600000], [6.5, 1200000]], 6700, 6400),
  MA: s([[5, 0], [9, 1083150]], 0, 8800),
  MI: s([[4.25, 0]], 0, 11800),
  MN: s([[5.35, 0], [6.8, 48700], [7.85, 193480], [9.85, 337930]], 30600),
  MS: s([[3.75, 10000]], 4600, 12000),
  MO: s([[2, 1348], [2.5, 2696], [3, 4044], [3.5, 5392], [4, 6740], [4.5, 8088], [4.7, 9436]], 32200),
  MT: s([[4.7, 0], [5.4, 130000]], 32200),
  NE: s([[2.46, 0], [3.51, 8520], [3.99, 51150]], 18200, 0, 362),
  NJ: s([[1.4, 0], [1.75, 20000], [2.45, 50000], [3.5, 70000], [5.53, 80000], [6.37, 150000], [8.97, 500000], [10.75, 1000000]], 0, 2000),
  NM: s([[1.5, 0], [3.2, 8000], [4.3, 25000], [4.7, 50000], [4.9, 100000], [5.9, 315000]], 32200),
  NY: s([[3.8, 0], [4.3, 17150], [5.05, 23600], [5.3, 27900], [5.8, 161550], [6.85, 323200], [9.65, 2155350], [10.3, 5000000], [10.9, 25000000]], 16050),
  NC: s([[3.49, 0]], 25500),
  ND: s([[1.95, 80975], [2.5, 298075]], 32200),
  OH: s([[2.75, 26050]], 0, 4800),
  OK: s([[2.5, 7500], [3.5, 9800], [4.5, 14400]], 12700, 2000),
  OR: s([[4.75, 0], [6.75, 9100], [8.75, 22800], [9.9, 250000]], 5820, 0, 512),
  PA: s([[3.07, 0]]),
  RI: s([[3.75, 0], [4.75, 82050], [5.99, 186450], [6.99, 1000000]], 22400, 10500),
  SC: s([[1.99, 0], [5.21, 30000]], 30000, 0, 0, [80000, 190000]),
  UT: s([[4.45, 0]]),
  VT: s([[3.35, 0], [6.6, 82500], [7.6, 199450], [8.75, 304000]], 15300, 10600),
  VA: s([[2, 0], [3, 3000], [5, 5000], [5.75, 17000]], 17500, 1860),
  WV: s([[2.11, 0], [2.81, 10000], [3.16, 25000], [4.22, 40000], [4.58, 60000]], 0, 4000),
  WI: s([[3.5, 0], [4.4, 20150], [5.3, 69260], [7.65, 443630]], 25840, 1400),
};

// States that use the current federal deductions. "all": they start from federal taxable income, so the basic,
// 65+ and $6,000 senior deductions all count. "std": they copy the federal standard deduction (with the 65+
// amount) but not the senior deduction. DC, Arizona and South Carolina keep their own figures above.
export const FEDERAL_DEDUCTION_STATES = { CO: "all", ID: "all", IA: "all", MT: "all", ND: "all", MO: "std", NM: "std" };

// The deduction, exemption and credit after a state's age and high-income rules. Amounts are in today's
// (tax-year) dollars, like the tables; `agi` is in the same terms, `nominalAgi` is for limits set in law
// that don't rise with inflation.
function adjusted(code, t, { joint, f, agi, nominalAgi, seniors, fed }) {
  let { ded, exempt, credit } = t;
  const conforms = FEDERAL_DEDUCTION_STATES[code];
  if (conforms && fed) {
    let std = fed.std / f;
    // Colorado, 2026 on: over $300,000 of AGI only $1,000 ($2,000 joint) of the standard deduction stays.
    if (code === "CO" && nominalAgi > 300000) std = Math.min(std, joint ? 2000 : 1000);
    ded = std + (conforms === "all" ? fed.senior / f : 0);
  }
  if (code === "MN") {
    ded += seniors * (joint ? 1600 : 2000);
    const cut = 0.03 * Math.max(0, Math.min(agi, 337800) - 244400) + 0.10 * Math.max(0, agi - 337800);
    ded -= Math.min(0.8 * ded, cut);
  }
  if (code === "IL") {
    exempt += seniors * (1000 / f);
    if (nominalAgi > (joint ? 500000 : 250000)) exempt = 0;
  }
  if (code === "CA") {
    const n = (joint ? 2 : 1) + seniors; // personal credits plus one more for each person 65+
    const over = Math.max(0, agi - (joint ? 521561 : 260778));
    credit = Math.max(0, 158 * n - 6 * Math.ceil(over / 2500) * n);
  }
  return { ded, exempt, credit };
}

// Colorado's 2027 brackets are fixed dollar amounts: inflation does not move them.
export const UNINDEXED_BRACKETS = new Set(["CO"]);

// Tax on `income` under a state's brackets. `f` scales the dollar thresholds with inflation (most states index
// theirs; holding them fixed would overstate tax decades out). `agi`, `seniors` and `fed` (the federal
// standard and senior deductions) switch on the age and income rules; without them it is the plain table.
export function stateIncomeTax(code, income, { joint = false, f = 1, agi = 0, seniors = 0, fed = null } = {}) {
  const t = (joint ? STATE_BRACKETS_JOINT : STATE_BRACKETS)[code];
  if (!t || income <= 0) return 0;
  const real = income / f;
  const left = t.phase ? 1 - Math.min(1, Math.max(0, (real - t.phase[0]) / (t.phase[1] - t.phase[0]))) : 1;
  const { ded, exempt, credit } = adjusted(code, t, { joint, f, agi: agi / f, nominalAgi: agi, seniors, fed });
  const taxable = Math.max(0, real - ded * left - exempt);
  let tax = 0;
  const fixed = UNINDEXED_BRACKETS.has(code) ? f : 1; // in the same deflated terms as `taxable`
  t.brackets.forEach(([rate, start], i) => {
    const from = start / fixed, to = i + 1 < t.brackets.length ? t.brackets[i + 1][1] / fixed : Infinity;
    if (taxable > from) tax += (Math.min(taxable, to) - from) * rate / 100;
  });
  return Math.max(0, tax - credit) * f;
}

// Tax on the reference income as a percentage of it, to one decimal.
export function effectiveStateRate(code, income = REFERENCE_INCOME) {
  return Math.round((stateIncomeTax(code, income) / income) * 1000) / 10;
}
