// Pure plan functions behind the three MCP tools. No Worker or MCP imports, so node:test can run them.
// They reuse the site's own engines (src/collegeMath.js, src/retireEngine.js, the data files), so the
// connector and the planners can never disagree.
import { project, solveMonthly, fourYrFuture, stateTaxSaving, encodeState, MAX_KIDS } from "../../src/collegeMath.js";
import { COLLEGE, COLLEGE_INFL } from "../../src/collegeData.js";
import { STATE_TAX } from "../../src/stateTax.js";
import {
  planDefaults, sanitizePlan, simulate, monteCarlo, sustainableSpend, savingForOdds, earliestForOdds,
  isRetiredNow, ODDS_BAR, BASE_YEAR,
} from "../../src/retireEngine.js";

export const SITE = "https://fundlysavings.com/";
export const SCHOOLS = Object.keys(COLLEGE);
const RISK_BAR = 0.70; // same tiers as the planner: 85%+ on track, 70–84% borderline, under 70% at risk
const round = (n) => Math.round(n);
const round1 = (n) => Math.round(n * 10) / 10;
const b64 = (o) => btoa(JSON.stringify(o)); // plain-ASCII JSON; names are stripped to ASCII below

// Keep link payloads plain ASCII so btoa never throws and nothing odd rides along in a URL.
const asciiName = (s) => String(s ?? "").replace(/[^\x20-\x7e]/g, "").replace(/%/g, "").slice(0, 24);

// ───────────────────────── College ─────────────────────────
export function planCollege(input) {
  const kids = (input.children || []).slice(0, MAX_KIDS);
  if (kids.length < 1) throw new Error("children: give at least one child");
  const school = SCHOOLS.includes(input.school) ? input.school : "In-state public";
  const rate = input.return_pct ?? 7;
  const infl = input.inflation_pct ?? 2.5;
  const aid = input.aid_pct ?? 0;
  const code = input.state && STATE_TAX[String(input.state).toUpperCase()] ? String(input.state).toUpperCase() : "";
  const joint = input.filing !== "single";
  const year0 = new Date().getFullYear();
  const deflate = (v, yrs) => v / Math.pow(1 + infl / 100, yrs);

  const out = kids.map((k, i) => {
    const age = Math.min(17, Math.max(0, Math.round(k.age)));
    const start = Math.round(k.saved_so_far ?? 0), monthly = Math.round(k.monthly ?? 0);
    const yrs = 18 - age;
    const goalNom = Math.round(fourYrFuture(COLLEGE[school], yrs, COLLEGE_INFL) * (1 - aid / 100));
    const series = project(age, start, monthly, rate);
    const end = series[series.length - 1].balance;
    const need = goalNom > 0 ? solveMonthly(age, start, rate, goalNom) : null;
    return {
      child: asciiName(k.name) || `Child ${i + 1}`, age, college_starts: year0 + yrs, years_to_save: yrs,
      saved_so_far: start, monthly_saving: monthly,
      projected_at_18: { future_dollars: round(end), todays_dollars: round(deflate(end, yrs)) },
      four_year_cost_goal: { future_dollars: goalNom, todays_dollars: round(deflate(goalNom, yrs)) },
      funded_percent: goalNom > 0 ? Math.round((end / goalNom) * 100) : null,
      monthly_needed_to_hit_goal: need == null ? null : Math.ceil(need),
      _start: start, _monthly: monthly, _age: age, _goalNom: goalNom, _end: end,
    };
  });

  const info = code ? STATE_TAX[code] : null;
  const taxSavingYr = info ? Math.round(stateTaxSaving(info, out.map((c) => c._monthly * 12), joint, null)) : 0;
  const totEnd = out.reduce((a, c) => a + c._end, 0), totGoal = out.reduce((a, c) => a + c._goalNom, 0);

  const link = SITE + "#p=" + encodeState({
    c: out.map((c, i) => ({ name: asciiName(kids[i].name), age: c._age, start: c._start, monthly: c._monthly, lock: false, goalOverride: null })),
    s: school, r: rate, i: infl, d: false, a: aid, ts: code, tj: joint, tr: null,
  });

  const result = {
    summary: out.map((c) => `${c.child} (age ${c.age}): ${c.funded_percent ?? "n/a"}% funded at 18`).join("; "),
    children: out.map(({ _start, _monthly, _age, _goalNom, _end, ...c }) => c),
    ...(out.length > 1 ? { combined: { projected_future_dollars: round(totEnd), goal_future_dollars: totGoal,
        funded_percent: totGoal > 0 ? Math.round((totEnd / totGoal) * 100) : null,
        note: "Each child is measured at their own age 18, so the combined figure mixes years." } } : {}),
    ...(info ? { state_tax: { state: info.name, type: info.type, estimated_saving_per_year: taxSavingYr, filing: joint ? "joint" : "single",
        note: "Estimate for planning only; state rules, caps and rates change. Verify for your situation." } } : {}),
    assumptions: { school, annual_cost_today: COLLEGE[school], cost_growth_pct: COLLEGE_INFL * 100, return_pct: rate,
      inflation_pct: infl, expected_aid_pct: aid, contributions: "monthly, compounded monthly, nominal dollars",
      cost_source: "College Board Trends in College Pricing 2026 (all-in cost of attendance)" },
    open_in_fundly: link,
    disclaimer: "Educational estimate, not financial, tax or legal advice.",
  };
  return result;
}

