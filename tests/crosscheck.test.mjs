// Cross-check: results compared with independent arithmetic and published figures, not with the engine's own code.
// Each case states where its expected value comes from; docs/validation/2026-12-09-crosscheck.md lists them.
import { effectiveStateRate, stateIncomeTax } from "../src/stateBrackets.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "../src/retireEngine.js";
import * as CM from "../src/collegeMath.js";
import { stateTaxSaving } from "../src/collegeMath.js";
import { STATE_TAX, retirementStateInfo } from "../src/stateTax.js";
import { RETIREMENT_DATA_YEAR, COLLEGE_DATA_YEAR, retirementStale, collegeStale } from "../src/dataFreshness.js";

const near = (a, b, rel = 1e-9) => assert.ok(Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * rel), `${a} vs ${b}`);

// ── Social Security (SSA's published formulas) ───────────────
test("PIA: 90% / 32% / 15% of AIME around the two bend points", () => {
  const [b1, b2] = [1340, 8077]; // SSA 2027 (typed here, not read from the engine)
  const pia = (aime) => 0.9 * Math.min(aime, b1) + 0.32 * Math.max(0, Math.min(aime, b2) - b1) + 0.15 * Math.max(0, aime - b2);
  // $60,000 a year for a full 35-year career → AIME $5,000
  near(E.estimatePIA(60000, 57), pia(5000));
  near(pia(5000), 0.9 * b1 + 0.32 * (5000 - b1));
  // very high earner is capped by the wage base
  near(E.estimatePIA(1e6, 57), pia(192300 / 12)); // SSA 2027 wage base
});
test("Claiming-age factors match SSA's table for full retirement age 67", () => {
  const ssa = { 62: 0.70, 63: 0.75, 64: 0.80, 65: 13 / 15, 66: 14 / 15, 67: 1, 68: 1.08, 69: 1.16, 70: 1.24 };
  for (const [age, f] of Object.entries(ssa)) near(E.claimFactor(Number(age)), f, 1e-9);
});
test("Spousal benefit factors match SSA (percent of the worker's PIA ÷ 50%)", () => {
  // SSA: spouse claiming at 62/63/64/65/66 with FRA 67 gets 32.5% / 35% / 37.5% / 41.67% / 45.83% of the worker's PIA.
  const ssa = { 62: 0.65, 63: 0.70, 64: 0.75, 65: 0.8333333333, 66: 0.9166666667, 67: 1 };
  for (const [age, f] of Object.entries(ssa)) near(E.spousalFactor(Number(age)), f, 1e-9);
});

// ── Federal tax (hand-worked from the 2027 brackets) ─────────
test("Single, $100,000 ordinary income", () => {
  // taxable 100,000 − 16,600 = 83,400: 10% of 12,800 + 12% of (52,025−12,800) + 22% of (83,400−52,025)
  near(E.federalTax({ ordinary: 100000, joint: false, f: 1, year: 2027 }).fed, 1280 + 4707 + 6902.5);
});
test("Married filing jointly, $200,000 ordinary income", () => {
  // taxable 200,000 − 33,200 = 166,800: 10% of 25,600 + 12% of (104,050−25,600) + 22% of (166,800−104,050)
  near(E.federalTax({ ordinary: 200000, joint: true, f: 1, year: 2027 }).fed, 2560 + 9414 + 13805);
});
test("Net investment income tax: 3.8% of the lesser of gains and MAGI over $200k (single)", () => {
  const r = E.federalTax({ ordinary: 150000, ltcg: 100000, joint: false, f: 1, year: 2027 });
  near(r.niit, 0.038 * 50000); // MAGI 250,000 → 50,000 over the threshold, less than the 100,000 of gains
  near(E.federalTax({ ordinary: 100000, ltcg: 100000, joint: false, f: 1, year: 2027 }).niit, 0); // MAGI exactly 200,000
  near(E.federalTax({ ordinary: 100000, ltcg: 100000, joint: true, f: 1, year: 2027 }).niit, 0); // joint threshold 250,000
  near(E.federalTax({ ordinary: 180000, ltcg: 100000, joint: true, f: 1, year: 2027 }).niit, 0.038 * 30000); // MAGI 280,000: over the joint 250,000, not the single 200,000
  near(E.federalTax({ ordinary: 400000, ltcg: 10000, joint: true, f: 1, year: 2027 }).niit, 0.038 * 10000); // gains are the smaller side
});
test("The NIIT threshold is not indexed to inflation", () => {
  const a = E.federalTax({ ordinary: 150000, ltcg: 100000, joint: false, f: 1, year: 2027 }).niit;
  const b = E.federalTax({ ordinary: 150000, ltcg: 100000, joint: false, f: 1.5, year: 2027 }).niit;
  near(a, b);
});

// ── Medicare IRMAA (CMS 2027 fact sheet) ─────────────────────
test("IRMAA tiers: monthly Part B + Part D surcharge", () => {
  near(E.irmaaMonthly(112000, false), 0);
  near(E.irmaaMonthly(112001, false), 83.7 + 15.4);
  near(E.irmaaMonthly(141001, false), 209.4 + 39.7);
  near(E.irmaaMonthly(177001, false), 335 + 64);
  near(E.irmaaMonthly(212001, false), 460.6 + 88.3);
  near(E.irmaaMonthly(500001, false), 502.4 + 96.4);
  near(E.irmaaMonthly(499999, false), 460.6 + 88.3); // CMS: top tier is $500,000 or more
  near(E.irmaaMonthly(500000, false), 502.4 + 96.4);
  near(E.irmaaMonthly(750000, true), 502.4 + 96.4);
  near(E.irmaaMonthly(224000, true), 0);
  near(E.irmaaMonthly(224001, true), 83.7 + 15.4);
  near(E.irmaaMonthly(750001, true), 502.4 + 96.4);
  assert.ok(E.irmaaMonthly(130000, false, 1.2) === 0, "thresholds are indexed with inflation");
});

