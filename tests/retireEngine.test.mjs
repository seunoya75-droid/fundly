// Engine unit tests: tax, Social Security, RMD rules, invariants, limits, and regressions for this branch's fixes.
// Run: npm test   (node --test; no dependencies). ENGINE env var points the suite at another copy of the engine
// (used to prove a regression test fails on the code before its fix).
import { stateIncomeTax } from "../src/stateBrackets.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";

const enginePath = process.env.ENGINE ? path.resolve(process.env.ENGINE) : path.resolve("src/retireEngine.js");
const E = await import(pathToFileURL(enginePath).href);
const { RETIREMENT_STATES, retirementStateInfo } = await import(pathToFileURL(path.resolve("src/stateTax.js")).href);
const approx = (a, b, t = 0.51) => Math.abs(a - b) <= t;
const T = (name, cond, detail = "") => test(name, () => assert.ok(cond, `${name} ${detail}`));
let r=E.federalTax({ordinary:60000,joint:false,f:1,year:2027});
T('single $60k ordinary 2027 → $4,952', approx(r.fed,4952), r.fed);
r=E.federalTax({ordinary:60000,joint:true,f:1,year:2027});
T('MFJ $60k → (60000-33200)=26800: 2560+12%*1200=2704', approx(r.fed,2704), r.fed);
r=E.federalTax({ordinary:30000,ssGross:24000,joint:false,f:1,year:2031});
T('SS taxable $11,300 (single, 30k other + 24k SS)', approx(r.taxableSS,11300), r.taxableSS);
r=E.federalTax({ordinary:0,ssGross:30000,joint:false,f:1,year:2031});
T('SS only, nothing taxable (PI 15k < 25k)', r.taxableSS===0 && r.fed===0);
r=E.federalTax({ordinary:20000,ltcg:40000,joint:false,f:1,year:2031});
// ordInc 20000, ded 16600 -> ord taxable 3400 -> tax 340; gains 40000 stack 3400..43400 <51050 -> 0%
T('LTCG 0% bracket stacking', approx(r.fed,340), r.fed);
r=E.federalTax({ordinary:20000,ltcg:60000,joint:false,f:1,year:2031});
// gains stack 3400..63400: 0% to 51050, 15% on 12350 = 1852.5 ; +340
T('LTCG 15% above $51,050', approx(r.fed,340+0.15*(63400-51050)), r.fed);
r=E.federalTax({ordinary:50000,joint:false,f:1,year:2028,nSeniors:1});
// std 16600 + 2100 + senior 6000 (agi 50k <75k) = 24700 -> taxable 25300 -> 1280+12%*(25300-12800)=2780
T('age 65+ single 2028 deductions', approx(r.fed,2780), r.fed);
T('claim 62=0.70, 67=1, 70=1.24', approx(E.claimFactor(62),0.70,1e-9)&&E.claimFactor(67)===1&&approx(E.claimFactor(70),1.24,1e-9));
T('claim 64 = 0.80', approx(E.claimFactor(64),0.80,1e-9));
T('spousal 62 = 0.65, 64 = 0.75', approx(E.spousalFactor(62),0.65,1e-9)&&approx(E.spousalFactor(64),0.75,1e-9));
T('RMD ages', E.rmdAgeForBirthYear(1955)===73 && E.rmdAgeForBirthYear(1960)===75 && E.ultDivisor(75)===24.6 && E.ultDivisor(90)===12.2);
// properties on default plan
const p=E.sanitizePlan({}); const run=(o)=>E.simulate(p,o);
const base=run(); 
T('balances never negative', base.rows.every(x=>x.P>=-1e-6&&x.R>=-1e-6&&x.X>=-1e-6));
const hi=run({over:{defPct:[25]}}); T('more saving → more at retirement', hi.firstRet.total>base.firstRet.total);
const later=run({over:{retAge:[70]}}); T('retire later → more at retirement & better end', later.firstRet.total>base.firstRet.total && later.endTotal>=base.endTotal);
const ss=E.sustainableSpend(p); T('sustainable spend works / +1.5% fails', run({over:{spend:ss}}).ok && !run({over:{spend:ss*1.015}}).ok, Math.round(ss));
// cash balance in retirement: need met exactly when ok
const rows=base.rows.filter(x=>x.retired&&x.need>0);
T('every retired year meets its spending need', rows.every(x=>Math.abs((x.netWork+x.ss+x.pension+x.withdrawal-x.tax)-x.need-x.surplus)<1), rows.length);
// contribution limits: huge deferral request is capped, overflow goes to taxable
const big=E.simulate(E.sanitizePlan({people:[{age:40,retAge:67,income:400000,defPct:50,matchPct:0,otherMo:0,preTax:0,roth:0,taxable:0}]}));
const y0=big.rows[0]; T('401(k) capped at $25,500 in 2027', approx(y0.contribPre+y0.contribRoth,25500,1), y0.contribPre);
T('overflow of $174.5k goes to taxable', approx(y0.contribTaxable,200000-25500,1), y0.contribTaxable);
// Roth IRA phase-out: single income 165,500 → halfway → half of 7,500
const ph=E.simulate(E.sanitizePlan({people:[{age:40,retAge:67,income:165500,defPct:0,matchPct:0,otherMo:1000,otherDest:'roth',preTax:0,roth:0,taxable:0}]}));
T('Roth IRA phase-out halfway → $3,750', approx(ph.rows[0].contribRoth,3750,1), ph.rows[0].contribRoth);
// mandatory Roth catch-up
const mc=E.simulate(E.sanitizePlan({people:[{age:52,retAge:67,income:400000,defPct:20,rothShare:0,matchPct:0,otherMo:0,preTax:0,roth:0,taxable:0}]}));
T('catch-up above $155k wages is Roth ($8,500)', approx(mc.rows[0].contribRoth,8500,1), mc.rows[0].contribRoth);


