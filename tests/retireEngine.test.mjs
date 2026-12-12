// Engine unit tests: tax, Social Security, RMD rules, invariants, limits, and regressions for this branch's fixes.
// Run: npm test   (node --test; no dependencies). ENGINE env var points the suite at another copy of the engine
// (used to prove a regression test fails on the code before its fix).
import { test } from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";

const enginePath = process.env.ENGINE ? path.resolve(process.env.ENGINE) : path.resolve("src/retireEngine.js");
const E = await import(pathToFileURL(enginePath).href);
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