// ── Required minimum distributions (IRS Uniform Lifetime Table) ──
test("RMD at 75 on $1,000,000 pre-tax is balance ÷ 24.6", () => {
  const plan = E.planDefaults();
  Object.assign(plan.people[0], { age: 75, retAge: 75, income: 0, preTax: 1e6, roth: 0, taxable: 0, otherMo: 0, defPct: 0, matchPct: 0 });
  plan.planTo = 90; plan.spend = 20000;
  near(E.simulate(plan).rows[0].rmd, 1e6 / 24.6);
});

// ── Compound growth (closed-form finance formulas) ───────────
test("Lump sum grows at the annual rate: 100,000 × 1.07^40", () => {
  const plan = E.planDefaults();
  Object.assign(plan.people[0], { age: 40, retAge: 80, income: 0, preTax: 1e5, roth: 0, taxable: 0, otherMo: 0, defPct: 0, matchPct: 0 });
  plan.rAcc = 7; plan.planTo = 80;
  const rows = E.simulate(plan).rows;
  near(rows[rows.length - 1].P, 1e5 * Math.pow(1.07, 40), 1e-9);
});
test("Steady saving is an ordinary annuity: 500/month at 7% for 30 years", () => {
  const plan = E.planDefaults();
  Object.assign(plan.people[0], { age: 40, retAge: 70, income: 60000, preTax: 0, roth: 0, taxable: 0, otherMo: 0, defPct: 10, matchPct: 0, rothShare: 0 });
  plan.rAcc = 7; plan.wage = 0; plan.planTo = 70;
  const rows = E.simulate(plan).rows, r = Math.pow(1.07, 1 / 12) - 1;
  near(rows[rows.length - 1].P, 500 * (Math.pow(1 + r, 360) - 1) / r, 1e-9);
});
test("College projection matches the future-value formula", () => {
  const pts = CM.project(8, 5000, 300, 6);
  const r = Math.pow(1.06, 1 / 12) - 1, n = 120;
  near(pts[pts.length - 1].balance, 5000 * Math.pow(1 + r, n) + 300 * (Math.pow(1 + r, n) - 1) / r, 1e-9);
});

// ── Surviving-spouse test ────────────────────────────────────
const couple = (stress) => E.sanitizePlan({ ...E.planDefaults(), hh: 2, stress });
test("Surviving spouse keeps the larger Social Security check, the smaller stops", () => {
  const base = E.simulate(couple(null));
  const res = E.simulate(couple({ who: 0, age: 70 }));
  const row = res.rows.find((r) => r.widowed && r.ss > 0);
  const f = Math.pow(1 + E.planDefaults().infl / 100, row.t);
  const own = res.pia.map((p, i) => p * 12 * E.claimFactor(res.ssStart[i]) * f);
  near(row.ss, Math.max(...own));
  assert.ok(row.ss < base.rows[row.t].ss, "household Social Security falls after a death");
});
test("After a death spending drops to the survivor percentage and the household files as a single filer", () => {
  const plan = couple({ who: 1, age: 72 });
  const res = E.simulate(plan);
  const w = res.rows.find((r) => r.widowed && r.need > 0);
  const f = Math.pow(1 + plan.infl / 100, w.t);
  near(w.spendOnly, plan.spend * f * 0.75, 1e-9);
  const before = res.rows.filter((r) => !r.widowed).pop();
  assert.ok(before, "has years before the death");
});
test("A death removes that person's pension and healthcare", () => {
  const plan = couple(null); plan.people[0].pension = 1500; plan.people[0].pensionAge = 65;
  const none = E.simulate(plan);
  const dead = E.simulate({ ...plan, stress: { who: 0, age: 70 } });
  const t = dead.rows.find((r) => r.widowed).t;
  assert.ok(none.rows[t].pension > 0 && dead.rows[t].pension === 0);
  assert.ok(dead.rows[t].health < none.rows[t].health);
});
test("A single-person plan ignores a surviving-spouse setting", () => {
  assert.equal(E.sanitizePlan({ hh: 1, stress: { who: 0, age: 70 } }).stress, null);
  assert.equal(E.sanitizePlan({ hh: 2, stress: { who: 5, age: 70 } }).stress, null);
  assert.deepEqual(E.sanitizePlan({ hh: 2, stress: { who: 1, age: 999 } }).stress, { who: 1, age: 100 });
  near(E.sanitizePlan({ hh: 2, survivorSpend: 5 }).survivorSpend, 40);
});

// ── IRMAA inside the simulation ──────────────────────────────
test("IRMAA only appears for people 65+ and only with high income", () => {
  const rich = E.planDefaults(); rich.people[0].preTax = 3e6; rich.spend = 150000;
  const res = E.simulate(rich);
  const hit = res.rows.filter((r) => r.irmaa > 0);
  assert.ok(hit.length > 0, "a rich retiree triggers IRMAA");
  assert.ok(hit.every((r) => r.age >= 65));
  assert.ok(E.simulate(E.planDefaults()).rows.every((r) => !(r.irmaa > 0)), "the default plan has none");
});

