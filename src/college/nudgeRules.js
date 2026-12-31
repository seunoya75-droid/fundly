// The example inputs a college visitor has not touched yet, with what to scroll to.
import { childDefaults } from "../collegeMath.js";

// A child is listed while their saved amount or monthly contribution is still the example's. A lock sets the
// contribution for them, so it is not theirs to check then.
const untouched = (c, i) => { const d = childDefaults(i); return c.start === d.start || (!c.lock && c.monthly === d.monthly); };

export function collegeExampleGroups({ children, schoolType, aidPct }) {
  const out = [];
  children.forEach((c, i) => {
    if (untouched(c, i)) out.push({ label: c.name.trim() || `Child ${i + 1}`, child: i, target: `#controls input[aria-label="Child ${i + 1} name"]` });
  });
  if (schoolType === "In-state public") out.push({ label: "college type", target: '#controls [aria-label="College plan"]' });
  if (aidPct === 0) out.push({ label: "expected aid", target: "#expected-aid" });
  return out;
}
