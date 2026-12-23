import { describe, it, expect } from "vitest";
import {
  realRate, fourYrFuture, project, finalBalance, solveMonthly, stateTaxSaving, clampTaxRate,
  encodeState, stripCollegeAnon, stripCollegeTemplate, parseHash, sanitizeBoot, csvCell, chartPeak, childDefaults, NAME_MAX,
} from "../../src/collegeMath.js";
import { COLLEGE, COLLEGE_INFL, STATE_TAX } from "../../src/College.jsx";
import { fmt } from "../../src/ui.jsx";

const isState = (c) => Object.prototype.hasOwnProperty.call(STATE_TAX, c);
const finite = (x) => typeof x === "number" && Number.isFinite(x);

describe("compounding and the solver", () => {
  it("0% return: no NaN/Infinity, balance is start + deposits", () => {
    const s = project(10, 1000, 100, 0);
    expect(s.every((p) => finite(p.balance) && finite(p.interest))).toBe(true);
    expect(finalBalance(10, 1000, 100, 0)).toBe(1000 + 100 * 96);
    expect(solveMonthly(10, 1000, 0, 1000 + 100 * 96)).toBeCloseTo(100, 6);
  });

  it("negative return (−5%) loses money and the solver still answers", () => {
    const end = finalBalance(5, 200000, 0, -5);
    expect(end).toBeLessThan(200000);
    expect(end).toBeCloseTo(200000 * Math.pow(0.95, 13), 4);
    const s = project(5, 200000, 100, -5);
    expect(s[s.length - 1].interest).toBeLessThan(0);
    const need = solveMonthly(5, 1000, -5, 50000);
    expect(need).toBeGreaterThan(0);
    expect(finalBalance(5, 1000, need, -5)).toBeCloseTo(50000, 4);
  });

  it("age 17 is a one-year (12-month) horizon", () => {
    const s = project(17, 0, 100, 6);
    expect(s.map((p) => p.age)).toEqual([17, 18]);
    const need = solveMonthly(17, 0, 6, 10000);
    expect(finalBalance(17, 0, need, 6)).toBeCloseTo(10000, 6);
  });

  it("start balance already at/above the goal needs $0/mo, never negative", () => {
    expect(solveMonthly(4, 500000, 7, 100000)).toBe(0);
    expect(solveMonthly(4, 100000, 0, 100000)).toBe(0);
  });

  it("no saving months left → null, not a division by zero", () => {
    expect(solveMonthly(18, 0, 7, 1000)).toBeNull();
  });

  it("realRate matches the Fisher formula", () => {
    expect(realRate(8, 2.5)).toBeCloseTo((1.08 / 1.025 - 1) * 100, 10);
    expect(realRate(8, 2.5)).toBeCloseTo(5.3659, 3);
    expect(realRate(3, 3)).toBeCloseTo(0, 12);
  });

  it("Today's $ projection keeps starting balance un-deflated and discounts each monthly deposit from its own month", () => {
    const lump = project(4, 10000, 0, 0, 2.5);
    expect(lump.every((p) => p.principal === 10000)).toBe(true);
    const lumpEnd = lump[lump.length - 1];
    expect(lumpEnd.balance).toBeCloseTo(10000 / Math.pow(1.025, 14), 6);
    expect(lumpEnd.interest).toBeCloseTo(lumpEnd.balance - 10000, 6);
    expect(lumpEnd.interest).toBeLessThan(0);

    const monthly = project(10, 5000, 300, 6, 3);
    let expectedPrin = 5000;
    for (let m = 1; m <= 96; m++) expectedPrin += 300 / Math.pow(1.03, m / 12);
    const end = monthly[monthly.length - 1];
    expect(end.principal).toBeCloseTo(expectedPrin, 6);
    expect(end.balance).toBeCloseTo(finalBalance(10, 5000, 300, 6) / Math.pow(1.03, 8), 6);
    expect(end.interest).toBeCloseTo(end.balance - end.principal, 6);
    for (let k = 1; k < monthly.length; k++) expect(monthly[k].principal).toBeGreaterThan(monthly[k - 1].principal);
  });

  it.each(Object.entries(COLLEGE))("fourYrFuture = sum of the 4 inflated years (%s)", (_tier, annual) => {
    for (const yrs of [0, 1, 10, 17]) {
      let hand = 0;
      for (let k = 0; k < 4; k++) hand += annual * Math.pow(1 + COLLEGE_INFL, yrs + k);
      expect(fourYrFuture(annual, yrs, COLLEGE_INFL)).toBeCloseTo(hand, 6);
    }
    expect(fourYrFuture(annual, 5, 0)).toBe(annual * 4); // no division by zero at g = 0
  });
});