test("IRMAA surcharge dollars grow with inflation and health premiums, like the brackets that set them", () => {
  const rich = E.planDefaults(); rich.people[0].preTax = 6e6; rich.spend = 300000;
  const res = E.simulate(rich);
  const base = [0, ...E.IRMAA.partB.map((b, i) => (b + E.IRMAA.partD[i]) * 12)]; // CMS 2027 annual surcharge per person by tier
  const t = res.rows.findIndex((r) => r.irmaa > 0 && r.age >= 75);
  assert.ok(t > 0);
  const grow = Math.pow(1 + rich.infl / 100, t) * Math.pow(1 + rich.healthPremium / 100, t);
  assert.ok(base.some((b) => b > 0 && Math.abs(res.rows[t].irmaa / grow - b) < 0.01 * b), `row ${t}: ${res.rows[t].irmaa}`);
});

// ── Data freshness ───────────────────────────────────────────
test("Stale-data rules", () => {
  assert.equal(retirementStale(new Date(RETIREMENT_DATA_YEAR, 11, 31)), false);
  assert.equal(retirementStale(new Date(RETIREMENT_DATA_YEAR + 1, 0, 1)), true);
  assert.equal(collegeStale(new Date(COLLEGE_DATA_YEAR + 1, 11, 31)), false);
  assert.equal(collegeStale(new Date(COLLEGE_DATA_YEAR + 2, 0, 1)), true);
});
test("The tax and cost tables have not outlived their year (run the annual data refresh, then bump dataFreshness.js)", { skip: process.env.FUNDLY_ALLOW_STALE === "1" }, () => {
  assert.ok(!retirementStale(), `Retirement tables are for ${RETIREMENT_DATA_YEAR}; refresh LIMITS/BRACKETS/STD_DED/LTCG/SS/IRMAA/ULT/FICA.`);
  assert.ok(!collegeStale(), `College tables are for ${COLLEGE_DATA_YEAR}-${COLLEGE_DATA_YEAR + 1}; refresh COLLEGE and STATE_TAX.`);
});

test("Filing status: joint in the year of death, single from the next year", () => {
  const plan = E.planDefaults(); plan.hh = 2;
  for (const p of plan.people) Object.assign(p, { age: 70, retAge: 70, income: 0, preTax: 500000, roth: 0, taxable: 0, otherMo: 0, defPct: 0, matchPct: 0, claimAge: 70 });
  plan.stress = { who: 1, age: 70 };
  const res = E.simulate(E.sanitizePlan(plan));
  const taxOf = (t, joint, nSeniors) => {
    const r = res.rows[t];
    return E.federalTax({ ordinary: r.wP + r.pension, ssGross: r.ss, joint, f: Math.pow(1 + plan.infl / 100, t), year: E.BASE_YEAR + t, nSeniors }).fed;
  };
  assert.equal(res.rows[0].widowed, false);
  assert.equal(res.rows[1].widowed, true);
  near(res.rows[0].fedTax, taxOf(0, true, 2));
  near(res.rows[1].fedTax, taxOf(1, false, 1));
});

// ── "How much do I need to save?" solver ─────────────────────
test("Saving solver: the answer reaches 85% on the displayed paths and $10/month less does not", () => {
  const plan = E.sanitizePlan({});
  const r = E.savingForOdds(plan, 0, E.ODDS_BAR, 500);
  assert.ok(r && r.monthly > 0);
  const at = (s) => E.monteCarlo({ ...plan, people: plan.people.map((q, i) => (i ? q : E.withSaving(q, s))) }, 500).success;
  assert.ok(at(r) >= E.ODDS_BAR, "answer reaches the bar");
  assert.ok(at({ ...E.splitSaving(plan.people[0], (r.monthly - 10) * 12) }) < E.ODDS_BAR, "$10 less does not");
});
test("Saving split: 401(k) first up to its limit, the rest as other saving; the pieces add back up", () => {
  const p = { age: 40, income: 200000 };
  const a = E.splitSaving(p, 20000); // under the 2027 limit
  near(a.defPct, 10); assert.equal(a.otherMo, 0);
  const b = E.splitSaving(p, 40000); // 25,500 to the 401(k), the rest elsewhere
  near(b.defPct, 12.7, 1e-9); // 25,500 / 200,000 = 12.75%, rounded down to a tenth so the 401(k) never exceeds the limit
  near((b.defPct / 100) * 200000 / 12 + b.otherMo, 40000 / 12, 2e-3);
  assert.equal(E.splitSaving({ age: 55, income: 200000 }, 60000).defPct, 17); // 25,500 + 8,500 catch-up = 34,000
  assert.equal(E.splitSaving({ age: 40, income: 50000 }, 40000).defPct, 40); // never more than 40% of pay in the 401(k)
});
test("Saving solver: unreachable returns null, retirees and no-pay people are skipped", () => {
  const poor = E.sanitizePlan({ people: [{ age: 55, retAge: 58, income: 40000, preTax: 0, roth: 0, taxable: 0 }], spend: 150000 });
  assert.equal(E.savingForOdds(poor, 0, E.ODDS_BAR, 250), null);
  const none = E.sanitizePlan({ people: [{ income: 0 }] });
  assert.equal(E.savingForOdds(none, 0, E.ODDS_BAR, 250), null);
});
test("Saving solver: a plan that already reaches the bar needs $0 more", () => {
  const rich = E.sanitizePlan({ people: [{ preTax: 3e6 }], spend: 40000 });
  const r = E.savingForOdds(rich, 0, E.ODDS_BAR, 250);
  assert.equal(r.monthly, 0);
});

