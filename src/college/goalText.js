// Wording for the combined goal, shared by the hero, the PDF, the CSV and the screen-reader summary.

// Children whose own balance misses their own goal (same 0.1% tolerance as the hero). `items`: [{ balance, goal }] in nominal dollars.
export const countShort = (items) => items.filter((k) => k.goal > 0 && k.balance < k.goal - Math.max(1, k.goal * 0.001)).length;
export const shortText = (n) => `${n} ${n === 1 ? "child" : "children"} short`;

// What the goal figure is: the estimate (sticker price, or net of aid) or something the visitor typed, which aid never changes.
export function goalBasis(kids, aidPct, sticker = "sticker") {
  const withGoal = kids.filter((k) => k.goalNom > 0);
  const custom = withGoal.filter((k) => k.goalOverride != null).length;
  if (custom) return custom === withGoal.length ? "custom goal" : "includes a custom goal";
  return aidPct > 0 ? `after ~${aidPct}% aid` : sticker;
}