describe("state 529 tax benefit", () => {
  it("perReturn deductions cap the household total (MN, NY)", () => {
    // the $250 middle credit beats the deduction at the default rate
    expect(stateTaxSaving(STATE_TAX.MN, [2000, 2000], true)).toBe(250);
    expect(stateTaxSaving(STATE_TAX.MN, [2000, 2000], false)).toBe(250);
    expect(stateTaxSaving(STATE_TAX.MN, [2000, 2000], true, 0.0985)).toBeCloseTo(3000 * 0.0985, 6); // deduction wins
    expect(stateTaxSaving(STATE_TAX.MN, [300], true)).toBeCloseTo(150, 6); // 50% of a small contribution
    expect(stateTaxSaving(STATE_TAX.NY, [8000, 8000], true)).toBeCloseTo(10000 * 0.0685, 6);
  });

  it("per-beneficiary caps apply to each child (GA deduction; UT, VT credits)", () => {
    expect(stateTaxSaving(STATE_TAX.GA, [10000, 2000], true)).toBeCloseTo((8000 + 2000) * 0.0499, 6);
    expect(stateTaxSaving(STATE_TAX.UT, [6000, 6000], true)).toBeCloseTo(2 * 227.84, 6);
    expect(stateTaxSaving(STATE_TAX.VT, [3000, 1000], true)).toBeCloseTo(300 + 100, 6);
  });

  it("household credits (IN, OR)", () => {
    expect(stateTaxSaving(STATE_TAX.IN, [5000, 5000], true)).toBe(1500);
    expect(stateTaxSaving(STATE_TAX.IN, [1000], true)).toBeCloseTo(200, 6);
    expect(stateTaxSaving(STATE_TAX.OR, [1000], true)).toBeCloseTo(250, 6); // middle 25% rate
    expect(stateTaxSaving(STATE_TAX.OR, [30000], true)).toBe(380);
  });

  it("uncapped (BIG) states deduct everything; 'none' states give nothing", () => {
    expect(stateTaxSaving(STATE_TAX.NM, [50000], true)).toBeCloseTo(50000 * 0.049, 6);
    expect(stateTaxSaving(STATE_TAX.TX, [5000], true)).toBe(0);
    expect(stateTaxSaving(STATE_TAX.CA, [5000], true)).toBe(0);
    expect(stateTaxSaving(STATE_TAX.MN, [0, 0], true)).toBe(0);
  });

  it("rate override is clamped to 0…15%", () => {
    expect(stateTaxSaving(STATE_TAX.NY, [5000], true, 0.05)).toBeCloseTo(250, 6);
    expect(stateTaxSaving(STATE_TAX.NY, [5000], true, -0.2)).toBe(0);
    expect(stateTaxSaving(STATE_TAX.NY, [5000], true, 5)).toBeCloseTo(5000 * 0.15, 6); // "500%"
  });

  it("clampTaxRate handles blanks, junk and out-of-range typing", () => {
    expect(clampTaxRate("")).toBeNull();
    expect(clampTaxRate("abc")).toBeNull();
    expect(clampTaxRate("7.5")).toBe(7.5);
    expect(clampTaxRate(500)).toBe(15);
    expect(clampTaxRate(-20)).toBe(0);
  });
});