test("Shared links: only one lock, stress needs a real person and an age that is not already past", () => {
  const two = E.sanitizePlan({ hh: 2, people: [{ lock: true }, { lock: true }] });
  assert.deepEqual(two.people.map((p) => p.lock), [true, false]);
  assert.equal(E.sanitizePlan({ hh: 2, stress: { who: null, age: 70 } }).stress, null);
  assert.equal(E.sanitizePlan({ hh: 2, stress: { who: true, age: 70 } }).stress, null);
  const s = E.sanitizePlan({ hh: 2, people: [{ age: 70 }, { age: 68 }], stress: { who: 0, age: 60 } }).stress;
  assert.equal(s.age, 70);
  assert.equal(E.sanitizePlan({ hh: 2, stress: { who: 1, age: null } }).stress.age, 80);
});
test("Saving solver: the locked monthly figure never exceeds the plan it describes", () => {
  const r = E.savingForOdds(E.planDefaults(), 0, E.ODDS_BAR, 250);
  const p = E.planDefaults().people[0];
  const actual = (r.defPct / 100 / 12) * p.income + r.otherMo;
  assert.ok(actual <= r.monthly + 5, `${actual} vs ${r.monthly}`);
});
test("Saving solver: finds a working saving even when saving everything does slightly worse (retired partner drawing)", () => {
  const plan = E.sanitizePlan({ hh: 2, spend: 130821, people: [
    { age: 37, retAge: 51, income: 216927, preTax: 761738, taxable: 245534, defPct: 5, otherMo: 100, otherDest: "trad" },
    { age: 66, retAge: 66, income: 0, preTax: 532275, roth: 5e4, taxable: 1e5 }] });
  const r = E.savingForOdds(plan, 0, 0.3, 500);
  assert.ok(r && r.monthly > 0, "not 'can't get there'");
});

// ── Findings from the second external review (2026-12-10) ─────
test("IRMAA after a death uses the filing status of the return it looks back to", () => {
  // Joint MAGI of ~$145k is under the $224k joint threshold; it must not be tested against the $112k single one in the two years after a death.
  const plan = E.sanitizePlan({ hh: 2, spend: 130000, infl: 0, healthPremium: 0, stateTax: 0, people: [
    { age: 68, retAge: 68, income: 0, preTax: 2500000, roth: 0, taxable: 0, ssMode: "manual", ssPia: 3000, claimAge: 67 },
    { age: 68, retAge: 68, income: 0, preTax: 500000, roth: 0, taxable: 0, ssMode: "manual", ssPia: 2000, claimAge: 67 }], stress: { who: 1, age: 70 } });
  const rows = E.simulate(plan).rows;
  assert.ok(rows[3].widowed && rows[1].joint && rows[1].magi < 224000);
  assert.equal(rows[3].irmaa, 0);
  assert.equal(rows[4].irmaa, 0);
});
test("Monte Carlo follows the same accumulation/retirement regime as the plan, including when someone dies before retiring", () => {
  const plan = E.sanitizePlan({ hh: 2, spend: 66000, vol: 0, people: [
    { age: 40, retAge: 55, income: 90000, preTax: 200000, roth: 0, taxable: 0, defPct: 10, otherMo: 0, matchPct: 4 },
    { age: 38, retAge: 67, income: 70000, preTax: 100000, roth: 0, taxable: 0, defPct: 10, otherMo: 0, matchPct: 3 }], stress: { who: 0, age: 50 } });
  const sim = E.simulate(plan), mc = E.monteCarlo(plan, 10);
  near(mc.endMedian, sim.rows[sim.rows.length - 1].total, 1e-9);
  near(mc.success, sim.ok ? 1 : 0);
});
test("Zero-volatility Monte Carlo matches simulate for an ordinary couple too", () => {
  const plan = E.sanitizePlan({ hh: 2, vol: 0, people: [{ age: 40, retAge: 62 }, { age: 38, retAge: 67 }] });
  const sim = E.simulate(plan), mc = E.monteCarlo(plan, 10);
  near(mc.endMedian, sim.rows[sim.rows.length - 1].total, 1e-9);
});
test("Earliest-retirement search stops at the person's death age under the survivor test", () => {
  const plan = E.sanitizePlan({ hh: 2, spend: 80000, people: [
    { age: 40, retAge: 60, income: 90000, preTax: 120000, roth: 20000, taxable: 15000, defPct: 10, otherMo: 300, matchPct: 4 },
    { age: 38, retAge: 67, income: 70000, preTax: 60000, roth: 10000, taxable: 5000, defPct: 8, otherMo: 0, matchPct: 3 }], stress: { who: 0, age: 55 } });
  const a = E.earliestForOdds(plan, 0.85, 250, 0);
  assert.ok(a == null || a <= 55, `${a}`);
});
test("Someone who dies before claiming leaves the survivor their PIA, not delayed credits they never earned", () => {
  const plan = E.sanitizePlan({ hh: 2, spend: 66000, infl: 0, people: [
    { age: 55, retAge: 67, income: 150000, claimAge: 70, ssMode: "manual", ssPia: 4000 },
    { age: 55, retAge: 67, income: 50000, claimAge: 67, ssMode: "manual", ssPia: 1000 }], stress: { who: 0, age: 60 } });
  const r = E.simulate(plan).rows.find((x) => x.age === 70);
  near(r.ss, 4000 * 12); // 100% of PIA, not 124%
});
test("Saving split: below the 401(k) limit everything goes to the 401(k); no stray dollars of other saving", () => {
  const r = E.savingForOdds(E.planDefaults(), 0, E.ODDS_BAR, 250);
  assert.equal(r.otherMo, 0);
  const s = E.splitSaving({ age: 40, income: 90000 }, 17760);
  assert.equal(s.otherMo, 0); near(s.defPct, 19.7);
});
test("The PIA bend points and wage base are the published 2027 figures (typed here, not read from the engine)", () => {
  assert.deepEqual(E.SS.bend, [1340, 8077]); // SSA notice, Federal Register Oct 26 2026
  assert.equal(E.SS.wageBase, 192300);       // SSA 2027 fact sheet
  const pia = (aime) => 0.9 * Math.min(aime, 1340) + 0.32 * Math.max(0, Math.min(aime, 8077) - 1340) + 0.15 * Math.max(0, aime - 8077);
  near(E.estimatePIA(60000, 57), pia(5000));
});