// ── Regressions for the review's must-fix list (each fails on the engine before its fix) ──
const robert = () => E.sanitizePlan({
  hh: 1, spend: 85000, stateTax: 0,
  people: [{ name: "R", age: 68, retAge: 68, income: 0, preTax: 1100000, roth: 0, taxable: 150000, defPct: 0, matchPct: 0, otherMo: 0, ssMode: "manual", ssPia: 2625, claimAge: 64 }],
});
T("already collecting since 64: paid at the age-64 factor (80%), not pushed to today's age", (() => {
  const r = E.simulate(robert());
  return r.ssStart[0] === 64 && approx(r.rows[0].ss, 2625 * 0.8 * 12, 1);
})());
T("a retired person keeps retAge = today's age through sanitizing, even under 40",
  E.sanitizePlan({ people: [{ age: 38, retAge: 38 }] }).people[0].retAge === 38);
T("a future retirement under 40 is lifted to 40", E.sanitizePlan({ people: [{ age: 30, retAge: 35 }] }).people[0].retAge === 40);
T("solver: 401(k) saving for 85% odds actually reaches 85% on the displayed 500 paths", (() => {
  const p = E.sanitizePlan({});
  const need = E.deferralForOdds(p, 0, E.ODDS_BAR, 500);
  const at = { ...p, people: p.people.map((q, i) => (i ? q : { ...q, defPct: need })) };
  return need != null && E.monteCarlo(at, 500).success >= E.ODDS_BAR;
})());
T("solver: earliest retirement for 85% odds reaches 85%, and one year earlier does not", (() => {
  const p = E.sanitizePlan({});
  const a = E.earliestForOdds(p, E.ODDS_BAR, 500, 0);
  const at = (x) => E.monteCarlo({ ...p, people: p.people.map((q, i) => (i ? q : { ...q, retAge: x })) }, 500).success;
  return a != null && at(a) >= E.ODDS_BAR && at(a - 1) < E.ODDS_BAR;
})());
T("solver: spending for 85% odds reaches 85%", (() => {
  const p = robert();
  const s = E.spendForOdds(p, E.ODDS_BAR, 500);
  return s > 0 && E.monteCarlo({ ...p, spend: s }, 500).success >= E.ODDS_BAR;
})());
T("taxable gains default to 25%, and more unrealized gain means more tax when it's sold", (() => {
  const p = E.sanitizePlan({ hh: 1, spend: 150000, stateTax: 0,
    people: [{ age: 66, retAge: 66, income: 0, preTax: 0, roth: 0, taxable: 2500000, defPct: 0, matchPct: 0, otherMo: 0, ssMode: "manual", ssPia: 3000, claimAge: 67 }] });
  const tax = (g) => E.simulate({ ...p, gainPct: g }).lifetimeTax;
  return p.gainPct === 25 && tax(100) > tax(25) && tax(25) > tax(0);
})());
T("success-only Monte Carlo agrees with the full Monte Carlo on the same paths", (() => {
  const p = E.sanitizePlan({});
  return E.successRate(p, 500) === E.monteCarlo(p, 500).success;
})());

// ── Regressions for the independent review (2026-12-09) ──
T("senior deduction phases out per person: a 65+ couple at $250k AGI gets none (law: gone at $250k joint)", (() => {
  const a = E.federalTax({ ordinary: 250000, joint: true, f: 1, year: 2027, nSeniors: 2 }).fed;
  const b = E.federalTax({ ordinary: 250000, joint: true, f: 1, year: 2030, nSeniors: 2 }).fed; // after the deduction expires
  return approx(a, b, 1);
})(), "couple at the joint phase-out end");
T("senior deduction at $200k joint: $3,000 each ($6,000 total), not $9,000", (() => {
  const withDed = E.federalTax({ ordinary: 200000, joint: true, f: 1, year: 2027, nSeniors: 2 }).fed;
  const without = E.federalTax({ ordinary: 200000, joint: true, f: 1, year: 2030, nSeniors: 2 }).fed;
  return approx(without - withDed, 6000 * 0.22, 1);
})());
T("a typed check from someone already collecting is the whole check: no spousal top-up on top", (() => {
  const p = E.sanitizePlan({ hh: 2, spend: 60000, people: [
    { age: 70, retAge: 70, income: 0, ssMode: "manual", ssPia: 1200 / E.claimFactor(66), claimAge: 66 },
    { age: 70, retAge: 70, income: 0, ssMode: "manual", ssPia: 3000, claimAge: 67 } ] });
  return approx(E.simulate(p).rows[0].ss, (1200 + 3000) * 12, 10); // ssPia is stored in whole dollars
})());
T("a timeline longer than 90 years still gives finite odds (no reading past the random draws)", (() => {
  const p = E.sanitizePlan({ planTo: 110, people: [{ age: 18, retAge: 67, income: 40000, defPct: 10 }] });
  const mc = E.monteCarlo(p, 500);
  return Number.isFinite(mc.success) && mc.bands.every((b) => Number.isFinite(b.p50));
})());
T("sanitizePlan strips newlines, tabs, and control characters from names", (() => {
  const p = E.sanitizePlan({ people: [{ name: "a\r\n=CMD|'/C calc'!A0" }] });
  return !/[\r\n\t\x00-\x1f\x7f]/.test(p.people[0].name);
})());

