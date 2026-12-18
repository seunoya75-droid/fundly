import { C, F, fmt } from "../../ui.jsx";

export function SsTimingPanelBody({ dfl, eff, lensSpend, n, nm, res, setPlan, ssCompare, youI }) {
  return (
    <>
              <div className="u-retirement-panels-SsTimingPanelBody-1">
                Each year you wait past 62 raises your check for life (about 8% a year from 67 to 70), though you collect fewer checks. Compare below what claiming {n === 2 ? "both at once " : ""}at each age does to the spending your plan can sustain.{ssCompare?.delayed != null && <> This model starts benefits no earlier than {n === 2 ? (youI(ssCompare[0].who) ? "you stop" : `${nm(ssCompare[0].who)} stops`) : "you stop"} working (or age 67, when the earnings test ends), so claiming before 67 starts benefits at <strong className="u-retirement-panels-SsTimingPanelBody-2">{ssCompare.delayed}</strong>.</>}
              </div>
              {ssCompare && ssCompare.length === 0 && <div className="u-retirement-panels-SsTimingPanelBody-3">{n === 2 ? "Both of you are" : "You’re"} already collecting Social Security, so there’s no claim age left to compare.</div>}
              {ssCompare && ssCompare.length > 0 && (
                <div tabIndex={0} role="region" aria-label="Social Security claim age comparison" className="u-retirement-panels-SsTimingPanelBody-4">
                  <table className="u-retirement-panels-SsTimingPanelBody-5">
                    <thead><tr>{["Claim at", (n === 2 ? `${youI(ssCompare?.[0]?.who ?? 0) ? "You get" : `${nm(ssCompare?.[0]?.who ?? 0)} gets`} / month` : "Monthly benefit"), "Spending you can sustain", `Left at ${eff.planTo}`, "Your plan"].map((h, k) => (
                      <th key={h} className="u-retirement-panels-SsTimingPanelBody-6" style={{ textAlign: k ? "right" : "left" }}>{h}</th>))}</tr></thead>
                    <tbody>{ssCompare.map((r) => {
                      // A row models every still-deciding person claiming at that age, so it is "current" only if all of them do.
                      // Current = this row's scenario gives everyone the same benefit start the plan does (works for merged rows and couples).
                      const inPlan = r.starts.every((st, k) => st === res.ssStart[k]);
                      return (
                      <tr key={r.age} style={{ background: inPlan ? C.goldTint : "transparent" }}>
                        <td className="u-retirement-panels-SsTimingPanelBody-7">{r.age}{r.start !== r.age ? <span className="u-retirement-panels-SsTimingPanelBody-8"> (starts {r.start})</span> : null}</td>
                        <td className="u-retirement-panels-SsTimingPanelBody-9">{fmt(r.monthly)}</td>
                        <td className="u-retirement-panels-SsTimingPanelBody-10">{fmt(lensSpend(r.spend))}/yr</td>
                        <td className="u-retirement-panels-SsTimingPanelBody-9" style={{ color: r.ok ? C.ink : C.roseInk }}>{fmt(r.end * dfl(res.T))}</td>
                        <td className="u-retirement-panels-SsTimingPanelBody-11">
                          {inPlan
                            ? <span className="u-retirement-panels-SsTimingPanelBody-12">✓ current</span>
                            : <button className="tap u-retirement-panels-SsTimingPanelBody-13" onClick={() => setPlan((pl) => ({ ...pl, people: pl.people.map((p, k) => (k < pl.hh && p.claimAge > p.age ? { ...p, claimAge: Math.max(r.age, Math.min(70, p.age + 1)) } : p)) }))}
                                aria-label={`Use: claim at ${r.age}${n === 2 ? " for both" : ""}`}
                                >Use</button>}
                        </td>
                      </tr>
                      );
                    })}</tbody>
                  </table>
                </div>
              )}
              <div className="u-retirement-panels-SsTimingPanelBody-14">Benefits are in today’s dollars and rise with inflation. If you claim before 67 while still working, Social Security’s earnings test would withhold benefits, so this model starts them when you stop working (or at 67, when the earnings test ends). Spousal benefits are included for couples.</div>
            </>
  );
}
