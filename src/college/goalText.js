// Wording for the combined goal, shared by the hero, the PDF, the CSV and the screen-reader summary.

// Children whose own balance misses their own goal (same 0.1% tolerance as the hero). `items`: [{ balance, goal }] in nominal dollars.
export const countShort = (items) => items.filter((k) => k.goal > 0 && k.balance < k.goal - Math.max(1, k.goal * 0.001)).length;
export const shortText = (n) => `${n} ${n === 1 ? "child" : "children"} short`;

// One rounding for every funded percentage (screen, PDF, CSV, screen reader): round down, so nothing reads 100% early.
export const wholePct = (pct) => {
  const p = pct + 1e-9; // 0.57 * 100 is 56.999999999999993
  return p >= 99.9 ? Math.max(100, Math.floor(p)) : Math.floor(p);
};
export const noGoalText = (n) => `${n} ${n === 1 ? "child" : "children"} without a goal not counted`;

// What the goal figure is: the estimate (sticker price, or net of aid) or something the visitor typed, which aid never changes.
export function goalBasis(kids, aidPct, sticker = "sticker") {
  const withGoal = kids.filter((k) => k.goalNom > 0);
  const custom = withGoal.filter((k) => k.goalOverride != null).length;
  if (custom) return custom === withGoal.length ? "custom goal" : "includes a custom goal";
  return aidPct > 0 ? `after ~${aidPct}% aid` : sticker;
}