// ── Regressions for Option 2 math fixes ──
T("ssStartAge caps earnings-test deferral at FRA 67 when retiring past 67", (() => {
  const p = E.sanitizePlan({ people: [{ age: 55, retAge: 70, claimAge: 62, ssMode: "manual", ssPia: 3000 }] });
  const sim = E.simulate(p);
  return E.ssStartAge(p.people[0]) === 67
    && sim.ssStart[0] === 67
    && E.ssStartAge({ age: 55, retAge: 65, claimAge: 62 }) === 65
    && E.ssStartAge({ age: 55, retAge: 70, claimAge: 69 }) === 69;
})());
T("SSA salary estimate can use the user's covered-work years, including zero years", (() => {
  const tenYears = E.estimatePIA(100000, 67, 10);
  const noCoveredYears = E.estimatePIA(100000, 67, 0);
  const defaultEstimate = E.estimatePIA(100000, 67);
  return approx(tenYears, 0.9 * 1340 + 0.32 * ((100000 / 12) * (10 / 35) - 1340), 0.01)
    && noCoveredYears === 0 && approx(defaultEstimate, E.estimatePIA(100000, 67, 35), 0.01);
})());

T("smart withdrawal order avoids 10% early-withdrawal penalty under 55 when taxable/Roth can cover need", (() => {
  const p = E.sanitizePlan({
    hh: 1, spend: 40000, order: "smart", stateTax: 0, infl: 0,
    people: [{ age: 50, retAge: 50, income: 0, preTax: 800000, roth: 200000, taxable: 300000, defPct: 0, matchPct: 0, otherMo: 0 }],
  });
  const r0 = E.simulate(p).rows[0];
  return r0.wP === 0 && r0.penalty === 0 && r0.wX > 0;
})());

T("smart withdrawal 22% bracket room accounts for 85% taxable SS and never spills into 24% when taxable covers overflow", (() => {
  const p = E.sanitizePlan({
    hh: 1, spend: 160000, order: "smart", stateTax: 0, infl: 0,
    people: [{ age: 67, retAge: 67, income: 0, preTax: 2000000, roth: 500000, taxable: 1000000, defPct: 0, matchPct: 0, otherMo: 0, ssMode: "manual", ssPia: 4000, claimAge: 67 }],
  });
  const r0 = E.simulate(p).rows[0];
  const check = E.federalTax({ ordinary: r0.wP, ltcg: 0, ssGross: r0.ss, joint: false, f: 1, year: E.BASE_YEAR, nSeniors: 1 });
  return r0.wP > 0 && r0.wX > 0 && check.marginal <= 0.22 && check.ordTaxable <= 109125.01;
})());

T("smart withdrawal 22% bracket room reflects 65+ extra standard and senior deductions", (() => {
  const mk = (age) => E.sanitizePlan({
    hh: 1, spend: 180000, order: "smart", stateTax: 0, infl: 0,
    people: [{ age, retAge: age, income: 0, preTax: 2000000, roth: 0, taxable: 1000000, defPct: 0, matchPct: 0, otherMo: 0, ssMode: "manual", ssPia: 0, claimAge: 70 }],
  });
  const r62 = E.simulate(mk(62)).rows[0];
  const r66 = E.simulate(mk(66)).rows[0];
  const tax66 = E.federalTax({ ordinary: r66.wP, ltcg: 0, ssGross: 0, joint: false, f: 1, year: E.BASE_YEAR, nSeniors: 1 });
  return r66.wP > r62.wP + 1500 && tax66.marginal <= 0.22; // the age 65+ deduction; the senior deduction is phased out by the gains here
})());

T("terminal row has finite numeric flow defaults (never undefined/NaN)", (() => {
  const p = E.sanitizePlan({ planTo: 70, people: [{ age: 60, retAge: 65, claimAge: 70 }] });
  const last = E.simulate(p).rows.at(-1);
  return [last.need, last.tax, last.wP, last.wR, last.wX, last.ss, last.pension, last.marginal, last.spendOnly].every(
    (v) => typeof v === "number" && Number.isFinite(v) && v === 0
  );
})());

