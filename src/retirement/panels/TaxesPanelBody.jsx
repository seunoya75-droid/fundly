import { fmt, scrollBehavior } from "../../ui.jsx";
import { stateSummaryNote } from "../stateNote.js";

export function TaxesPanelBody({ dfl, eff, effStateInfo, ft, fyRow, lifeTax, n, people, rawFt, res, retired, rmdAge, setOpen, topBracket }) {
  return (
    <>
              {retired && fyRow ? (
                <>
                  <div className="u-retirement-panels-TaxesPanelBody-1">
                    {[
                      [n === 2 && rawFt < res.T && !(eff.stress && eff.stress.age < people[eff.stress.who].retAge) ? "Federal tax, both retired" : "Federal tax, first year", fmt(fyRow.fedTax * dfl(ft))], [n === 2 && rawFt < res.T && !(eff.stress && eff.stress.age < people[eff.stress.who].retAge) ? "State tax, both retired" : "State tax, first year", fmt(fyRow.stateTax * dfl(ft))],
                      ["Highest federal bracket", `${topBracket}%`], ["Social Security that’s taxable", fyRow.ss > 0 ? `${Math.round((fyRow.taxableSS / fyRow.ss) * 100)}%` : "none yet"],
                      ["Required withdrawals (RMDs) begin", `age ${rmdAge}`], ["Tax over all retirement years", fmt(lifeTax(res))],
                    ].map(([k, v]) => (
                      <div key={k} className="u-retirement-panels-TaxesPanelBody-2">
                        <span className="u-retirement-panels-TaxesPanelBody-3">{k}</span><span className="u-retirement-panels-TaxesPanelBody-4">{v}</span>
                      </div>
                    ))}
                  </div>
                  <div className="u-retirement-panels-TaxesPanelBody-5">
                    State tax: {effStateInfo ? stateSummaryNote(effStateInfo, eff.hh === 2, eff.stateTax) : `${eff.stateTax}% flat on taxable wages, pensions, pre-tax withdrawals, and realized gains (Social Security is left out).`}{" "}
                    <button className="tap-inline u-retirement-panels-TaxesPanelBody-6" onClick={() => { setOpen((o) => ({ ...o, assume: true })); requestAnimationFrame(() => document.getElementById("assumptions")?.scrollIntoView({ behavior: scrollBehavior(), block: "center" })); }}
                      >Change in Assumptions</button>
                  </div>
                  {retired && people[0].retAge < rmdAge && (
                    <div className="u-retirement-panels-TaxesPanelBody-7">
                      Between retiring and age {rmdAge}, your taxable income may be unusually low, which is a common time to convert pre-tax money to Roth. Conversions aren’t modeled directly, though drawing pre-tax first captures part of the idea.
                    </div>
                  )}
                </>
              ) : <div className="u-retirement-panels-TaxesPanelBody-8">Everyone keeps working through the plan, so there are no retirement taxes to show yet.</div>}
            </>
  );
}