// ── Survivor benefit timing and pension continuation ─────────
const widowPlan = (extra = {}, p0 = {}) => E.sanitizePlan({ hh: 2, spend: 60000, infl: 0, ...extra, people: [
  { age: 60, retAge: 60, income: 0, claimAge: 67, ssMode: "manual", ssPia: 3000, ...p0 },
  { age: 60, retAge: 60, income: 0, claimAge: 70, ssMode: "manual", ssPia: 1000 }], stress: { who: 0, age: 60 } });
test("When the deceased's check is the bigger one the survivor waits for full retirement age (no early cut to the main check)", () => {
  const rows = E.simulate(widowPlan()).rows;
  assert.equal(rows.find((r) => r.age === 66).ss, 0);               // own claim is at 70; the survivor benefit starts at 67
  near(rows.find((r) => r.age === 67).ss, 3000 * 12, 1e-6);         // 100% of the deceased's check, not a reduced one
  near(rows.find((r) => r.age === 70).ss, 3000 * 12, 1e-6);         // larger of own (1000*1.24) and survivor
});
const survPlan = (surv, dead, widowRet) => E.sanitizePlan({ hh: 2, spend: 60000, infl: 0, people: [
  { age: 60, retAge: 60, income: 0, claimAge: 67, ssMode: "manual", ssPia: dead },
  { age: 60, retAge: widowRet, income: widowRet > 60 ? 50000 : 0, claimAge: 70, ssMode: "manual", ssPia: surv }], stress: { who: 0, age: 60 } });
test("A survivor who is still working collects no survivor benefit before full retirement age", () => {
  const rows = E.simulate(survPlan(3000, 1000, 67)).rows;           // own check is the bigger one, so the survivor benefit would start early...
  for (const r of rows.filter((x) => x.age >= 61 && x.age < 67)) assert.equal(r.ss, 0, `age ${r.age}`); // ...but not while earning a salary
  near(rows.find((r) => r.age === 67).ss, 12000, 1e-6);             // survivor check (the deceased's $1,000 PIA) starts when work stops
});
test("A retired survivor's early claim stays locked at 71.5% (no yearly rise, no jump to 100%)", () => {
  const rows = E.simulate(survPlan(3000, 2000, 60)).rows;
  const locked = 2000 * 12 * (0.715 + 0.285 * (1 / 7));             // claimed at 61, the first widowed year
  for (const age of [61, 62, 65, 67, 69]) near(rows.find((r) => r.age === age).ss, locked, 1e-6);
  near(rows.find((r) => r.age === 70).ss, 3000 * 12 * 1.24, 1e-6);  // own check at 70 is larger and replaces it
});
test("Nobody under 60 collects a survivor benefit", () => {
  const p = E.sanitizePlan({ hh: 2, spend: 60000, infl: 0, people: [
    { age: 50, retAge: 50, income: 0, claimAge: 67, ssMode: "manual", ssPia: 3000 },
    { age: 45, retAge: 50, income: 0, claimAge: 67, ssMode: "manual", ssPia: 1000 }], stress: { who: 0, age: 55 } });
  const rows = E.simulate(p).rows;
  assert.equal(rows.find((r) => r.widowed && r.age < 60 + 5 && r.t < 10).ss, 0);
});
test("A deceased spouse's pension stops by default and continues at the chosen share", () => {
  const withP = (ps) => E.simulate(widowPlan({ pensionSurv: ps }, { pension: 2000, pensionAge: 60 })).rows.find((r) => r.widowed);
  near(withP(0).pension, 0);
  near(withP(50).pension, 2000 * 12 * 0.5, 1e-6);
  near(withP(100).pension, 2000 * 12, 1e-6);
  assert.equal(E.sanitizePlan({ hh: 2, pensionSurv: 500 }).pensionSurv, 100);
});

