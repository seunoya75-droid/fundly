import { C, F, fmt } from "../../ui.jsx";

export function SsTimingPanelBody({ dfl, eff, lensSpend, n, nm, res, setPlan, ssCompare, youI }) {
  return (
    <>
              <div style={{ fontSize: 13, color: C.sub, fontFamily: F.sans, lineHeight: 1.55, marginBottom: 14 }}>
                Each year you wait past 62 raises your check for life (about 8% a year from 67 to 70), though you collect fewer checks. Compare below what claiming {n === 2 ? "both at once " : ""}at each age does to the spending your plan can sustain.{ssCompare?.delayed != null && <> This model starts benefits no earlier than {n === 2 ? (youI(ssCompare[0].who) ? "you stop" : `${nm(ssCompare[0].who)} stops`) : "you stop"} working (or age 67, when the earnings test ends), so claiming before 67 starts benefits at <strong style={{ color: C.ink }}>{ssCompare.delayed}</strong>.</>}
              </div>
              {ssCompare && ssCompare.length === 0 && <div style={{ fontSize: 13, color: C.ink, fontFamily: F.sans }}>{n === 2 ? "Both of you are" : "You’re"} already collecting Social Security, so there’s no claim age left to compare.</div>}
              {ssCompare && ssCompare.length > 0 && (
                <div tabIndex={0} role="region" aria-label="Social Security claim age comparison" style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: F.sans, fontSize: 13 }}>
                    <thead><tr>{["Claim at", (n === 2 ? `${youI(ssCompare?.[0]?.who ?? 0) ? "You get" : `${nm(ssCompare?.[0]?.who ?? 0)} gets`} / month` : "Monthly benefit"), "Spending you can sustain", `Left at ${eff.planTo}`, "Your plan"].map((h, k) => (
                      <th key={h} style={{ textAlign: k ? "right" : "left", fontWeight: 600, fontSize: 12, color: C.sub, padding: "6px 8px", borderBottom: `1px solid ${C.panelEdge}`, whiteSpace: "nowrap" }}>{h}</th>))}</tr></thead>
                    <tbody>{ssCompare.map((r) => {
                      // A row models every still-deciding person claiming at that age, so it is "current" only if all of them do.
                      // Current = this row's scenario gives everyone the same benefit start the plan does (works for merged rows and couples).
                      const inPlan = r.starts.every((st, k) => st === res.ssStart[k]);
                      return (
                      <tr key={r.age} style={{ background: inPlan ? C.goldTint : "transparent" }}>
                        <td style={{ padding: "9px 8px", borderBottom: `1px solid ${C.panelEdge}`, color: C.ink, fontWeight: 600 }}>{r.age}{r.start !== r.age ? <span style={{ color: C.sub, fontWeight: 400 }}> (starts {r.start})</span> : null}</td>
                        <td style={{ padding: "9px 8px", borderBottom: `1px solid ${C.panelEdge}`, textAlign: "right", fontFamily: F.mono }}>{fmt(r.monthly)}</td>
                        <td style={{ padding: "9px 8px", borderBottom: `1px solid ${C.panelEdge}`, textAlign: "right", fontFamily: F.mono, color: C.ink, fontWeight: 600 }}>{fmt(lensSpend(r.spend))}/yr</td>
                        <td style={{ padding: "9px 8px", borderBottom: `1px solid ${C.panelEdge}`, textAlign: "right", fontFamily: F.mono, color: r.ok ? C.ink : C.roseInk }}>{fmt(r.end * dfl(res.T))}</td>
                        <td style={{ padding: "6px 8px", borderBottom: `1px solid ${C.panelEdge}`, textAlign: "right", whiteSpace: "nowrap" }}>
                          {inPlan
                            ? <span style={{ fontSize: 12, color: C.goldInk, fontWeight: 600, fontFamily: F.sans }}>✓ current</span>
                            : <button className="tap" onClick={() => setPlan((pl) => ({ ...pl, people: pl.people.map((p, k) => (k < pl.hh && p.claimAge > p.age ? { ...p, claimAge: Math.max(r.age, Math.min(70, p.age + 1)) } : p)) }))}
                                aria-label={`Use: claim at ${r.age}${n === 2 ? " for both" : ""}`}
                                style={{ background: "transparent", border: `1px solid ${C.goldInk}`, color: C.goldInk, borderRadius: 8, padding: "3px 10px", cursor: "pointer", fontFamily: F.sans, fontSize: 12, fontWeight: 600 }}>Use</button>}
                        </td>
                      </tr>
                      );
                    })}</tbody>
                  </table>
                </div>
              )}
              <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 10, lineHeight: 1.5 }}>Benefits are in today’s dollars and rise with inflation. If you claim before 67 while still working, Social Security’s earnings test would withhold benefits, so this model starts them when you stop working (or at 67, when the earnings test ends). Spousal benefits are included for couples.</div>
            </>
  );
}