describe("share links", () => {
  const legacy = { c: [childDefaults(0), childDefaults(1)], s: "In-state public", r: 8, i: 2.5, d: false, a: 0 };

  it("a plan with no state encodes exactly as before (old links and the clean default URL are unchanged)", () => {
    expect(encodeState({ ...legacy, ts: "", tj: true, tr: null })).toBe(btoa(JSON.stringify(legacy)));
  });

  it("round-trips state tax, custom goals and special-character names", () => {
    const plan = {
      c: [{ name: "Zoë \"Z\" O'Neil, 100%", age: 3, start: 1500, monthly: 250, lock: true, goalOverride: 123456 },
          { name: "🎓 Kai", age: 12, start: 0, monthly: 900, lock: false, goalOverride: null }],
      s: "Private", r: 6.5, i: 3, d: true, a: 25, ts: "MN", tj: false, tr: 7.85,
    };
    const back = parseHash("#p=" + encodeState(plan), isState);
    expect(back.c).toEqual(plan.c);
    expect([back.s, back.r, back.i, back.d, back.a]).toEqual(["Private", 6.5, 3, true, 25]);
    expect([back.ts, back.tj, back.tr]).toEqual(["MN", false, 7.85]);
  });

  it("stripCollegeTemplate removes personal names, balances, deposits, and custom goals while keeping structure and state tax", () => {
    const plan = {
      c: [
        { name: "Maya", age: 3, start: 42000, monthly: 950, lock: true, goalOverride: 250000 },
        { name: "Leo", age: 12, start: 85000, monthly: 1200, lock: false, goalOverride: 180000 },
      ],
      s: "Private", r: 6.5, i: 3, d: true, a: 25, ts: "NY", tj: false, tr: 7,
    };
    const tpl = stripCollegeTemplate(plan);
    expect(tpl.c.map((k) => k.name)).toEqual(["", ""]);
    expect(tpl.c.map((k) => k.age)).toEqual([3, 12]);
    expect(tpl.c.map((k) => k.lock)).toEqual([true, false]);
    expect(tpl.c.map((k) => k.goalOverride)).toEqual([null, null]);
    expect(tpl.c[0].start).toBe(childDefaults(0).start);
    expect(tpl.c[0].monthly).toBe(childDefaults(0).monthly);
    expect([tpl.s, tpl.r, tpl.i, tpl.d, tpl.a, tpl.ts, tpl.tj, tpl.tr]).toEqual(["Private", 6.5, 3, true, 25, "NY", false, 7]);
  });

  it("stripCollegeAnon removes child names while keeping balances, deposits, and custom goals", () => {
    const plan = {
      c: [{ name: "Maya", age: 3, start: 42000, monthly: 950, lock: true, goalOverride: 250000 }],
      s: "Private", r: 6.5, i: 3, d: true, a: 25, ts: "NY", tj: false, tr: 7,
    };
    const anon = stripCollegeAnon(plan);
    expect(anon.c[0]).toEqual({ ...plan.c[0], name: "" });
    expect([anon.s, anon.ts, anon.tr]).toEqual(["Private", "NY", 7]);
  });

  it("rejects oversized #p= hashes (>8192 chars)", () => {
    expect(parseHash("#p=" + "A".repeat(9000), isState)).toBeNull();
  });

  it("old URI-escaped links still decode", () => {
    const o = { ...legacy, c: [{ ...childDefaults(0), name: "Zoë" }] };
    const back = parseHash("#p=" + btoa(encodeURIComponent(JSON.stringify(o))), isState);
    expect(back.c[0].name).toBe("Zoë");
  });

  it("tampered values are clamped, never thrown", () => {
    const bad = {
      c: [{ name: "x".repeat(100), age: 99, start: -5, monthly: 1e12, lock: "yes", goalOverride: -1 }, "junk"],
      s: "Hogwarts", r: 999, i: -4, d: 1, a: 500, ts: "ZZ", tj: false, tr: 500,
    };
    const b = parseHash("#p=" + btoa(JSON.stringify(bad)), isState);
    expect(b.c[0]).toEqual({ name: "x".repeat(NAME_MAX), age: 17, start: 0, monthly: 1e9, lock: true, goalOverride: null });
    expect(b.c[1]).toEqual(childDefaults(1));
    expect([b.r, b.i, b.a]).toEqual([30, 0, 80]);
    expect([b.ts, b.tj, b.tr]).toEqual(["", true, null]); // unknown state drops the tax fields
    expect(sanitizeBoot({ c: [{}], ts: "NY", tr: 500 }, isState).tr).toBe(15);
    expect(sanitizeBoot({ c: [{}], ts: "NY", tr: "abc" }, isState).tr).toBeNull();
  });

  it.each(["#p=!!!", "#p=" + btoa("null"), "#p=" + btoa('{"c":[]}'), "#p=" + btoa(JSON.stringify({ c: [{}, {}, {}, {}, {}] })),
    "#p=" + btoa("[1,2]"), "#r=abc", "", null])("malformed hash %s → null", (h) => {
    expect(parseHash(h, isState)).toBeNull();
  });
});