T("stripRetirementTemplate removes personal names, balances, salary, SSA checks, pensions, gain share, healthcare overrides, and spending while preserving ages/strategy", (() => {
  const p = E.sanitizePlan({
    hh: 2, spend: 145000, order: "smart", stateTax: 6, gainPct: 80, pensionSurv: 75, healthPre: 22000, healthMed: 11000, stress: { who: 1, age: 78 },
    people: [
      { name: "Alex", age: 62, retAge: 62, income: 0, preTax: 1900000, roth: 300000, taxable: 400000, ssMode: "manual", ssPia: 3800, claimAge: 70, pension: 2500 },
      { name: "Sam", age: 58, retAge: 65, income: 210000, preTax: 900000, roth: 100000, taxable: 50000, defPct: 20, matchPct: 6, otherMo: 800, claimAge: 67, pension: 1200 },
    ],
  });
  const tpl = E.stripRetirementTemplate(p);
  const def = E.planDefaults();
  const sim = E.simulate(tpl);
  return tpl.hh === 2
    && tpl.order === "smart"
    && tpl.stateTax === 6
    && tpl.gainPct === def.gainPct
    && tpl.pensionSurv === def.pensionSurv
    && tpl.healthPre === def.healthPre && tpl.healthMed === def.healthMed
    && tpl.stress.who === 1 && tpl.stress.age === 78
    && tpl.spend === def.spend
    && tpl.people[0].name === "" && tpl.people[1].name === ""
    && tpl.people[0].age === 62 && tpl.people[0].retAge === 62 && tpl.people[0].pension === 0
    && tpl.people[0].preTax === def.people[0].preTax && tpl.people[0].ssMode === "est"
    && sim.pia[0] > 0 && sim.rows[0].wages === def.people[1].income
    && tpl.people[1].age === 58 && tpl.people[1].retAge === 65 && tpl.people[1].income === def.people[1].income
    && tpl.people[1].preTax === def.people[1].preTax && tpl.people[1].pension === 0;
})());

T("smart withdrawal order draws Roth before >22% pre-tax when taxable is exhausted", (() => {
  const p = E.sanitizePlan({
    hh: 1, spend: 180000, order: "smart", stateTax: 0, infl: 0,
    people: [{ age: 66, retAge: 66, income: 0, preTax: 2000000, roth: 500000, taxable: 0, defPct: 0, matchPct: 0, otherMo: 0, ssMode: "manual", ssPia: 0, claimAge: 70 }],
  });
  const r0 = E.simulate(p).rows[0];
  const check = E.federalTax({ ordinary: r0.wP, ltcg: 0, ssGross: 0, joint: false, f: 1, year: E.BASE_YEAR, nSeniors: 1 });
  return r0.wP > 0 && r0.wR > 0 && check.marginal <= 0.22;
})());

T("couple penaltyOn is exempt once an older retired spouse is 59.5+ even if younger retired before 55", (() => {
  const p = E.sanitizePlan({
    hh: 2, spend: 60000, order: "conv", stateTax: 0, infl: 0,
    people: [
      { age: 52, retAge: 52, income: 0, preTax: 500000, roth: 0, taxable: 0, ssMode: "manual", ssPia: 0, claimAge: 67 },
      { age: 61, retAge: 61, income: 0, preTax: 500000, roth: 0, taxable: 0, ssMode: "manual", ssPia: 0, claimAge: 67 },
    ],
  });
  return E.simulate(p).rows[0].penalty === 0;
})());

T("RMD start age anchors to BASE_YEAR (age 67 in 2027 => born 1960 => RMD at 75)", (() => {
  const p = E.sanitizePlan({ hh: 1, people: [{ age: 67, retAge: 67 }] });
  return E.simulate(p).rmdAge === 75;
})());

T("stripRetirementAnon strips names while keeping balances, salaries, pensions, and spending", (() => {
  const p = E.sanitizePlan({
    hh: 2, spend: 145000, order: "smart", jointTaxable: 250000, basisStepUp: "community",
    people: [
      { name: "Alex", age: 62, retAge: 62, preTax: 1900000, pension: 2500 },
      { name: "Sam", age: 58, retAge: 65, income: 210000, preTax: 900000 },
    ],
  });
  const anon = E.stripRetirementAnon(p);
  return anon.people[0].name === "" && anon.people[1].name === ""
    && anon.spend === 145000 && anon.jointTaxable === 250000 && anon.basisStepUp === "community"
    && anon.people[0].preTax === 1900000 && anon.people[1].income === 210000;
})());

