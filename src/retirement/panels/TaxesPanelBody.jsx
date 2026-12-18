import { C, F, fmt } from "../../ui.jsx";

export function TaxesPanelBody({ dfl, eff, effStateInfo, ft, fyRow, lifeTax, n, people, rawFt, res, retired, rmdAge, setOpen }) {
  return (
    <>
              {retired && fyRow ? (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0 28px" }}>
                    {[
                      [n === 2 && rawFt < res.T && !(eff.stress && eff.stress.age < people[eff.stress.who].retAge) ? "Federal tax, both retired" : "Federal tax, first year", fmt(fyRow.fedTax * dfl(ft))], [n === 2 && rawFt < res.T && !(eff.stress && eff.stress.age < people[eff.stress.who].retAge) ? "State tax, both retired" : "State tax, first year", fmt(fyRow.stateTax * dfl(ft))],
                      ["Top bracket reached", `${Math.round(fyRow.marginal * 100)}%`], ["Social Security that’s taxable", fyRow.ss > 0 ? `${Math.round((fyRow.taxableSS / fyRow.ss) * 100)}%` : "none yet"],
                      ["Required withdrawals (RMDs) begin", `age ${rmdAge}`], ["Tax over all retirement years", fmt(lifeTax(res))],
                    ].map(([k, v]) => (
                      <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 0", borderBottom: `1px solid ${C.panelEdge}`, fontSize: 13.5, fontFamily: F.sans }}>
                        <span style={{ color: C.sub }}>{k}</span><span style={{ fontFamily: F.mono, color: C.ink, fontWeight: 600 }}>{v}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 12, fontSize: 12, color: C.sub, fontFamily: F.sans, lineHeight: 1.5 }}>
                    State tax: {eff.stateTax}% flat{effStateInfo ? ` (${effStateInfo.name})` : ""} on taxable wages, pensions, pre-tax withdrawals, and realized gains (Social Security is left out).{" "}
                    <button className="tap-inline" onClick={() => { setOpen((o) => ({ ...o, assume: true })); requestAnimationFrame(() => document.getElementById("assumptions")?.scrollIntoView({ behavior: "smooth", block: "center" })); }}
                      style={{ background: "transparent", border: "none", color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12, textDecoration: "underline", padding: 0 }}>Change in Assumptions</button>
                  </div>
                  {retired && people[0].retAge < rmdAge && (
                    <div style={{ marginTop: 14, fontSize: 12.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.55 }}>
                      Between retiring and age {rmdAge}, your taxable income may be unusually low, which is a common time to convert pre-tax money to Roth. Conversions aren’t modeled directly, though drawing pre-tax first captures part of the idea.
                    </div>
                  )}
                </>
              ) : <div style={{ fontSize: 13.5, color: C.sub, fontFamily: F.sans }}>Everyone keeps working through the plan, so there are no retirement taxes to show yet.</div>}
            </>
  );
}
