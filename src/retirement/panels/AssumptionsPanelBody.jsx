import { useState, useEffect } from "react";
import { C, Chevron, F, Field, fmt } from "../../ui.jsx";
import { planDefaults } from "../../retireEngine.js";
import { RETIREMENT_STATES } from "../../stateTax.js";
import { stateSummaryNote } from "../stateNote.js";

export function AssumptionsPanelBody({ applyRetState, feeDrag, plan, retStateInfo, setPl }) {
  const fee = plan.fee || 0;
  // The less-used settings start closed; the count says when one of them isn't the default (e.g. from a shared link).
  const [advanced, setAdvanced] = useState(false);
  const defaults = planDefaults();
  const changed = ["fee", "vol", "gainPct", "rothBasisPct", "divYield", "intYield", "drift"].filter((k) => (plan[k] || 0) !== defaults[k]).length;
  // Legacy links can carry a spending drift. Keep its control on screen while it is being edited
  // (typing through 0 must not unmount it); only Reset hides it.
  const [showDrift, setShowDrift] = useState(plan.drift !== 0);
  useEffect(() => { if (plan.drift !== 0) setShowDrift(true); }, [plan.drift]);
  return (
    <>
              <div className="u-retirement-panels-AssumptionsPanelBody-1">
                <div>
                  <Field label="Return before retirement" value={plan.rAcc} onChange={(v) => setPl({ rAcc: v })} min={1} max={12} step={0.5} suffix="%" accent={C.gold} limits={[-5, 30]}
                    warn={(v) => (v > 10 ? "Above long-run market history. Treat this as a what-if." : v < 0 ? "Negative: the account loses value each year." : null)} />
                  <div className="u-retirement-panels-AssumptionsPanelBody-2">6% to 8% is a common planning range for a stock-heavy mix.</div>
                </div>
                <div>
                  <Field label="Return in retirement" value={plan.rRet} onChange={(v) => setPl({ rRet: v })} min={1} max={10} step={0.5} suffix="%" accent={C.jade} limits={[-5, 30]}
                    warn={(v) => (v > 8 ? "A retiree’s mix is usually more conservative. Treat this as a what-if." : null)} />

                </div>
                <div>
                  <Field label="Inflation" value={plan.infl} onChange={(v) => setPl({ infl: v })} min={0} max={6} step={0.5} suffix="%" accent={C.steel} limits={[0, 20]}
                    warn={(v) => (v > 6 ? "Well above recent history. Treat this as a what-if." : null)} />

                </div>
                <div>
                  <Field label="Pay raises" value={plan.wage} onChange={(v) => setPl({ wage: v })} min={0} max={8} step={0.5} suffix="% / yr" accent={C.steel} limits={[-5, 20]} />
                </div>
                <div>
                  <Field label={`State income tax${retStateInfo ? ` (${retStateInfo.name})` : ""}`} value={plan.stateTax} onChange={(v) => setPl({ stateTax: v })} min={0} max={10} step={0.5} suffix="%" accent={C.gold} limits={[0, 15]}
                    warn={(v) => (v > 10 ? "Higher than most households pay in any state. Treat this as a what-if." : null)} />
                  <div className="u-retirement-panels-AssumptionsPanelBody-3">
                    <select id="assume-state" aria-label="State in retirement (Assumptions)" value={plan.retState || ""} onChange={(e) => applyRetState(e.target.value)}
                      className="u-retirement-panels-AssumptionsPanelBody-4">
                      <option value="">Select state to use its 2026 rules…</option>
                      {RETIREMENT_STATES.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name} ({s.noIncomeTax ? "0% · no income tax" : s.retExempt ? "0% qualifying retirement" : "state brackets"})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="u-retirement-panels-AssumptionsPanelBody-5">
                    {retStateInfo
                      ? stateSummaryNote(retStateInfo, plan.hh === 2, plan.stateTax)
                      : "One flat rate applies to taxable wages, pensions, pre-tax withdrawals, and realized gains, with Social Security left out. Select a state above to use its 2026 brackets and main retirement rules."}
                  </div>
                  {retStateInfo && Math.abs(plan.stateTax - retStateInfo.ratePct) > 0.005 && (
                    <button type="button" className="tap u-retirement-sections-PersonCard-7" onClick={() => setPl({ stateTax: retStateInfo.ratePct })}>
                      Use {retStateInfo.name}’s rules again →
                    </button>
                  )}
                </div>
              </div>
              <button type="button" className="tap u-retirement-panels-AssumptionsPanelBody-6" aria-expanded={advanced} onClick={() => setAdvanced((v) => !v)}>
                <span>Advanced assumptions</span>
                <span className="u-retirement-panels-AssumptionsPanelBody-7">{changed ? `${changed} changed` : "using defaults"}<Chevron open={advanced} /></span>
              </button>
              {advanced && (
              <div className="u-retirement-panels-AssumptionsPanelBody-1 u-retirement-panels-AssumptionsPanelBody-8">
                <div>
                  <Field label="Investment fees (expense ratio)" value={fee} onChange={(v) => setPl({ fee: v })} min={0} max={2} step={0.05} suffix="% / yr" accent={C.rose} limits={[0, 5]} decimal
                    warn={(v) => (v >= 0.75 ? "High annual fees compound heavily against your savings over decades." : null)} />
                  <div className="u-retirement-panels-AssumptionsPanelBody-2">
                    {fee > 0
                      ? <>Subtracted from returns (net <strong style={{ color: C.ink, fontFamily: F.mono }}>{+(plan.rAcc - fee).toFixed(2)}% / {+(plan.rRet - fee).toFixed(2)}%</strong>).{feeDrag > 50 ? <> Reduces your balance at retirement by about <strong style={{ color: C.roseInk, fontFamily: F.mono }}>{fmt(feeDrag)}</strong>.</> : null}</>
                      : "Optional annual fund & plan fees subtracted from returns (0% = your expected returns are already net of fees)."}
                  </div>
                </div>
                <div>
                  <Field label="Market swings (volatility)" value={plan.vol} onChange={(v) => setPl({ vol: v })} min={0} max={25} step={1} suffix="%" accent={C.palette[3]} limits={[0, 40]} />
                  <div className="u-retirement-panels-AssumptionsPanelBody-2">How much markets swing year to year (about 10% to 12% for a balanced mix, or 16% to 18% for all stocks). Used only for the 500 simulated markets. Those treat your return as the typical (median) year, so if yours is a long-run average, enter about half a point less.</div>
                </div>
                <div>
                  <Field label="Gains in taxable accounts" value={plan.gainPct} onChange={(v) => setPl({ gainPct: v })} min={0} max={100} step={5} suffix="% of balance" accent={C.steel} limits={[0, 100]} />
                  <div className="u-retirement-panels-AssumptionsPanelBody-2">How much of today’s brokerage balance is profit (subject to capital-gains tax when sold). Leave at 25% if you’re unsure.</div>
                </div>
                <div>
                  <Field label="Roth money you put in" value={plan.rothBasisPct} onChange={(v) => setPl({ rothBasisPct: v })} min={0} max={100} step={5} suffix="% of balance" accent={C.jade} limits={[0, 100]} />
                  <div className="u-retirement-panels-AssumptionsPanelBody-2">Contributions can come out at any age. Growth taken before 59½ is taxed and penalized. Leave at 50% if you’re unsure.</div>
                </div>
                <div>
                  <Field label="Dividends" value={plan.divYield} onChange={(v) => setPl({ divYield: v })} min={0} max={5} step={0.25} suffix="% / yr" accent={C.steel} limits={[0, 10]} decimal />
                  <div className="u-retirement-panels-AssumptionsPanelBody-2">Qualified dividends from taxable accounts, taxed each year at capital-gains rates. Part of your return, not added to it.</div>
                </div>
                <div>
                  <Field label="Interest" value={plan.intYield} onChange={(v) => setPl({ intYield: v })} min={0} max={5} step={0.25} suffix="% / yr" accent={C.steel} limits={[0, 10]} decimal />
                  <div className="u-retirement-panels-AssumptionsPanelBody-2">From savings, CDs and bonds in taxable accounts, taxed each year as ordinary income. Also part of your return. 0.5% suits a mostly invested account with some cash.</div>
                </div>
                {showDrift && (
                  <div>
                    <Field label="Yearly spending change" value={plan.drift} onChange={(v) => setPl({ drift: v })} min={-3} max={3} step={0.5} suffix="%/yr" accent={C.steel} limits={[-5, 5]} />
                    <div className="u-retirement-panels-AssumptionsPanelBody-2">
                      Loaded from a saved link (adjusts real retirement spending each year).{" "}
                      <button type="button" className="tap-inline" onClick={() => { setPl({ drift: 0 }); setShowDrift(false); }} style={{ background: "transparent", border: "none", color: C.goldInk, cursor: "pointer", padding: 0, textDecoration: "underline", font: "inherit", fontWeight: 600 }}>Reset to 0%</button>
                    </div>
                  </div>
                )}
              </div>
              )}
            </>
  );
}