T("jointTaxable pools with individual taxable for couples, clamps to 0 for single, and is stripped from templates", (() => {
  const single = E.sanitizePlan({ hh: 1, jointTaxable: 120000, basisStepUp: "bogus" });
  const coupleJoint = E.sanitizePlan({
    hh: 2, jointTaxable: 100000, basisStepUp: "community",
    people: [{ age: 66, retAge: 66, income: 0, preTax: 0, roth: 0, taxable: 0 }, { age: 66, retAge: 66, income: 0, preTax: 0, roth: 0, taxable: 0 }],
  });
  const coupleSplit = E.sanitizePlan({
    hh: 2, jointTaxable: 0, basisStepUp: "community",
    people: [{ age: 66, retAge: 66, income: 0, preTax: 0, roth: 0, taxable: 60000 }, { age: 66, retAge: 66, income: 0, preTax: 0, roth: 0, taxable: 40000 }],
  });
  const rJ = E.simulate(coupleJoint), rS = E.simulate(coupleSplit);
  const tpl = E.stripRetirementTemplate(coupleJoint);
  return single.jointTaxable === 0 && single.basisStepUp === "common"
    && rJ.rows[0].X === 100000 && rS.rows[0].X === 100000
    && approx(rJ.endTotal, rS.endTotal, 1e-6) && approx(rJ.lifetimeTax, rS.lifetimeTax, 1e-6)
    && tpl.jointTaxable === 0 && tpl.basisStepUp === "community";
})());

T("IRC 1014 basis step-up on surviving-spouse death: community (100%) < common-law joint (50%) < none (0%) tax", (() => {
  const mk = (basisStepUp, jointTaxable, ind0, ind1) => E.simulate(E.sanitizePlan({
    hh: 2, spend: 120000, order: "conv", rRet: 0, divYield: 0, intYield: 0, infl: 0, stateTax: 5, gainPct: 80,
    jointTaxable, basisStepUp, stress: { who: 0, age: 70 }, survivorSpend: 100,
    people: [
      { age: 70, retAge: 70, income: 0, preTax: 0, roth: 0, taxable: ind0, ssMode: "manual", ssPia: 0, claimAge: 70 },
      { age: 70, retAge: 70, income: 0, preTax: 0, roth: 0, taxable: ind1, ssMode: "manual", ssPia: 0, claimAge: 70 },
    ],
  }));
  const noneJoint = mk("none", 1500000, 0, 0).rows[1];
  const commonJoint = mk("common", 1500000, 0, 0).rows[1];
  const commJoint = mk("community", 1500000, 0, 0).rows[1];
  const commonDeceasedInd = mk("common", 0, 1500000, 0).rows[1];
  const commonSurvivorInd = mk("common", 0, 0, 1500000).rows[1];
  return commJoint.tax === 0
    && commonDeceasedInd.tax === 0
    && commonJoint.tax > 0 && commonJoint.tax < noneJoint.tax
    && approx(commonSurvivorInd.tax, noneJoint.tax, 1e-6);
})());

T("basis step-up applies only once at death so post-death market growth creates new taxable gains later", (() => {
  const r = E.simulate(E.sanitizePlan({
    hh: 2, spend: 150000, order: "conv", rRet: 10, divYield: 0, intYield: 0, infl: 0, stateTax: 5, gainPct: 80,
    jointTaxable: 3000000, basisStepUp: "community", stress: { who: 0, age: 70 }, survivorSpend: 100,
    people: [
      { age: 70, retAge: 70, income: 0, preTax: 0, roth: 0, taxable: 0, ssMode: "manual", ssPia: 0, claimAge: 70 },
      { age: 70, retAge: 70, income: 0, preTax: 0, roth: 0, taxable: 0, ssMode: "manual", ssPia: 0, claimAge: 70 },
    ],
  }));
  // Year 1 (first widowed year): 100% stepped up to FMV -> $0 capital-gains tax.
  // Year 5 (after 4 years of 10% growth post-death): new unrealized gains accrued -> positive tax.
  return r.rows[1].tax === 0 && r.rows[5].tax > 0;
})());

T("employer matchMode: 'match' caps employer contribution by actual 401(k) deferral while 'auto' pays full % even at 0% deferral", (() => {
  const mk = (defPct, matchPct, matchMode) => E.simulate(E.sanitizePlan({
    hh: 1, infl: 0, wage: 0,
    people: [{ age: 40, retAge: 67, income: 100000, defPct, matchPct, matchMode, otherMo: 0, preTax: 0, roth: 0, taxable: 0 }],
  })).rows[0].employer;
  const zeroMatch = mk(0, 4, "match");
  const partialMatch = mk(2, 4, "match");
  const fullMatch = mk(10, 4, "match");
  const autoAtZero = mk(0, 4, "auto");
  const tpl = E.stripRetirementTemplate(E.sanitizePlan({ people: [{ matchPct: 8, matchMode: "auto" }] }));
  const bad = E.sanitizePlan({ people: [{ matchMode: "bogus" }] });
  return zeroMatch === 0
    && approx(partialMatch, 2000, 1)
    && approx(fullMatch, 4000, 1)
    && approx(autoAtZero, 4000, 1)
    && tpl.people[0].matchMode === "auto" && tpl.people[0].matchPct === E.personDefaults(0).matchPct
    && bad.people[0].matchMode === "match";
})());

