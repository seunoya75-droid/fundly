// What the line under the retirement hero says, one prompt at a time: first the inputs still at their example values,
// then a withdrawal order that would cut tax without leaving less behind.
import { personDefaults, planDefaults, simulate } from "../retireEngine.js";
import { ORDERS } from "./constants.js";

// What has not been changed yet, with the Setup rows to open and what to scroll to. Each label is true on its own:
// a balance already typed is never listed.
export function exampleGroups(plan) {
  const d = planDefaults(), n = plan.hh;
  const people = plan.people.slice(0, n), ids = people.map((_, i) => i);
  const same = (key) => ids.every((i) => people[i][key] === personDefaults(i)[key]);
  const taxable = people.reduce((a, p) => a + p.taxable, n === 2 ? plan.jointTaxable || 0 : 0);
  const sameTaxable = taxable === ids.reduce((a, i) => a + personDefaults(i).taxable, 0);
  const rows = (row) => (n === 2 ? { ss0card: true, [`ss0${row}`]: true } : { [`ss0${row}`]: true });
  const out = [];
  const add = (label, row, target) => out.push({ label, open: row === null ? {} : rows(row), target });
  const balances = [["pre-tax balance", same("preTax")], ["Roth balance", same("roth")], ["other savings", sameTaxable]];
  if (balances.every((b) => b[1])) add("savings", "bal", "#saved-balances-0");
  else balances.filter((b) => b[1]).forEach(([label]) => add(label, "bal", "#saved-balances-0"));
  if (same("defPct") && same("otherMo")) add("monthly saving", "sav", "#saving-0");
  if (["ssMode", "claimAge", "ssYears", "ssPia", "pension"].every(same)) add("Social Security", "", "#ss-detail-0");
  if (plan.spend === d.spend) add("spending", null, '#controls input[aria-label^="Lifestyle spending per year"]');
  return out;
}

// The order that saves the most lifetime tax, if it is worth mentioning: at least $5,000 and 5%, lasting at least as
// long, leaving at least as much and no more of it pre-tax. Tax that is only put off is not tax saved.
export function cheaperOrder(eff, res, lifeTax) {
  if (!res.ok) return null;
  const mine = lifeTax(res), leftPre = (r) => r.rows[r.rows.length - 1].P;
  let best = null;
  for (const o of ORDERS) {
    if (o.id === eff.order) continue;
    const r = simulate({ ...eff, order: o.id });
    const save = mine - lifeTax(r);
    const noWorse = r.ok && r.endTotal >= res.endTotal - 1 && leftPre(r) <= leftPre(res) + 1;
    if (noWorse && save >= 5000 && save >= mine * 0.05 && (!best || save > best.save)) best = { save, id: o.id, name: o.name };
  }
  return best;
}