// ───────────────────────── Retirement ─────────────────────────
function buildPlan(input) {
  const base = planDefaults();
  const ppl = (input.people || []).slice(0, 2);
  if (ppl.length < 1) throw new Error("people: give at least one person");
  const people = [0, 1].map((i) => {
    const q = ppl[i], d = base.people[i];
    if (!q) return d;
    // Anything the caller leaves out is 0, not the planner's demo default: a stranger's numbers must not leak in.
    return {
      ...d, name: asciiName(q.name), age: q.age, retAge: q.retire_age, income: q.salary ?? 0,
      preTax: q.pretax_balance ?? 0, roth: q.roth_balance ?? 0, taxable: q.taxable_balance ?? 0,
      defPct: q.deferral_pct ?? 0, rothShare: 0, matchPct: q.employer_match_pct ?? 0, otherMo: q.other_monthly_saving ?? 0,
      otherDest: "roth", claimAge: q.claim_age ?? 67,
      ssMode: q.ss_monthly_at_67 != null ? "manual" : "est", ssPia: q.ss_monthly_at_67 ?? d.ssPia,
      pension: q.pension_per_year ?? 0, pensionAge: q.pension_start_age ?? 65, pensionCola: false, lock: false,
    };
  });
  return sanitizePlan({
    ...base, hh: ppl.length, people,
    spend: input.spend_per_year ?? base.spend,
    rAcc: input.return_before_retirement_pct ?? base.rAcc, rRet: input.return_in_retirement_pct ?? base.rRet,
    infl: input.inflation_pct ?? base.infl, planTo: input.plan_to_age ?? base.planTo,
    stateTax: input.state_tax_pct ?? base.stateTax,
  });
}

export function planRetirement(input) {
  const plan = buildPlan(input);
  const n = plan.hh;
  const infl = plan.infl / 100;
  const dfl = (t) => Math.pow(1 + infl, -t);
  const res = simulate(plan);
  const fr = res.firstRet ?? { t: res.T, total: res.endTotal, age: res.endAge };
  const supports = sustainableSpend(plan); // deterministic break-even, today's $
  const mc = monteCarlo(plan, 500);
  const odds = mc.success;
  const verdict = odds >= ODDS_BAR ? "on track" : odds >= RISK_BAR ? "borderline" : "at risk";
  const age0 = plan.people[0].age;

  const result = {
    summary: `${Math.round(odds * 100)}% of 500 simulated markets last to age ${plan.planTo} (${verdict}). ` +
      `About $${round(fr.total * dfl(fr.t)).toLocaleString("en-US")} in today's dollars at retirement (age ${fr.age}).`,
    at_retirement: { age_of_first_retiree: fr.age, balance_todays_dollars: round(fr.total * dfl(fr.t)), balance_future_dollars: round(fr.total) },
    market_odds: { percent: Math.round(odds * 100), simulations: mc.sims, verdict,
      tiers: "85%+ on track, 70-84% borderline, under 70% at risk", seeded: true },
    steady_return: { supports_per_year_todays_dollars: round(supports), target_per_year_todays_dollars: plan.spend,
      percent_of_target: plan.spend > 0 ? Math.round((supports / plan.spend) * 100) : null,
      runs_out_at_age: res.depletedT != null ? age0 + res.depletedT : null },
    social_security_monthly_todays_dollars: res.pia.slice(0, n).map((p, i) => ({ person: i + 1, at_age_67: round(p), claims_at: res.ssStart[i] })),
    people: plan.people.slice(0, n).map((p, i) => ({ person: i + 1, age: p.age, retire_age: p.retAge, already_retired: isRetiredNow(p) })),
    assumptions: { spending_target_per_year_todays_dollars: plan.spend, return_before_retirement_pct: plan.rAcc,
      return_in_retirement_pct: plan.rRet, inflation_pct: plan.infl, market_volatility_pct: plan.vol, plan_to_age: plan.planTo,
      state_tax_pct: plan.stateTax, tax_year_constants: BASE_YEAR, unspecified_savings_fields: "treated as 0" },
    not_modeled: "Long-term care, Roth conversions, state-specific rules (including states that tax Social Security), taxable interest and dividends.",
    open_in_fundly: retirementLink(plan),
    disclaimer: "Educational estimate, not financial, tax or legal advice.",
  };

  if (input.include_levers && odds < ODDS_BAR) {
    // Heavier: each solver reruns many simulations. Off by default to keep every call fast and cheap.
    const levers = { target: "85% odds" };
    const need = plan.people.slice(0, n).map((p, k) => (isRetiredNow(p) ? null : savingForOdds(plan, k, ODDS_BAR, 250)));
    levers.monthly_saving_needed = need.map((x, k) => (x ? { person: k + 1, per_month: x.monthly, percent_of_pay: x.pctPay } : null));
    const early = earliestForOdds(plan, ODDS_BAR, 250, 0);
    levers.earliest_retirement_age_for_85_percent_odds_person_1 = early ?? null;
    result.levers = levers;
  }
  return result;
}

function retirementLink(plan) {
  return SITE + "#r=" + b64({ p: { ...plan, people: plan.people.slice(0, plan.hh) }, d: 1 });
}

// ───────────────────────── open_plan_link ─────────────────────────
export function planLink(input) {
  if (input.goal === "college") {
    if (!input.college) throw new Error("college: required when goal is college");
    return { goal: "college", open_in_fundly: planCollege(input.college).open_in_fundly };
  }
  if (!input.retirement) throw new Error("retirement: required when goal is retirement");
  return { goal: "retirement", open_in_fundly: retirementLink(buildPlan(input.retirement)) };
}