T("2027 Saver's Match uses IRS phaseout rates, caps eligible contributions, and defaults off", (() => {
  const full = E.saversMatch(20500, false, 3000);
  const irsExample = E.saversMatch(30000, false, 1500);
  const jointExample = E.saversMatch(63000, true, 2000);
  const none = E.saversMatch(35500, false, 2000);
  const nonfinite = E.saversMatch(Number.NaN, false, Infinity) === 1000 && E.saversMatch(Infinity, false, 2000) === 0;
  const cleanDefault = E.sanitizePlan({});
  const single = E.sanitizePlan({ infl: 0, wage: 0, planTo: 41, people: [{ age: 40, retAge: 41, income: 20000, defPct: 10, matchPct: 0, otherMo: 0, preTax: 0, roth: 0, taxable: 0, saverMatchEligible: true }] });
  const row = E.simulate(single).rows[0];
  const disabled = E.simulate({ ...single, people: single.people.map((p) => ({ ...p, saverMatchEligible: false })) }).rows[0];
  return full === 1000 && irsExample === 285 && jointExample === 280 && none === 0 && nonfinite
    && cleanDefault.people[0].saverMatchEligible === false && row.saverMatch === 1000 && disabled.saverMatch === 0;
})());

T("retirementStateInfo covers all 50 states + DC (no-tax, retirement-exempt, CA/HI/KY/NC, community-property, SS-taxing) and sanitizePlan guards retState", (() => {
  const ca = retirementStateInfo("CA"), hi = retirementStateInfo("HI"), ky = retirementStateInfo("KY"), nc = retirementStateInfo("NC");
  const tx = retirementStateInfo("TX"), il = retirementStateInfo("IL"), pa = retirementStateInfo("PA"), co = retirementStateInfo("CO");
  const clean = E.sanitizePlan({ retState: "ca", stateTax: 9.3 });
  const bad1 = E.sanitizePlan({ retState: "constructor" });
  const bad2 = E.sanitizePlan({ retState: "XX" });
  const tpl = E.stripRetirementTemplate(clean);
  return RETIREMENT_STATES.length === 51
    && RETIREMENT_STATES.every((s) => s.ratePct >= 0 && s.ratePct <= 10)
    && ca.ratePct === 2.6 && ca.communityProp
    && hi.ratePct === 3.9 && ky.ratePct === 3.3 && nc.ratePct === 2.7
    && tx.ratePct === 0 && tx.noIncomeTax && tx.communityProp
    && il.ratePct === 0 && il.retExempt && il.wageRatePct === 4.7
    && pa.ratePct === 0 && pa.retExempt && pa.wageRatePct === 3.1
    && co.ratePct === 2.9 && co.taxesSS
    && clean.retState === "CA" && bad1.retState === "" && bad2.retState === ""
    && tpl.retState === "CA" && tpl.stateTax === 9.3;
})());

T("retirement-exempt state presets still tax working wages at their general rate", (() => {
  const working = E.simulate(E.sanitizePlan({ retState: "IL", stateTax: 0, planTo: 41, wage: 0,
    people: [{ age: 40, retAge: 41, income: 100000, defPct: 0, matchPct: 0, otherMo: 0, preTax: 0, roth: 0, taxable: 0 }] })).rows[0];
  const custom = E.simulate(E.sanitizePlan({ retState: "IL", stateTax: 2, planTo: 41, wage: 0,
    people: [{ age: 40, retAge: 41, income: 100000, defPct: 0, matchPct: 0, otherMo: 0, preTax: 0, roth: 0, taxable: 0 }] })).rows[0];
  return approx(working.stateTax, (100000 - 2925) * 0.0495, 0.01) && approx(custom.stateTax, 2000, 0.01);
})());
T("IA, MS, and PA retirement-income presets do not exempt modeled pre-tax distributions before the qualifying-age proxy", (() => {
  const distributionTax = (state, age) => E.simulate(E.sanitizePlan({ retState: state, stateTax: 0, planTo: age + 1, spend: 40000, healthPre: 0, healthMed: 0,
    people: [{ age, retAge: age, income: 0, preTax: 100000, roth: 0, taxable: 0, defPct: 0, matchPct: 0, otherMo: 0, ssMode: "manual", ssPia: 0 }] })).rows[0].stateTax;
  return retirementStateInfo("IA").retExemptAge === 55
    && retirementStateInfo("MS").retExemptAge === 60 && retirementStateInfo("PA").retExemptAge === 60
    && distributionTax("IA", 50) > 0 && distributionTax("IA", 55) === 0
    && distributionTax("MS", 58) > 0 && distributionTax("MS", 60) === 0
    && distributionTax("PA", 58) > 0 && distributionTax("PA", 60) === 0;
})());

