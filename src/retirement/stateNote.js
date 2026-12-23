import { STATE_RETIREMENT_RULES } from "../stateRetirement.js";

export function stateSummaryNote(info, isCouple, currentRate) {
  if (!info) return null;
  const custom = Math.abs(currentRate - info.ratePct) > 0.005;
  const bits = [];
  if (custom) {
    bits.push(`Using your custom ${currentRate}% rate for wages, retirement income, and realized gains in ${info.name}.`);
  } else if (info.noIncomeTax) {
    bits.push("No state income tax.");
  } else if (info.retExempt) {
    bits.push(info.retExemptAge
      ? `The model assumes the 0% retirement-income exclusion applies once all household members reach age ${info.retExemptAge}; it applies the ${info.wageRatePct}% general rate before then. Disability, survivor, and plan-specific exceptions are not modeled.`
      : `Qualifying retirement withdrawals are modeled tax-free; a ${info.wageRatePct}% general rate applies to wages and realized gains.`);
  } else {
    bits.push(`Estimated average 2026 rate (${info.ratePct}%) on $60,000 of retirement income for a single filer. Edit it in Assumptions if yours differs.`);
  }
  const rule = STATE_RETIREMENT_RULES[info.code];
  if (!custom && !info.noIncomeTax && !info.retExempt) {
    bits.push(rule ? rule.note : "No general exclusion for private retirement income is modeled, and Social Security is left out.");
  } else if (custom && rule) {
    bits.push("A custom rate doesn’t apply this state’s exclusions or Social Security rule.");
  }
  if (isCouple && info.communityProp) bits.push("Community-property state (100% basis step-up on death).");
  return bits.join(" ");
}
