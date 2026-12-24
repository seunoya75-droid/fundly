// Prints Fundly's first-year cash flows for the households in scripts/households.py (JSON on stdin).
import * as E from "../src/retireEngine.js";
import { retirementStateInfo } from "../src/stateTax.js";
import { readFileSync } from "node:fs";

const out = JSON.parse(readFileSync(0, "utf8")).map((h) => {
  const d = E.planDefaults();
  const people = h.people.map((p, i) => ({ ...d.people[i], roth: 0, taxable: 0, pension: 0, ssMode: "manual", ssPia: 0, matchPct: 0, defPct: 0, otherMo: 0, ...p }));
  const plan = E.sanitizePlan({ ...d, hh: people.length, people: people.length === 2 ? people : [people[0], d.people[1]],
    retState: h.state, stateTax: retirementStateInfo(h.state).ratePct, spend: h.spend, order: h.order || "conv", jointTaxable: h.joint || 0 });
  const r = E.simulate(plan).rows[0];
  const { wP, wR, wX, ss, pension, fedTax, stateTax, penalty, irmaa, need, shortfall, surplus, netWork, fica, wages, contribPre } = r;
  return { wP, wR, wX, ss, pension, fedTax, stateTax, penalty, irmaa, need, shortfall, surplus, netWork, fica, wages, contribPre };
});
console.log(JSON.stringify(out));