T("Rule of 55 exempts the eligible current-employer balance after separation at 55", (() => {
  const p = E.sanitizePlan({ planTo: 56, infl: 0, wage: 0, rAcc: 0, rRet: 0, spend: 9000, healthPre: 0, healthMed: 0,
    people: [{ age: 54, retAge: 55, income: 0, preTax: 100000, rule55: 100000, roth: 0, taxable: 0, defPct: 0, otherMo: 0, matchPct: 0, ssMode: "manual", ssPia: 0 }] });
  return E.simulate(p).rows.find((r) => r.age === 55).penalty === 0;
})());
T("Rule of 55 does not exempt IRA balances", (() => {
  const p = E.sanitizePlan({ planTo: 56, infl: 0, wage: 0, rAcc: 0, rRet: 0, spend: 9000, healthPre: 0, healthMed: 0,
    people: [{ age: 54, retAge: 55, income: 0, preTax: 100000, rule55: 0, roth: 0, taxable: 0, defPct: 0, otherMo: 0, matchPct: 0, ssMode: "manual", ssPia: 0 }] });
  return E.simulate(p).rows.find((r) => r.age === 55).penalty > 0;
})());
T("Rule of 55 eligibility does not transfer to a spouse's pre-tax assets", (() => {
  const p = E.sanitizePlan({ hh: 2, planTo: 56, infl: 0, wage: 0, rAcc: 0, rRet: 0, spend: 9000, healthPre: 0, healthMed: 0,
    people: [
      { age: 54, retAge: 55, income: 0, preTax: 5000, rule55: 5000, roth: 0, taxable: 0, defPct: 0, otherMo: 0, matchPct: 0, ssMode: "manual", ssPia: 0 },
      { age: 54, retAge: 55, income: 0, preTax: 100000, rule55: 0, roth: 0, taxable: 0, defPct: 0, otherMo: 0, matchPct: 0, ssMode: "manual", ssPia: 0 },
    ] });
  const penalty = E.simulate(p).rows.find((r) => r.age === 55).penalty;
  return penalty > 0 && penalty < 900;
})());
T("Age 59½ removes the early-withdrawal penalty even while the account owner is still working", (() => {
  const p = E.sanitizePlan({ hh: 2, planTo: 56, infl: 0, wage: 0, rAcc: 0, rRet: 0, spend: 9000, healthPre: 0, healthMed: 0,
    people: [
      { age: 54, retAge: 55, income: 0, preTax: 0, roth: 0, taxable: 0, defPct: 0, otherMo: 0, matchPct: 0, ssMode: "manual", ssPia: 0 },
      { age: 60, retAge: 67, income: 0, preTax: 100000, roth: 0, taxable: 0, defPct: 0, otherMo: 0, matchPct: 0, ssMode: "manual", ssPia: 0 },
    ] });
  return E.simulate(p).rows.find((r) => r.age === 55).penalty === 0;
})());

T("Two-part employer match (50% up to 6% = 3% max) scales with deferral and ignores matchRate in Automatic mode", (() => {
  const mk = (defPct, matchMode = "match") => E.simulate(E.sanitizePlan({
    planTo: 42, infl: 0, wage: 0, rAcc: 0, rRet: 0, spend: 10000, healthPre: 0, healthMed: 0,
    people: [{ age: 40, retAge: 42, income: 100000, preTax: 0, roth: 0, taxable: 0, defPct, matchPct: 3, matchRate: 50, matchMode, otherMo: 0, ssMode: "manual", ssPia: 0 }],
  })).rows[0].employer;
  return approx(mk(4), 2000, 1) && approx(mk(6), 3000, 1) && approx(mk(10), 3000, 1) && approx(mk(0, "auto"), 3000, 1);
})());

T("Investment fees reduce effective returns identically in simulate and zero-volatility Monte Carlo", (() => {
  const withFee = E.sanitizePlan({ rAcc: 7, rRet: 5, fee: 1, vol: 0, planTo: 85 });
  const netZero = E.sanitizePlan({ rAcc: 6, rRet: 4, fee: 0, vol: 0, planTo: 85 });
  const sFee = E.simulate(withFee), sNet = E.simulate(netZero);
  const mcFee = E.monteCarlo(withFee, 20), mcNet = E.monteCarlo(netZero, 20);
  return approx(sFee.endTotal, sNet.endTotal, 1) && approx(mcFee.endMedian, mcNet.endMedian, 1) && approx(mcFee.endMedian, sFee.endTotal, 1);
})());

T("sanitizePlan guards hostile fee and matchRate values", (() => {
  const clean = E.sanitizePlan({ fee: 99, people: [{ matchRate: -10 }] });
  const clean2 = E.sanitizePlan({ fee: -5, people: [{ matchRate: 999 }] });
  return clean.fee === 5 && clean.people[0].matchRate === 1 && clean2.fee === 0 && clean2.people[0].matchRate === 200;
})());

T("stripRetirementTemplate resets spending drift to 0 while Exact and Anonymized plans keep it", (() => {
  const p = E.sanitizePlan({ hh: 1, drift: -1.5, people: [{ age: 45, retAge: 65, income: 90000 }] });
  return p.drift === -1.5 && E.stripRetirementTemplate(p).drift === 0 && E.stripRetirementAnon(p).drift === -1.5;
})());

