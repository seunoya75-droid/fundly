import { C, Chevron, F, Field, fmt } from "../../ui.jsx";
import { BIG, STATE_TAX } from "../../stateTax.js";
import { TAX_RATE_MAX, clampTaxRate } from "../../collegeMath.js";
import { sentence } from "../text.js";

export function AssumptionsCard({ inflation, rate, rr, setInflation, setRate, setShowAdvanced, setTaxDraft, setTaxJoint, setTaxOpen, setTaxRate, setTaxState, showAdvanced, taxContribTotal, taxDraft, taxInfo, taxJoint, taxOpen, taxRate, taxSavingLife, taxSavingYr, taxState }) {
  return (
    <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, overflow: "hidden" }}>
              <div style={{ padding: showAdvanced ? "17px 22px 20px" : "15px 22px" }}>
                <button id="assumptions" onClick={() => setShowAdvanced((v) => !v)} aria-expanded={showAdvanced} className="panel-head" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "transparent", border: "none", cursor: "pointer", padding: 0, scrollMarginTop: 16 }}>
                  <span style={{ fontFamily: F.serif, fontSize: 16, color: C.ink }}>Assumptions</span>
                  <span className="panel-sum" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {!showAdvanced && <span style={{ fontFamily: F.sans, fontSize: 12.5, color: C.sub }}>{rate}% return · {inflation}% inflation</span>}
                    <Chevron open={showAdvanced} />
                  </span>
                </button>
                {showAdvanced && (
                  <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0 32px" }}>
                    <div>
                      <Field label="Expected annual return" value={rate} onChange={setRate} min={1} max={15} step={0.5} suffix="%" accent={C.gold} limits={[-5, 30]}
                        warn={(v) => v > 12 ? "Above long-run market history. Treat this as a what-if." : v < 0 ? "Negative: the account loses value each year." : null} />
                      <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: -10, lineHeight: 1.5 }}>
                        Around 6% to 7% is a common long-run assumption for a stock/bond blend, and 8% to 10% is more aggressive (all stocks). Markets vary year to year.
                      </div>
                    </div>
                    <div>
                      <Field label="Inflation rate" value={inflation} onChange={setInflation} min={0} max={8} step={0.5} suffix="%" accent={C.steel} limits={[0, 20]}
                        warn={(v) => v > 8 ? "Well above recent history. Treat this as a what-if." : null} />
                      <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: -10, lineHeight: 1.5 }}>
                        Used only to translate future amounts into “Today’s $” ({rr.toFixed(2)}% return after inflation).
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div id="tax" style={{ scrollMarginTop: 80, borderTop: `1px solid ${C.panelEdge}`, padding: taxOpen ? "17px 22px 20px" : "15px 22px" }}>
                <button onClick={() => setTaxOpen((v) => !v)} aria-expanded={taxOpen} className="panel-head" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "transparent", border: "none", cursor: "pointer", padding: 0 }}>
                  <span style={{ fontFamily: F.serif, fontSize: 16, color: C.ink, textAlign: "left" }}>State tax benefit</span>
                  <span className="panel-sum" style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "right", minWidth: 0 }}>
                    {!taxOpen && <span style={{ fontFamily: F.sans, fontSize: 12.5, color: taxState && taxSavingYr > 0 ? C.jadeInk : C.sub, fontWeight: taxState && taxSavingYr > 0 ? 600 : 400 }}>
                      {taxState && taxSavingYr > 0 ? `≈ ${fmt(taxSavingYr)}/yr` : "estimate your state tax break"}
                    </span>}
                    <Chevron open={taxOpen} />
                  </span>
                </button>
              {taxOpen && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-end" }}>
                    <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>
                      Your state
                      <select value={taxState} onChange={(e) => { setTaxState(e.target.value); setTaxRate(null); }}
                        style={{ fontFamily: F.sans, fontSize: 14, color: C.ink, background: C.bg, border: `1px solid ${C.controlEdge}`, borderRadius: 8, padding: "9px 11px", minWidth: 180, cursor: "pointer" }}>
                        <option value="">Select your state…</option>
                        {Object.entries(STATE_TAX).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([code, info]) => (
                          <option key={code} value={code}>{info.name}</option>
                        ))}
                      </select>
                    </label>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>
                      Filing
                      <div role="group" aria-label="Filing status" style={{ display: "inline-flex", gap: 3, background: C.bg, border: `1px solid ${C.controlEdge}`, borderRadius: 8, padding: 3 }}>
                        {[{ j: false, l: "Single" }, { j: true, l: "Married" }].map((o) => (
                          <button key={o.l} className="tap-ctrl" onClick={() => setTaxJoint(o.j)} aria-pressed={taxJoint === o.j}
                            style={{ fontFamily: F.sans, fontSize: 13, fontWeight: taxJoint === o.j ? 600 : 500, color: taxJoint === o.j ? C.ink : C.sub,
                              background: taxJoint === o.j ? C.panel : "transparent", border: `1px solid ${taxJoint === o.j ? C.controlEdge : "transparent"}`,
                              borderRadius: 8, padding: "7px 13px", cursor: "pointer" }}>{o.l}</button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {taxInfo && (
                    taxInfo.type === "none" ? (
                      <div style={{ marginTop: 16, fontSize: 13.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.5 }}>
                        {taxInfo.name} offers <strong style={{ color: C.ink }}>no state income-tax benefit</strong> for 529 contributions{taxInfo.note ? ` (${taxInfo.note})` : ""}. Your earnings still grow federal-tax-free.
                      </div>
                    ) : (
                      <div style={{ marginTop: 16 }}>
                        <div style={{ fontSize: 14.5, color: C.ink, fontFamily: F.sans, lineHeight: 1.55 }}>
                          In {taxInfo.name}, contributing <strong style={{ fontFamily: F.mono }}>{fmt(taxContribTotal)}/yr</strong> could save about{" "}
                          <strong style={{ color: C.jadeInk, fontFamily: F.mono }}>{fmt(taxSavingYr)}/yr</strong> in state income tax
                          {taxSavingLife > taxSavingYr ? <>, or roughly <strong style={{ color: C.jadeInk, fontFamily: F.mono }}>{fmt(taxSavingLife)}</strong> over the life of your contributions</> : null}.
                        </div>
                        {taxInfo.type === "deduction" && (
                          <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: C.sub, fontFamily: F.sans, flexWrap: "wrap" }}>
                            <span>Assuming a</span>
                            <input type="number" min={0} max={TAX_RATE_MAX} step={0.1} aria-label="State marginal tax rate (percent)"
                              value={taxDraft != null ? taxDraft : taxRate != null ? taxRate : +(taxInfo.rate * 100).toFixed(2)}
                              onChange={(e) => { setTaxDraft(e.target.value); if (e.target.value !== "") setTaxRate(clampTaxRate(e.target.value)); }}
                              onBlur={() => { if (taxDraft === "") setTaxRate(null); setTaxDraft(null); }}
                              style={{ width: 62, fontFamily: F.mono, fontSize: 13, color: C.ink, background: C.bg, border: `1px solid ${C.controlEdge}`, borderRadius: 8, padding: "5px 8px", textAlign: "right" }} />
                            <span>% state tax rate (edit to match your bracket).</span>
                          </div>
                        )}
                        <div style={{ marginTop: 10, fontSize: 12, color: C.sub, fontFamily: F.sans, lineHeight: 1.45 }}>
                          {taxInfo.type === "credit"
                            ? <>{taxInfo.name} gives a credit of {+(taxInfo.pct * 100).toFixed(2)}% of contributions, up to {fmt(taxJoint ? taxInfo.maxJ : taxInfo.maxS)}/yr{taxInfo.perReturn === false ? " per child" : " per return"}.{taxInfo.parity ? " Any state’s plan qualifies." : " Requires the in-state plan."}{sentence(taxInfo.note)}</>
                            : <>Deduction cap: {taxInfo.capS >= BIG ? "no cap" : `${fmt(taxJoint ? taxInfo.capJ : taxInfo.capS)}/yr${taxInfo.perReturn ? " per return" : " per child"}`}.{taxInfo.parity ? " Any state’s plan qualifies." : " Requires the in-state plan."}{sentence(taxInfo.note)}</>}
                          {" "}Estimate only. Verify current rules for your situation.
                        </div>
                      </div>
                    )
                  )}
                  <div style={{ marginTop: 12, fontSize: 12, fontFamily: F.sans }}>
                    <a href="/529-tax-deduction/" style={{ color: C.goldInk, textDecoration: "none", fontWeight: 500 }}>Browse all 50 states’ 529 tax rules →</a>
                  </div>
                </div>
              )}
              </div>
            </div>
  );
}
