// What the line under the retirement hero says, one prompt at a time: first the inputs still at their example values,
// then a withdrawal order that would cut tax without leaving less behind.
import { isRetiredNow, personDefaults, planDefaults, simulate } from "../retireEngine.js";
import { ORDERS } from "./constants.js";

// What may still need checking, with the Setup rows to open and the row to go to. Labels name a whole group, and the
// link lands on the group's row rather than in a field, so nothing typed next can overwrite a number already entered.
export function exampleGroups(plan) {
  const d = planDefaults(), n = plan.hh;
  const people = plan.people.slice(0, n), ids = people.map((_, i) => i);
  const is = (i, key) => people[i][key] === personDefaults(i)[key];
  const rows = (i, row) => (n === 2 ? { [`ss${i}card`]: true, [`ss${i}${row}`]: true } : { [`ss${i}${row}`]: true });
  const rowOf = (id) => `#controls [data-row="${id}"]`;
  const out = [];
  const add = (label, open, target) => out.push({ label, open, target });

  const saved = ids.find((i) => is(i, "preTax") || is(i, "roth"));
  const taxable = people.reduce((a, p) => a + p.taxable, n === 2 ? plan.jointTaxable || 0 : 0);
  const sameTaxable = taxable === ids.reduce((a, i) => a + personDefaults(i).taxable, 0);
  if (saved !== undefined) add("savings", rows(saved, "bal"), rowOf(`saved-balances-${saved}`));
  else if (sameTaxable) add("savings", n === 2 ? { joint: true } : rows(0, "bal"), rowOf(n === 2 ? "joint-taxable" : "saved-balances-0"));

  // Someone retired has no saving row, and a lock sets the amount for them.
  const savers = ids.filter((i) => !isRetiredNow(people[i]) && !people[i].lock);
  if (savers.length && savers.every((i) => is(i, "defPct") && is(i, "otherMo"))) {
    add("monthly saving", rows(savers[0], "sav"), rowOf(`saving-${savers[0]}`));
  }
  // Years worked follows the retirement age by itself, so only a figure typed over that guess counts.
  const sameSs = (i) => ["ssMode", "claimAge", "ssPia", "pension"].every((k) => is(i, k))
    && people[i].ssYears === Math.min(35, Math.max(10, people[i].retAge - 22));
  if (ids.every(sameSs)) add("Social Security", rows(0, ""), rowOf("ss-detail-0"));
  if (plan.spend === d.spend) add("spending", {}, '#controls input[aria-label^="Lifestyle spending per year"]');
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
