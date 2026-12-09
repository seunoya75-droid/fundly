// Background worker: market odds and the odds-based solvers (~0.2–2 s), off the main thread.
// In: { id, plan }. Out: { id, mc, needs, earliest, spend, partial } — posted twice: odds first, then solvers.
import { monteCarlo, deferralForOdds, earliestForOdds, spendForOdds, isRetiredNow, ODDS_BAR } from "./retireEngine.js";

export function computeOdds(plan, post) {
  const n = plan.hh;
  const people = plan.people.slice(0, n);
  const needs = people.map(() => undefined);
  // A locked person's deferral is solved first: it changes the plan the odds describe.
  const lockK = people.findIndex((p) => p.lock && !isRetiredNow(p));
  if (lockK >= 0) needs[lockK] = deferralForOdds(plan, lockK, ODDS_BAR, 500);
  const eff = {
    ...plan,
    people: plan.people.map((p, k) => (k === lockK && needs[k] != null ? { ...p, defPct: needs[k] } : p)),
  };
  const mc = monteCarlo(eff, 500);
  post({ mc, needs: needs.slice(), earliest: people.map(() => undefined), spend: undefined, partial: true });
  people.forEach((p, k) => {
    if (k === lockK) return;
    needs[k] = isRetiredNow(p) ? null : deferralForOdds(eff, k, ODDS_BAR, 500);
  });
  const earliest = people.map((p, k) => (isRetiredNow(p) ? null : earliestForOdds(eff, ODDS_BAR, 500, k)));
  const spend = mc.success < ODDS_BAR ? spendForOdds(eff, ODDS_BAR, 500) : eff.spend;
  post({ mc, needs, earliest, spend, partial: false });
}

if (typeof self !== "undefined" && typeof window === "undefined") {
  self.onmessage = (e) => {
    const { id, plan } = e.data;
    computeOdds(plan, (r) => self.postMessage({ id, ...r }));
  };
}
