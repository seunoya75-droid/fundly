// What the line under the retirement hero says, one prompt at a time: first the inputs still at their example values,
// then a withdrawal order that would cut tax without leaving less behind.
import { personDefaults, planDefaults, simulate } from "../retireEngine.js";
import { ORDERS } from "./constants.js";

// Each group of inputs still at its example value, with the Setup rows to open and what to scroll to.
export function exampleGroups(plan) {
  const d = planDefaults(), n = plan.hh;
  const people = plan.people.slice(0, n), ids = people.map((_, i) => i);
  const sameSaved = (i) => people[i].preTax === personDefaults(i).preTax && people[i].roth === personDefaults(i).roth;
  const taxable = people.reduce((a, p) => a + p.taxable, n === 2 ? plan.jointTaxable || 0 : 0);
  const sameTaxable = taxable === ids.reduce((a, i) => a + personDefaults(i).taxable, 0);
  const rows = (i, row) => (n === 2 ? { [`ss${i}card`]: true, [`ss${i}${row}`]: true } : { [`ss${i}${row}`]: true });
  const out = [];
  if (sameTaxable && ids.every(sameSaved)) out.push({ label: "savings", open: rows(0, "bal"), target: "#saved-balances-0" });
  if (ids.every((i) => people[i].ssMode === personDefaults(i).ssMode && people[i].claimAge === personDefaults(i).claimAge)) {
    out.push({ label: "Social Security", open: rows(0, ""), target: "#ss-detail-0" });
  }
  if (plan.spend === d.spend) out.push({ label: "spending", open: {}, target: '#controls input[aria-label^="Lifestyle spending per year"]' });
  return out;
}

// The order that saves the most lifetime tax, if it is worth mentioning: at least $5,000 and 5%, lasting at least as
// long and leaving at least as much. Less tax alone is not better.
export function cheaperOrder(eff, res, lifeTax) {
  if (!res.ok) return null;
  const mine = lifeTax(res);
  let best = null;
  for (const o of ORDERS) {
    if (o.id === eff.order) continue;
    const r = simulate({ ...eff, order: o.id });
    const save = mine - lifeTax(r);
    if (r.ok && r.endTotal >= res.endTotal - 1 && save >= 5000 && save >= mine * 0.05 && (!best || save > best)) best = save;
  }
  return best;
}