// ── Review fixes, December 2026 ──────────────────────────────
const early = (over = {}) => {
  const plan = E.planDefaults();
  Object.assign(plan.people[0], { age: 50, retAge: 50, income: 0, preTax: 0, roth: 1e6, taxable: 0, otherMo: 0, defPct: 0, matchPct: 0 });
  return Object.assign(plan, { spend: 50000, healthPre: 0, stateTax: 0, infl: 0 }, over);
};
test("Early Roth withdrawals are free only up to contributions", () => {
  const within = E.simulate(early({ rothBasisPct: 100 })).rows[0];
  assert.equal(within.tax, 0);
  const beyond = E.simulate(early({ rothBasisPct: 0 })).rows[0];
  near(beyond.penalty, 0.10 * beyond.wR, 1e-6);
  assert.ok(beyond.fedTax > 0, "earnings are ordinary income before 59½");
});
test("Roth contribution basis runs out, then earnings are penalized", () => {
  const rows = E.simulate(early({ rothBasisPct: 10 })).rows; // $100,000 basis, about $50,000 a year
  assert.equal(rows[0].penalty, 0);
  assert.ok(rows[3].penalty > 0);
  assert.equal(rows[10].penalty, 0, "everything is qualified from 59½");
});
test("Dividends in taxable accounts are taxed while working and reduce the balance", () => {
  const plan = E.planDefaults();
  Object.assign(plan.people[0], { age: 40, retAge: 60, income: 200000, preTax: 0, roth: 0, taxable: 1e6, otherMo: 0, defPct: 0, matchPct: 0 });
  plan.planTo = 70;
  const taxed = E.simulate({ ...plan, divYield: 2 }).rows[10].X, free = E.simulate({ ...plan, divYield: 0 }).rows[10].X;
  assert.ok(taxed < free);
});
test("State presets are effective rates: California on $60,000 is well under its 9.3% bracket", () => {
  // FTB 2026: taxable 60,000 − 5,900 = 54,100; bracket tax 1,731 − 158 credit = 1,573 → 2.6%
  assert.equal(effectiveStateRate("CA"), 2.6);
  assert.equal(effectiveStateRate("PA"), 3.1);
  assert.equal(effectiveStateRate("TX"), 0);
});
test("A college balance grows by the entered annual return", () => {
  near(CM.finalBalance(8, 10000, 0, 7), 10000 * Math.pow(1.07, 10), 1e-9);
});

// ── Dividends, interest and the 2026 state-rate changes ──────
const saver = (over) => ({ ...E.planDefaults(), stateTax: 0, ...over });
const taxed = (over) => E.simulate(saver(over)).rows[0];

test("Interest is taxed as ordinary income, qualified dividends at capital-gains rates", () => {
  const people = [{ ...E.planDefaults().people[0], age: 45, retAge: 67, income: 100000, taxable: 100000, matchPct: 0, defPct: 0, otherMo: 0 }];
  const base = taxed({ people, divYield: 0, intYield: 0 }).fedTax;
  const marginal = E.federalTax({ ordinary: 100000, joint: false, f: 1, year: 2027 }).marginal; // 22%
  near(taxed({ people, divYield: 0, intYield: 4 }).fedTax - base, 4000 * marginal);
  near(taxed({ people, divYield: 4, intYield: 0 }).fedTax - base, 4000 * 0.15);
});
test("Couple with only individual brokerages: the tax on their yield never creates a negative joint balance", () => {
  const def = E.planDefaults();
  const people = [0, 1].map((i) => ({ ...def.people[0], age: 45, retAge: 67, income: 100000, taxable: i ? 0 : 200000, matchPct: 0, defPct: 0, otherMo: 0 }));
  const rows = E.simulate(saver({ hh: 2, people, jointTaxable: 0, intYield: 4 })).rows;
  const lost = 200000 * (1 + def.rAcc / 100) - rows[1].X;
  assert.ok(lost > 0 && lost < 5000, `tax came out of the brokerage: ${lost}`);
});
test("2026 effective state rates: hand-worked from the new tables", () => {
  near(effectiveStateRate("GA"), Math.round((60000 - 15000) * 4.99 / 60000 * 10) / 10);
  // SC: the $15,000 deduction has shrunk by 20/55 at $60,000 of income
  const scTaxable = 60000 - 15000 * (1 - 20000 / 55000);
  near(effectiveStateRate("SC"), Math.round((30000 * 1.99 + (scTaxable - 30000) * 5.21) / 60000 * 10) / 10);
  near(effectiveStateRate("UT"), Math.round(4.45 * 10) / 10);
});

// ── State retirement rules (hand-worked from each state's published limits) ──
import { stateRetirementAdjustment, STATE_RETIREMENT_RULES } from "../src/stateRetirement.js";

const who = (age, o = {}) => ({ age, ss: 0, pension: 0, draw: 0, ...o });
const adjust = (code, people, o = {}) => stateRetirementAdjustment(code, { joint: people.length === 2, f: 1, rate: 0.04, investment: 0, agi: 60000, taxableSS: 0, ssGross: 0, people, ...o });

