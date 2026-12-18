import { C, F, arrowNav, fmt, fmtK } from "../../ui.jsx";
import React from "react";

export function StrategyPanelBody({ dfl, eff, lifeTax, orders, real, res, rmdAge, setPl }) {
  return (
    <>
              <div style={{ fontSize: 13, color: C.sub, fontFamily: F.sans, lineHeight: 1.55, marginBottom: 14 }}>
                Which account you draw from first changes the tax you pay. All three cover the same spending, and whichever you pick applies across the whole plan.
              </div>
              <div role="radiogroup" aria-label="Withdrawal order" onKeyDown={arrowNav} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12, alignItems: "stretch" }}>
                {(() => {
                  const taxVals = orders.map((q) => Math.round(lifeTax(q.r)));
                  const minTax = Math.min(...taxVals), maxTax = Math.max(...taxVals), taxSpread = maxTax - minTax;
                  const dotCol = { X: C.steel, P: C.palette[3], R: C.palette[1] };
                  return orders.map((o, idx) => {
                    const active = eff.order === o.id;
                    const best = taxVals[idx] === minTax && maxTax > minTax;
                    return (
                      <button key={o.id} onClick={() => setPl({ order: o.id })} role="radio" aria-checked={active} tabIndex={active ? 0 : -1} className="goal-card"
                        style={{
                          display: "flex", flexDirection: "column", height: "100%", textAlign: "left", cursor: "pointer",
                          padding: "15px 16px", borderRadius: 14,
                          border: `1.5px solid ${active ? C.gold : C.controlEdge}`,
                          background: active ? C.goldTint : C.bg,
                          color: C.ink, fontFamily: F.sans,
                          transition: "border-color .15s, background .15s",
                        }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                          <span style={{ fontFamily: F.serif, fontSize: 16, fontWeight: 600, lineHeight: 1.2 }}>{o.name}</span>
                          <span aria-hidden="true" style={{
                            width: 16, height: 16, borderRadius: "50%", flexShrink: 0, marginTop: 2, boxSizing: "border-box",
                            border: `1.5px solid ${active ? C.gold : C.controlEdge}`,
                            background: active ? C.gold : "transparent",
                            display: "inline-flex", alignItems: "center", justifyContent: "center",
                          }}>
                            {active && <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.bg }} />}
                          </span>
                        </div>
                        {best && (
                          <div style={{ marginTop: 6 }}>
                            <span style={{
                              display: "inline-block", fontSize: 12, fontWeight: 600, color: C.jadeInk,
                              background: C.jadeTint, border: `1px solid ${C.jade}`, borderRadius: 999,
                              padding: "1px 8px", fontFamily: F.sans, lineHeight: 1.5,
                            }}>
                              Lowest tax{taxSpread >= 1000 ? ` · saves ${fmtK(taxSpread)}` : ""}
                            </span>
                          </div>
                        )}
                        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "4px 6px", marginTop: 10, fontSize: 12, color: C.sub, fontFamily: F.sans }}>
                          {o.steps ? o.steps.map(([lbl, key], si) => (
                            <React.Fragment key={lbl}>
                              {si > 0 && <span aria-hidden="true" style={{ opacity: 0.55 }}>→</span>}
                              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: C.ink, fontWeight: 500 }}>
                                <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 2, background: dotCol[key], flexShrink: 0 }} />
                                {lbl}
                              </span>
                            </React.Fragment>
                          )) : (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: C.ink, fontWeight: 500 }}>
                              <span aria-hidden="true" style={{ display: "inline-flex", gap: 2 }}>
                                <span style={{ width: 6, height: 6, borderRadius: 2, background: dotCol.X }} />
                                <span style={{ width: 6, height: 6, borderRadius: 2, background: dotCol.P }} />
                                <span style={{ width: 6, height: 6, borderRadius: 2, background: dotCol.R }} />
                              </span>
                              All buckets proportionally
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: C.sub, lineHeight: 1.5, margin: "8px 0 12px", flex: 1 }}>{o.desc}</div>
                        <div style={{ borderTop: `1px solid ${C.panelEdge}`, paddingTop: 10, marginTop: "auto" }}>
                          <div style={{ fontFamily: F.mono, fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                            <span style={{ color: C.sub, fontFamily: F.sans, fontSize: 12 }}>Tax in retirement</span>
                            <span style={{ fontWeight: 600, color: best ? C.jadeInk : C.ink, fontVariantNumeric: "tabular-nums" }}>{fmt(lifeTax(o.r))}</span>
                          </div>
                          <div style={{ fontFamily: F.mono, fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginTop: 4 }}>
                            <span style={{ color: C.sub, fontFamily: F.sans, fontSize: 12 }}>Left at {eff.planTo}</span>
                            <span style={{ fontWeight: 600, color: C.ink, fontVariantNumeric: "tabular-nums" }}>{fmt(o.r.endTotal * dfl(res.T))}</span>
                          </div>
                        </div>
                      </button>
                    );
                  });
                })()}
              </div>
              <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 12, lineHeight: 1.5 }}>Tax in retirement counts the years after the first person retires, in {real ? "today’s" : "future"} dollars. Required minimum distributions start at {rmdAge} and are always taken first.</div>
            </>
  );
}
