import { UNINDEXED_BRACKETS } from "../stateBrackets.js";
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
      ? `The model assumes each person’s own pension and pre-tax withdrawals are tax-free from age ${info.retExemptAge}; it applies the state’s general tax rules before then. Disability, survivor, and plan-specific exceptions are not modeled.`
      : `Qualifying retirement withdrawals are modeled tax-free; ${info.name}’s general tax rules apply to wages and realized gains.`);
  } else {
    bits.push(`Each year is taxed with ${info.name}’s 2027 brackets and standard deduction (joint for couples), ${UNINDEXED_BRACKETS.has(info.code) ? "with the brackets fixed because the state does not raise them for inflation" : "indexed for inflation"}. Amounts the state has not yet published for 2027 use 2026’s. The ${info.ratePct}% in Assumptions is the average on $60,000 for a single filer; type a different figure there to use one flat rate instead.`);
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