describe("CSV", () => {
  it.each([["=SUM(A1)", "'=SUM(A1)"], ["-1+cmd|' /C calc'!A0", "'-1+cmd|' /C calc'!A0"], ["+A1", "'+A1"], ["@cmd", "'@cmd"], ["\tx", "'\tx"]])(
    "neutralizes formula prefix %j", (input, out) => expect(csvCell(input)).toBe(out));
  it.each([[-12345, "-12345"], ["-5", "-5"], ["+1.5", "+1.5"], [0, "0"]])("keeps plain number %j numeric", (v, out) => expect(csvCell(v)).toBe(out));
  it("quotes commas, quotes and newlines (RFC 4180)", () => {
    expect(csvCell('A, "B"')).toBe('"A, ""B"""');
    expect(csvCell("=1,2")).toBe("\"'=1,2\"");
    expect(csvCell("Ava")).toBe("Ava");
    expect(csvCell(null)).toBe("");
  });
  it("neutralizes leading whitespace or newline before a formula prefix and strips control chars in sanitizeBoot", () => {
    expect(csvCell(" =CMD()")).toBe("' =CMD()");
    expect(csvCell("\n=CMD()")).toBe('"\'\n=CMD()"');
    const clean = sanitizeBoot({ c: [{ name: "a\r\n=CMD|'/C calc'!A0" }] }, isState);
    expect(clean.c[0].name).not.toMatch(/[\r\n\t]/);
  });
});

describe("chart scale", () => {
  it("covers the peak, not just the age-18 balance (negative return)", () => {
    const s = project(5, 200000, 100, -5);
    expect(chartPeak([s])).toBeCloseTo(Math.max(...s.map((p) => Math.max(p.balance, p.principal))), 6);
    expect(chartPeak([s])).toBeGreaterThan(s[s.length - 1].balance);
    expect(chartPeak([[]])).toBe(1);
    // Combined view (contributions not drawn): only balances set the scale.
    expect(chartPeak([s], false)).toBeCloseTo(Math.max(...s.map((p) => p.balance)), 6);
  });

  it("fmt writes negatives with a leading minus sign", () => {
    expect(fmt(-99845.4)).toBe("−$99,845");
    expect(fmt(1234)).toBe("$1,234");
    expect(fmt(-0.2)).toBe("$0");
  });
});

describe("pinned assumptions", () => {
  it("college cost inflation is 5%/yr and four years of cost grow with it", () => {
    expect(COLLEGE_INFL).toBe(0.05);
    // $10,000 a year today, starting in 10 years, with 5% growth each year: sum of 10,000 × 1.05^(10..13)
    const want = [10, 11, 12, 13].reduce((a, n) => a + 10000 * Math.pow(1.05, n), 0);
    expect(fourYrFuture(10000, 10, COLLEGE_INFL)).toBeCloseTo(want, 4);
  });

  it("encodeState omits fee when 0, preserves fee when > 0, and sanitizeBoot clamps hostile fee values", () => {
    const base = { c: [childDefaults(0)], s: "In-state public", r: 7, i: 2.5, d: false, a: 0 };
    expect(encodeState({ ...base, f: 0 })).toBe(encodeState(base));
    const withFee = encodeState({ ...base, f: 0.45 });
    expect(parseHash("#p=" + withFee, isState).f).toBe(0.45);
    expect(sanitizeBoot({ c: [childDefaults(0)], f: 99 }, isState).f).toBe(5);
    expect(sanitizeBoot({ c: [childDefaults(0)], f: -2 }, isState).f).toBe(0);
  });
});