test("State exclusions respect the age test and the per-person limit", () => {
  near(adjust("GA", [who(63, { draw: 50000 })]).exclude, 35000);
  near(adjust("GA", [who(70, { draw: 50000 })], { investment: 30000 }).exclude, 70000);
  near(adjust("GA", [who(55, { draw: 50000 })], { investment: 30000 }).exclude, 0);
  near(adjust("NY", [who(59, { draw: 50000 })]).exclude, 0);
  near(adjust("NY", [who(65, { draw: 50000 }), who(65, { pension: 5000 })]).exclude, 25000);
  near(adjust("KY", [who(50, { draw: 50000 })]).exclude, 31110);
  near(adjust("ME", [who(70, { draw: 60000, ss: 20000 })]).exclude, 49824 - 20000);
  near(adjust("NJ", [who(65, { draw: 80000 })], { agi: 90000 }).exclude, 75000);
  near(adjust("NJ", [who(65, { draw: 80000 })], { agi: 160000 }).exclude, 0);
  near(adjust("VA", [who(66, { draw: 80000 })], { agi: 55000 }).exclude, 7000);
  near(adjust("CA", [who(70, { draw: 80000 })]).exclude, 0);
});
test("South Carolina and West Virginia senior deductions", () => {
  // SC: $15,000 per person from 65 against any income, $3,000 of own retirement income before that
  near(adjust("SC", [who(70, { draw: 50000 })]).exclude, 15000);
  near(adjust("SC", [who(70, { draw: 4000 })], { investment: 20000 }).exclude, 15000);
  near(adjust("SC", [who(60, { draw: 50000 })], { investment: 20000 }).exclude, 3000);
  near(adjust("SC", [who(70), who(60, { draw: 50000 })]).exclude, 3000 + 15000);
  near(adjust("SC", [who(70, { draw: 2000 }), who(60)]).exclude, 2000);
  // WV: the $8,000 shrinks by the Social Security already left out of state income
  near(adjust("WV", [who(70, { draw: 50000 })]).exclude, 8000);
  near(adjust("WV", [who(70, { draw: 50000, ss: 30000 })], { ssGross: 30000, taxableSS: 5000 }).exclude, 3000);
  near(adjust("WV", [who(70, { draw: 50000, ss: 30000 })], { ssGross: 30000, taxableSS: 25500 }).exclude, 0);
});
test("State Social Security rules: exempt under the limit, taxed over it", () => {
  const p = [who(70, { ss: 30000 })];
  const ss = (code, agi, age = 70) => adjust(code, [who(age, { ss: 30000 })], { agi, ssGross: 30000, taxableSS: 25500 }).ss;
  near(ss("CT", 70000), 0); near(ss("CT", 120000), 7500);
  near(ss("NM", 90000), 0); near(ss("NM", 120000), 25500);
  near(ss("MN", 80000), 0); near(ss("MN", 94410), 25500 * 0.2); near(ss("MN", 200000), 25500);
  near(ss("RI", 90000), 0); near(ss("RI", 90000, 64), 0); near(ss("RI", 120000), 25500);
  near(ss("VT", 55000), 0); near(ss("VT", 60000), 25500 * 0.5); near(ss("VT", 65000), 25500);
  near(ss("UT", 54000), 0); near(ss("UT", 64000), 0.025 * 10000 / 0.04);
  near(ss("CO", 200000), 0); // deductible from 65
  near(adjust("MT", p, { ssGross: 30000, taxableSS: 25500 }).ss, 25500);
  near(adjust("AZ", p, { ssGross: 30000, taxableSS: 25500 }).ss, 0);
});
test("A preset applies the state's rules and a custom rate does not", () => {
  const retiree = { ...E.planDefaults().people[0], age: 70, retAge: 70, income: 0, preTax: 500000, roth: 0, taxable: 0, pension: 0, ssMode: "manual", ssPia: 0 };
  const tax = (stateTax) => E.simulate(E.sanitizePlan({ ...E.planDefaults(), retState: "KY", stateTax, spend: 25000, healthMed: 0, healthPre: 0, intYield: 0, divYield: 0, people: [retiree] })).rows[0].stateTax;
  near(tax(3.3), 0); // the whole withdrawal is under Kentucky's $31,110
  assert.ok(tax(5) > 1000);
  for (const code of Object.keys(STATE_RETIREMENT_RULES)) assert.ok(STATE_RETIREMENT_RULES[code].note.length > 10, code);
});

test("Maine phases its deduction out over $100,000 of income above the threshold", () => {
  const one = [who(70, { draw: 60000, ss: 20000 })];
  near(adjust("ME", one, { agi: 125000 }).exclude, 29824);
  near(adjust("ME", one, { agi: 175000 }).exclude, 29824 / 2);
  near(adjust("ME", one, { agi: 225000 }).exclude, 0);
  near(adjust("ME", [who(70, { draw: 60000 }), who(70, { draw: 60000 })], { agi: 300000 }).exclude, 49824);
});

test("Hawaii exempts employer-funded money but not the person's own", () => {
  near(adjust("HI", [who(65, { draw: 40000, pension: 5000, empShare: 0.25 })]).exclude, 15000);
  near(adjust("HI", [who(55, { draw: 40000, pension: 5000, empShare: 0.25 })]).exclude, 5000);
  const saver = { ...E.planDefaults().people[0], age: 60, retAge: 65, income: 100000, preTax: 0, roth: 0, taxable: 0, pension: 0, otherMo: 0, ssMode: "manual", ssPia: 0 };
  const stateTax = (o) => E.simulate(E.sanitizePlan({ ...E.planDefaults(), retState: "HI", stateTax: retirementStateInfo("HI").ratePct,
    spend: 15000, healthMed: 0, healthPre: 0, intYield: 0, divYield: 0, people: [{ ...saver, ...o }] })).rows.filter((r) => r.age >= 65 && r.wP > 0).map((r) => r.stateTax);
  const employerOnly = stateTax({ defPct: 0, matchMode: "auto", matchPct: 20 });
  const ownOnly = stateTax({ defPct: 20, matchPct: 0 });
  assert.ok(employerOnly.length && employerOnly.every((t) => t < 1));
  assert.ok(ownOnly.some((t) => t > 100));
});

test("Georgia spouses can't use each other's limit", () => {
  near(adjust("GA", [who(70, { pension: 100000 }), who(70)]).exclude, 70000);
  near(adjust("GA", [who(70, { pension: 100000 }), who(70)], { investment: 20000 }).exclude, 80000);
  near(adjust("GA", [who(70, { pension: 100000 }), who(55)], { investment: 20000 }).exclude, 70000);
});

