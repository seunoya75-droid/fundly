import { C, F, arrowNav, fmt, fmtK } from "../../ui.jsx";
import React from "react";

export function StrategyPanelBody({ dfl, eff, lifeTax, orders, real, res, rmdAge, setPl }) {
  return (
    <>
              <div className="u-retirement-panels-StrategyPanelBody-1">
                Which account you draw from first changes the tax you pay. All three cover the same spending, and whichever you pick applies across the whole plan.
              </div>
              <div role="radiogroup" aria-label="Withdrawal order" onKeyDown={arrowNav} className="u-retirement-panels-StrategyPanelBody-2">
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
                        <div className="u-retirement-panels-StrategyPanelBody-3">
                          <span className="u-retirement-panels-StrategyPanelBody-4">{o.name}</span>
                          <span aria-hidden="true" style={{
                            width: 16, height: 16, borderRadius: "50%", flexShrink: 0, marginTop: 2, boxSizing: "border-box",
                            border: `1.5px solid ${active ? C.gold : C.controlEdge}`,
                            background: active ? C.gold : "transparent",
                            display: "inline-flex", alignItems: "center", justifyContent: "center",
                          }}>
                            {active && <span className="u-retirement-panels-StrategyPanelBody-5" />}
                          </span>
                        </div>
                        {best && (
                          <div className="u-retirement-panels-StrategyPanelBody-6">
                            <span className="u-retirement-panels-StrategyPanelBody-7">
                              Lowest tax{taxSpread >= 1000 ? ` · saves ${fmtK(taxSpread)}` : ""}
                            </span>
                          </div>
                        )}
                        <div className="u-retirement-panels-StrategyPanelBody-8">
                          {o.steps ? o.steps.map(([lbl, key], si) => (
                            <React.Fragment key={lbl}>
                              {si > 0 && <span aria-hidden="true" className="u-retirement-panels-StrategyPanelBody-9">→</span>}
                              <span className="u-retirement-panels-StrategyPanelBody-10">
                                <span aria-hidden="true" className="u-retirement-panels-StrategyPanelBody-11" style={{ background: dotCol[key] }} />
                                {lbl}
                              </span>
                            </React.Fragment>
                          )) : (
                            <span className="u-retirement-panels-StrategyPanelBody-12">
                              <span aria-hidden="true" className="u-retirement-panels-StrategyPanelBody-13">
                                <span className="u-retirement-panels-StrategyPanelBody-14" style={{ background: dotCol.X }} />
                                <span className="u-retirement-panels-StrategyPanelBody-14" style={{ background: dotCol.P }} />
                                <span className="u-retirement-panels-StrategyPanelBody-14" style={{ background: dotCol.R }} />
                              </span>
                              All buckets proportionally
                            </span>
                          )}
                        </div>
                        <div className="u-retirement-panels-StrategyPanelBody-15">{o.desc}</div>
                        <div className="u-retirement-panels-StrategyPanelBody-16">
                          <div className="u-retirement-panels-StrategyPanelBody-17">
                            <span className="u-retirement-panels-StrategyPanelBody-18">Tax in retirement</span>
                            <span className="u-retirement-panels-StrategyPanelBody-19" style={{ color: best ? C.jadeInk : C.ink }}>{fmt(lifeTax(o.r))}</span>
                          </div>
                          <div className="u-retirement-panels-StrategyPanelBody-20">
                            <span className="u-retirement-panels-StrategyPanelBody-18">Left at {eff.planTo}</span>
                            <span className="u-retirement-panels-StrategyPanelBody-21">{fmt(o.r.endTotal * dfl(res.T))}</span>
                          </div>
                        </div>
                      </button>
                    );
                  });
                })()}
              </div>
              <div className="u-retirement-panels-StrategyPanelBody-22">Tax in retirement counts the years after the first person retires, in {real ? "today’s" : "future"} dollars. Required minimum distributions start at {rmdAge} and are always taken first.</div>
            </>
  );
}
