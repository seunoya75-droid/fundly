// Before/after safety net: node scripts/golden.mjs out.json, then node scripts/golden.mjs --diff a.json b.json
// Records results for thousands of seeded random plans so every changed number can be traced to a fix.
import fs from "node:fs";
import * as E from "../src/retireEngine.js";
import { STATE_TAX, retirementStateInfo } from "../src/stateTax.js";
import { stateTaxSaving } from "../src/collegeMath.js";

if (process.argv[2] === "--diff") {
  const [a, b] = process.argv.slice(3).map((f) => JSON.parse(fs.readFileSync(f)));
  const groups = {};
  for (const k of Object.keys(a)) {
    const [kind, , tags] = k.split("|");
    const g = (groups[`${kind} ${tags}`] ||= { changed: 0, total: 0 });
    g.total++;
    if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) g.changed++;
  }
  for (const [g, v] of Object.entries(groups).sort()) if (v.changed) console.log(`${g}: ${v.changed}/${v.total} changed`);
  console.log("cases", Object.keys(a).length);
} else {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647, pick = (x) => x[Math.floor(r() * x.length)];
  const codes = Object.keys(STATE_TAX), out = {};
  for (let k = 0; k < 8000; k++) {
    const d = E.planDefaults(), hh = r() < 0.5 ? 2 : 1;
    const people = [0, 1].slice(0, hh).map(() => {
      const age = 25 + Math.floor(r() * 60);
      return { ...d.people[0], age, retAge: pick([age, 55, 62, 67, 70]), income: r() * 3e5, preTax: r() * 3e6, roth: r() * 5e5,
        taxable: pick([0, r() * 2e6]), pension: pick([0, 0, r() * 6000]), claimAge: pick([62, 67, 70]), otherMo: pick([0, 1000]) };
    });
    const state = pick(["", ...codes]);
    const stress = hh === 2 && r() < 0.3 ? { who: pick([0, 1]), age: 60 + Math.floor(r() * 25) } : null;
    const plan = E.sanitizePlan({ ...d, hh, people, retState: state, stateTax: state ? retirementStateInfo(state).ratePct : 3,
      order: pick(["conv", "smart", "prop"]), spend: 30000 + r() * 180000, stress, jointTaxable: hh === 2 ? r() * 5e5 : 0 });
    const x = E.simulate(plan);
    const tags = [stress ? "widow" : "", plan.people.some((p) => p.retAge <= p.age) ? "retiredNow" : "", state || "noState", hh === 2 ? "couple" : "single"].filter(Boolean).join(" ");
    const coarse = [stress ? "widow" : "no-widow", plan.people.some((p) => p.retAge <= p.age) ? "retired-now" : "working", ["CO", "PA", "IA", "MS"].includes(state) ? state : "other-state"].join(" ");
    out[`retire|${k} ${tags}|${coarse}`] = [Math.round(x.endTotal), Math.round(x.lifetimeTax), x.depletedT ?? null];
  }
  for (const code of codes) for (const joint of [false, true]) for (const kids of [1, 2, 4]) for (const amt of [600, 3000, 12000, 30000])
    out[`college|${code} ${joint} ${kids} ${amt}|${code}`] = Math.round(stateTaxSaving(STATE_TAX[code], Array(kids).fill(amt), joint) * 100);
  fs.writeFileSync(process.argv[2], JSON.stringify(out));
  console.log("recorded", Object.keys(out).length);
}