// ── Regressions from the outside review (2026-12-23) ──
const solo = (o) => ({ age: 72, retAge: 65, income: 0, preTax: 0, roth: 0, taxable: 0, defPct: 0, matchPct: 0, otherMo: 0, ssMode: "manual", ssPia: 0, claimAge: 70, ...o });
T("survivor takes over the deceased's pre-tax money: no early-withdrawal penalty after 59½", (() => {
  const r = E.simulate(E.sanitizePlan({ hh: 2, spend: 130000, stress: { who: 0, age: 74 }, people: [solo({ preTax: 900000 }), solo({ preTax: 50000 })] }));
  return r.rows.every((w) => (w.penalty || 0) === 0);
})());
T("a survivor under 59½ pays no penalty on inherited pre-tax money", (() => {
  const r = E.simulate(E.sanitizePlan({ hh: 2, spend: 60000, stress: { who: 0, age: 66 }, people: [solo({ age: 65, preTax: 900000 }), solo({ age: 50, retAge: 50 })] }));
  return r.rows.filter((w) => w.widowed && w.wP > 0 && w.age2 < 59).every((w) => (w.penalty || 0) === 0);
})());
T("IRMAA applies from the first year for someone already retired on a high income", (() => {
  const r = E.simulate(E.sanitizePlan({ hh: 1, spend: 180000, people: [solo({ age: 66, retAge: 66, preTax: 3000000 })] }));
  return r.rows[0].irmaa > 0 && r.rows[1].irmaa > 0;
})());
T("PA age test is per person: a younger working spouse does not tax the older spouse's withdrawals", (() => {
  const r = E.simulate(E.sanitizePlan({ hh: 2, spend: 90000, retState: "PA", stateTax: 0, intYield: 0, divYield: 0,
    people: [solo({ age: 65, preTax: 900000 }), solo({ age: 50, retAge: 65, income: 60000 })] }));
  return r.rows[0].wP > 0 && approx(r.rows[0].stateTax, 0.0307 * 60000, 1);
})());
T("dividends and interest are taxed on what is still invested after the year's withdrawal", (() => {
  const run = (y) => E.simulate(E.sanitizePlan({ hh: 1, spend: 170000, divYield: y, intYield: y, gainPct: 0,
    people: [solo({ age: 70, retAge: 70, taxable: 100000, pension: 6000 })] })).rows[0];
  const w = run(2); // everything is withdrawn, so there is nothing left to pay a dividend
  return w.wX > 99999 && approx(w.tax, run(0).tax, 1);
})());
T("'Pre-tax first (to 22%)' counts dividends, so it doesn't spill into 24% while Roth is left", (() => {
  const r = E.simulate(E.sanitizePlan({ hh: 1, spend: 160000, order: "smart",
    people: [solo({ age: 67, retAge: 67, preTax: 2000000, taxable: 1500000, roth: 500000, ssPia: 3000, claimAge: 67 })] }));
  const w = r.rows[0];
  return w.marginal <= 0.22 + 1e-9;
})());
T("survivor of an early claimer gets at least 82.5% of the deceased's full benefit (SSA RIB-LIM)", (() => {
  const r = E.simulate(E.sanitizePlan({ hh: 2, spend: 40000, infl: 0, stress: { who: 0, age: 70 },
    people: [solo({ age: 66, retAge: 66, ssPia: 3000, claimAge: 62, preTax: 500000 }), solo({ age: 66, retAge: 66, ssPia: 0, preTax: 500000 })] }));
  return approx(r.rows.find((w) => w.widowed).ss, 0.825 * 3000 * 12, 2);
})());
T("each spouse's required distribution uses their own age and balance", (() => {
  const r = E.simulate(E.sanitizePlan({ hh: 2, spend: 10000, order: "conv",
    people: [solo({ age: 76, retAge: 65, preTax: 100000 }), solo({ age: 66, retAge: 65, preTax: 1000000 })] }));
  return approx(r.rows[0].rmd, 100000 / E.ultDivisor(76), 1); // the 66-year-old owes nothing yet
})());

T("a chosen state is taxed with its brackets and standard deduction, single or joint", (() => {
  const single = stateIncomeTax("MN", 50000), joint = stateIncomeTax("MN", 50000, { joint: true });
  return stateIncomeTax("PA", 60000) === 60000 * 0.0307 && stateIncomeTax("TX", 90000) === 0
    && stateIncomeTax("MS", 8000) === 0 && joint < single && joint >= 0;
})());
T("Roth IRA income limit counts a partner's pension, not just pay", (() => {
  const p = { defPct: 0, matchPct: 0, preTax: 0, roth: 0, taxable: 0, ssMode: "manual", ssPia: 0 };
  const run = (pension) => E.simulate(E.sanitizePlan({ hh: 2, spend: 0, healthPre: 0, healthMed: 0, planTo: 70, wage: 0, infl: 0,
    people: [{ ...p, age: 50, retAge: 67, income: 100000, otherMo: 500, otherDest: "roth" }, { ...p, age: 66, retAge: 66, income: 0, otherMo: 0, pension, pensionAge: 65 }] })).rows[0];
  return run(0).contribRoth === 6000 && run(30000).contribRoth === 0; // pension is monthly
})());