test("A survivor waits for full retirement age when the late spouse's 82.5% floor beats their own check", () => {
  const d = E.planDefaults(), p = d.people[0];
  const rows = E.simulate(E.sanitizePlan({ ...d, hh: 2, stress: { who: 0, age: 67 }, people: [
    { ...p, age: 66, retAge: 66, ssMode: "manual", ssPia: 2600, claimAge: 62 },
    { ...p, age: 58, retAge: 58, ssMode: "manual", ssPia: 1900, claimAge: 67 }] })).rows;
  const at67 = rows.find((r) => r.widowed && r.year - 2027 === 9);
  near(at67.ss / Math.pow(1 + d.infl / 100, 9), 0.825 * 2600 * 12, 1);
});

test("Retiring next year still pays the Medicare surcharge on last year's pay", () => {
  const d = E.planDefaults();
  const rows = E.simulate(E.sanitizePlan({ ...d, people: [{ ...d.people[0], age: 66, retAge: 67, income: 225000 }] })).rows;
  assert.ok(rows[1].irmaa > 1000);
});

test("Withdrawals are taxed as coming from the spouse who can take them without penalty", () => {
  const d = E.planDefaults(), p = { ...d.people[0], roth: 0, taxable: 0, pension: 0, ssMode: "manual", ssPia: 0 };
  const rows = E.simulate(E.sanitizePlan({ ...d, hh: 2, retState: "PA", stateTax: retirementStateInfo("PA").ratePct, intYield: 0, divYield: 0, spend: 50000, people: [
    { ...p, age: 65, retAge: 65, preTax: 2000000 }, { ...p, age: 50, retAge: 50, preTax: 2000000 }] })).rows;
  assert.ok(rows[0].wP > 0 && rows[0].stateTax < 1);
});

test("Colorado 55-64: Social Security and withdrawals share one $20,000 limit", () => {
  const a = stateRetirementAdjustment("CO", { joint: false, f: 1, rate: 0.044, investment: 0, agi: 100000, taxableSS: 15000, ssGross: 20000, people: [{ age: 62, ss: 20000, pension: 0, draw: 20000 }, null] });
  assert.equal(a.exclude - a.ss, 5000); // plus the $15,000 of Social Security left out = $20,000 in total
});
test("529 caps: Arizona is per child, Oklahoma per return", async () => {
  const { stateTaxSaving } = await import("../src/collegeMath.js");
  const { STATE_TAX } = await import("../src/stateTax.js");
  assert.equal(stateTaxSaving(STATE_TAX.AZ, [5000, 5000], true), 8000 * STATE_TAX.AZ.rate);
  assert.equal(stateTaxSaving(STATE_TAX.OK, [15000, 15000], true), 20000 * STATE_TAX.OK.rate);
});

test("Idaho's 529 cap is per return and Oregon uses the 2026 credit maximum (tax.idaho.gov, oregon.gov/dor)", () => {
  assert.equal(stateTaxSaving(STATE_TAX.ID, [10000, 10000], true), 12000 * STATE_TAX.ID.rate);
  assert.equal(stateTaxSaving(STATE_TAX.OR, [10000], true), 380);
  assert.equal(stateTaxSaving(STATE_TAX.OR, [10000], false), 190);
});

test("Connecticut steps, Delaware eligible income and the indexed Montana senior amount", () => {
  const ex = (code, people, o) => adjust(code, people, o).exclude;
  // CGA OLR 2025-R-0152, table 1
  for (const [agi, share] of [[74999, 1], [75000, 0.85], [85000, 0.25], [92000, 0.05], [99999, 0.025], [100000, 0]])
    near(ex("CT", [who(70, { draw: 40000 })], { agi }), 40000 * share);
  for (const [agi, share] of [[99999, 1], [120000, 0.25], [135000, 0.05], [150000, 0]])
    near(ex("CT", [who(70, { draw: 40000 })], { joint: true, agi }), 40000 * share);
  near(ex("DE", [who(65, { draw: 5000 })], { investment: 20000 }), 12500);
  near(ex("DE", [who(55, { pension: 9000, draw: 9000 })], { investment: 20000 }), 2000);
  near(ex("DE", [who(65, { draw: 30000 }), who(63, {})], { joint: true, investment: 4000 }), 16500);
  near(ex("MT", [who(66)], { f: 1.1 }), 5660 * 1.1);
});
test("A link saved with California's old preset still uses the brackets", () => {
  const p = E.sanitizePlan({ ...E.planDefaults(), retState: "CA", stateTax: 2.7 });
  assert.equal(p.stateTax, retirementStateInfo("CA").ratePct);
});
test("California adds 2.5% on early withdrawals, and Pennsylvania taxes pay before 401(k) deferrals", () => {
  const d = E.planDefaults(), solo = (code, person) => E.simulate(E.sanitizePlan({ ...d, retState: code, stateTax: retirementStateInfo(code).ratePct,
    intYield: 0, divYield: 0, people: [{ ...d.people[0], roth: 0, taxable: 0, pension: 0, ssMode: "manual", ssPia: 0, ...person }] })).rows[0];
  const ca = solo("CA", { age: 50, retAge: 50, preTax: 1e6 });
  near(ca.stateTax, stateIncomeTax("CA", ca.wP, { joint: false, f: 1 }) + 0.025 * ca.wP, 1e-6);
  const pa = solo("PA", { age: 40, retAge: 60, income: 100000, defPct: 10, matchPct: 0, otherMo: 0 });
  near(pa.stateTax, 3070, 1e-6);
});
