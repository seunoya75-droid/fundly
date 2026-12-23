// The retirement planner's CSV download.
import { csvCell, csvCommentRow } from "../collegeMath.js";
import { isRetiredNow } from "../retireEngine.js";
import { ORDERS } from "./constants.js";

export function exportRetirementCSV({ allRetiredNow, real, eff, succ, succLabel, mcSims, effStateInfo, n, dies, people, nm, res, rows, dfl }) {
  const cell = csvCell;
  const m = (v, t) => Math.round(v * dfl(t));
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const allRet = allRetiredNow;
  const meta = [
    ["Fundly retirement projection"],
    ["Generated", today],
    ["Dollar basis", real ? "Today's dollars (inflation removed)" : "Future dollars (nominal, at the time)"],
    [allRet ? "Return %" : "Return before / after retirement %", allRet ? `${eff.rRet}` : `${eff.rAcc} / ${eff.rRet}`],
    ...(eff.fee > 0 ? [["Investment fees %", eff.fee]] : []),
    ["Volatility %", eff.vol],
    ["Chance money lasts", succ != null ? `${succLabel} of ${mcSims} simulated markets` : "calculating"],
    ["Inflation %", eff.infl],
    ["Wage growth %", eff.wage],
    ["Lifestyle spending (today's $/yr)", eff.spend],
    ...(eff.drift !== 0 ? [["Yearly spending change %/yr", eff.drift]] : []),
    ["Healthcare before / on Medicare (today's $/yr)", `${eff.healthPre} / ${eff.healthMed} (+${eff.healthPremium}% above inflation)`],
    ["Plan runs to age", eff.planTo],
    ["Roth money you put in %", eff.rothBasisPct],
    ["Qualified dividends % (taxable account)", eff.divYield],
    ["Interest % (taxable account)", eff.intYield],
    ["State tax rate %", effStateInfo ? `${eff.stateTax}% (${effStateInfo.name})` : eff.stateTax],
    ["Withdrawal order", ORDERS.find((o) => o.id === eff.order)?.name || eff.order],
    ...(n === 2 ? [["Joint brokerage & savings", eff.jointTaxable || 0]] : []),
    ...(eff.stress && n === 2 ? [["Surviving-spouse test", `${dies(eff.stress.who)} at ${eff.stress.age}, spending ${eff.survivorSpend}% of the couple's afterwards, ${eff.basisStepUp === "community" ? "community-property 100% basis step-up" : eff.basisStepUp === "none" ? "no basis step-up" : "common-law basis step-up"}${eff.pensionSurv > 0 ? `, ${eff.pensionSurv}% of a deceased spouse's pension continues` : ""}`]] : []),
    ["Note", "Planning estimate using 2027 federal tax and Social Security rules indexed for inflation, 2026 state tax rules when a state is chosen, a steady return, Medicare IRMAA, and the net investment income tax. Both spouses are modeled to plan age unless a surviving-spouse test is listed. Educational use only, not financial, investment, tax, or legal advice."],
  ].map(csvCommentRow);
  const who = people.map((p, i) => csvCommentRow([
    nm(i), `age ${p.age}`, isRetiredNow(p) ? "retired" : `retires ${p.retAge}`,
    `salary ${p.income}`, ...(isRetiredNow(p) ? [] : [`401k ${p.defPct}%`, `${p.matchMode === "auto" ? "employer auto" : "match"} ${p.matchPct}%${p.matchMode !== "auto" && (p.matchRate ?? 100) !== 100 ? ` (${p.matchRate}%)` : ""}`, ...(p.otherMo > 0 ? [`other ${p.otherMo}/mo to ${({ roth: "Roth IRA", trad: "traditional IRA", taxable: "taxable" })[p.otherDest] || p.otherDest}`] : [])]),
    `claims SS ${res.ssStart[i]}`, ...(p.pension > 0 ? [`pension ${p.pension}/mo @ ${p.pensionAge}`] : []),
  ]));
  const header = ["calendar_year", people.length === 2 ? `age_${nm(0)}` : "age", ...(n === 2 ? [`age_${nm(1)}`] : []), "pretax_balance", "roth_balance", "taxable_balance", "total_balance",
    "wages", "saved_by_you", "employer_match", "federal_savers_match", "social_security", "pension", "withdrawal_pretax", "withdrawal_roth", "withdrawal_taxable", "required_min_distribution",
    "federal_tax", "state_tax", "early_withdrawal_penalty", "total_tax", "lifestyle_spending", "healthcare", "medicare_irmaa", "shortfall"].map(cell);
  const body = rows.map((r) => [r.year, r.age, ...(n === 2 ? [r.age2] : []), m(r.P, r.t), m(r.R, r.t), m(r.X, r.t), m(r.total, r.t),
    m(r.wages || 0, r.t), m((r.contribPre || 0) + (r.contribRoth || 0) + (r.contribTaxable || 0), r.t), m(r.employer || 0, r.t), m(r.saverMatch || 0, r.t), m(r.ss || 0, r.t), m(r.pension || 0, r.t),
    m(r.wP || 0, r.t), m(r.wR || 0, r.t), m(r.wX || 0, r.t), m(r.rmd || 0, r.t), m(r.fedTax || 0, r.t), m(r.stateTax || 0, r.t), m(r.penalty || 0, r.t), m(r.tax || 0, r.t),
    m(r.spendOnly || 0, r.t), m(Math.max(0, (r.health || 0) - (r.irmaa || 0)), r.t), m(r.irmaa || 0, r.t), m(r.shortfall || 0, r.t)]);
  const csv = "\uFEFF" + [...meta, ...who, "", header.join(","), ...body.map((r) => r.map(cell).join(","))].join("\r\n") + "\r\n";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = `fundly-retirement-${real ? "todays-dollars" : "future-dollars"}-${today}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL?.(url), 1000);
}
