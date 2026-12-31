// One quiet line under the hero, one prompt at a time: first the inputs still at their example values, then a
// withdrawal order that would cut tax without leaving less behind. Either can be dismissed for the tab.
import { useState } from "react";
import { personDefaults, planDefaults, simulate } from "../retireEngine.js";
import { fmt, scrollBehavior } from "../ui.jsx";
import { ORDERS } from "./constants.js";

const KEY = "fundly-nudge";

// Each group of inputs still at its example value, with the Setup rows to open and what to scroll to.
export function exampleGroups(plan) {
  const d = planDefaults(), n = plan.hh;
  const people = plan.people.slice(0, n), ids = people.map((_, i) => i);
  const sameSaved = (i) => people[i].preTax === personDefaults(i).preTax && people[i].roth === personDefaults(i).roth;
  const taxable = people.reduce((a, p) => a + p.taxable, n === 2 ? plan.jointTaxable || 0 : 0);
  const sameTaxable = taxable === ids.reduce((a, i) => a + personDefaults(i).taxable, 0);
  const rows = (i, row) => (n === 2 ? { [`ss${i}card`]: true, [`ss${i}${row}`]: true } : { [`ss${i}${row}`]: true });
  const out = [];
  if (sameTaxable && ids.every(sameSaved)) out.push({ label: "savings", open: rows(0, "bal"), target: "saved-balances-0" });
  if (ids.every((i) => people[i].ssMode === personDefaults(i).ssMode && people[i].claimAge === personDefaults(i).claimAge)) {
    out.push({ label: "Social Security", open: rows(0, ""), target: "ss-detail-0" });
  }
  if (plan.spend === d.spend) out.push({ label: "spending", open: {}, target: null });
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

const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };

export function useDismissed() {
  const [gone, setGone] = useState(read);
  return [gone, (kind) => setGone((g) => {
    const next = { ...g, [kind]: 1 };
    try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
    return next;
  })];
}

// Scroll to a Setup row once it has opened, and put focus there.
export function goToInput(target) {
  setTimeout(() => {
    const el = target ? document.getElementById(target) : document.querySelector('#controls input[aria-label^="Lifestyle spending per year"]');
    if (!el) return;
    el.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
    (el.matches("input") ? el : el.querySelector("input, select, button"))?.focus({ preventScroll: true });
  }, 220); // after the row's opening animation
}

export function Nudge({ nudge, onDismiss }) {
  if (!nudge) return null;
  return (
    <div className="no-print ret-nudge">
      <p>
        {nudge.kind === "examples" ? (
          <>Still example numbers:{" "}
            {nudge.groups.map((g, k) => (
              <span key={g.label}>{k > 0 && " · "}<button type="button" className="tap-inline ret-nudge-link" onClick={g.go}>{g.label}</button></span>
            ))}
          </>
        ) : (
          <>Another withdrawal order could save <strong>{fmt(nudge.save)}</strong> in tax.{" "}
            <button type="button" className="tap-inline ret-nudge-link" onClick={nudge.go}>Compare</button>
          </>
        )}
      </p>
      <button type="button" className="tap ret-nudge-x" aria-label="Dismiss this tip" onClick={() => onDismiss(nudge.kind)}>×</button>
    </div>
  );
}
