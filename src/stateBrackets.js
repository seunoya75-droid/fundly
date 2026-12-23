// 2026 state income-tax brackets for a single filer, from Tax Foundation, "State Individual Income Tax
// Rates and Brackets, 2026", updated in December 2026 for the retroactive 2026
// changes in Arkansas, Georgia, South Carolina, Utah and West Virginia. Each entry: [[rate %, income it starts at], ...], standard deduction,
// personal exemption, credit. Phase-outs, local taxes and retirement-income exclusions are not modeled.
// Used only to estimate an EFFECTIVE rate for retirement; 529 estimates use STATE_TAX's marginal rate.
export const REFERENCE_INCOME = 60000; // taxable retirement income other than Social Security

// phase = [from, to]: the standard deduction shrinks in a straight line to zero between these incomes.
const s = (brackets, ded = 0, exempt = 0, credit = 0, phase = null) => ({ brackets, ded, exempt, credit, phase });

export const STATE_BRACKETS = {
  AL: s([[2, 0], [4, 500], [5, 3000]], 3000, 1500),
  AZ: s([[2.5, 0]], 8350),
  AR: s([[2, 5600], [3, 11200], [3.4, 16000], [3.7, 26400]], 2470, 0, 29),
  CA: s([[1, 0], [2, 11079], [4, 26264], [6, 41452], [8, 57542], [9.3, 72724], [10.3, 371479], [11.3, 445771], [12.3, 742953], [13.3, 1000000]], 5540, 0, 153),
  CO: s([[4.4, 0]], 16100),
  CT: s([[2, 0], [4.5, 10000], [5.5, 50000], [6, 100000], [6.5, 200000], [6.9, 250000], [6.99, 500000]], 0, 15000),
  DE: s([[2.2, 2000], [3.9, 5000], [4.8, 10000], [5.2, 20000], [5.55, 25000], [6.6, 60000]], 3250, 0, 110),
  DC: s([[4, 0], [6, 10000], [6.5, 40000], [8.5, 60000], [9.25, 250000], [9.75, 500000], [10.75, 1000000]], 16100),
  GA: s([[4.99, 0]], 15000),
  HI: s([[1.4, 0], [3.2, 9600], [5.5, 14400], [6.4, 19200], [6.8, 24000], [7.2, 36000], [7.6, 48000], [7.9, 125000], [8.25, 175000], [9, 225000], [10, 275000], [11, 325000]], 4400, 1144),
  ID: s([[5.3, 4811]], 16100),
  IL: s([[4.95, 0]], 0, 2925),
  IN: s([[2.95, 0]], 0, 1000),
  IA: s([[3.8, 0]], 16100, 0, 40),
  KS: s([[5.2, 0], [5.58, 23000]], 3605, 9160),
  KY: s([[3.5, 0]], 3360),
  LA: s([[3, 0]], 12875),
  ME: s([[5.8, 0], [6.75, 27399], [7.15, 64849]], 8350, 5300),
  MD: s([[2, 0], [3, 1000], [4, 2000], [4.75, 3000], [5, 100000], [5.25, 125000], [5.5, 150000], [5.75, 250000], [6.25, 500000], [6.5, 1000000]], 3350, 3200),
  MA: s([[5, 0], [9, 1083150]], 0, 4400),
  MI: s([[4.25, 0]], 0, 5900),
  MN: s([[5.35, 0], [6.8, 33310], [7.85, 109430], [9.85, 203150]], 15300),
  MS: s([[4, 10000]], 2300, 6000),
  MO: s([[2, 1348], [2.5, 2696], [3, 4044], [3.5, 5392], [4, 6740], [4.5, 8088], [4.7, 9436]], 16100),
  MT: s([[4.7, 0], [5.65, 47500]], 16100),
  NE: s([[2.46, 0], [3.51, 4130], [4.55, 24760]], 8850, 0, 176),
  NJ: s([[1.4, 0], [1.75, 20000], [3.5, 35000], [5.53, 40000], [6.37, 75000], [8.97, 500000], [10.75, 1000000]], 0, 1000),
  NM: s([[1.5, 0], [3.2, 5500], [4.3, 16500], [4.7, 33500], [4.9, 66500], [5.9, 210000]], 16100),
  NY: s([[3.9, 0], [4.4, 8500], [5.15, 11700], [5.4, 13900], [5.9, 80650], [6.85, 215400], [9.65, 1077550], [10.3, 5000000], [10.9, 25000000]], 8000),
  NC: s([[3.99, 0]], 12750),
  ND: s([[1.95, 48475], [2.5, 244825]], 16100),
  OH: s([[2.75, 26050]], 0, 2400),
  OK: s([[2.5, 3750], [3.5, 4900], [4.5, 7200]], 6350, 1000),
  OR: s([[4.75, 0], [6.75, 4550], [8.75, 11400], [9.9, 125000]], 2910, 0, 256),
  PA: s([[3.07, 0]]),
  RI: s([[3.75, 0], [4.75, 82050], [5.99, 186450]], 11200, 5250),
  SC: s([[1.99, 0], [5.21, 30000]], 15000, 0, 0, [40000, 95000]),
  UT: s([[4.45, 0]]), // Utah's taxpayer credit phases out around this income and is left out
  VT: s([[3.35, 0], [6.6, 49400], [7.6, 119700], [8.75, 249700]], 7650, 5300),
  VA: s([[2, 0], [3, 3000], [5, 5000], [5.75, 17000]], 8750, 930),
  WV: s([[2.11, 0], [2.81, 10000], [3.16, 25000], [4.22, 40000], [4.58, 60000]], 0, 2000),
  WI: s([[3.5, 0], [4.4, 15110], [5.3, 51950], [7.65, 332720]], 13960, 700),
};

// Tax on the reference income as a percentage of it, to one decimal.
export function effectiveStateRate(code, income = REFERENCE_INCOME) {
  const t = STATE_BRACKETS[code];
  if (!t) return 0;
  const left = t.phase ? 1 - Math.min(1, Math.max(0, (income - t.phase[0]) / (t.phase[1] - t.phase[0]))) : 1;
  const taxable = Math.max(0, income - t.ded * left - t.exempt);
  let tax = 0;
  t.brackets.forEach(([rate, from], i) => {
    const to = i + 1 < t.brackets.length ? t.brackets[i + 1][1] : Infinity;
    if (taxable > from) tax += (Math.min(taxable, to) - from) * rate / 100;
  });
  return Math.round((Math.max(0, tax - t.credit) / income) * 1000) / 10;
}
