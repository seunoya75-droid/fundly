import { C, Chevron, CurrencyInput, F, Field, fmt } from "../../ui.jsx";
import { BIG, STATE_TAX } from "../../stateTax.js";
import { TAX_RATE_MAX, clampTaxRate } from "../../collegeMath.js";
import { sentence } from "../text.js";

export function AssumptionsCard({ fee = 0, feeDrag = 0, inflation, rate, rr, setFee, setInflation, setRate, setShowAdvanced, setTaxDraft, setTaxJoint, setTaxOpen, setTaxRate, setTaxState, showAdvanced, taxContribTotal, taxDraft, taxInfo, taxJoint, taxOpen, taxRate, taxSavingLife, taxSavingYr, taxState, taxIncome, setTaxIncome }) {
  return (
    <div className="panel-card u-college-sections-AssumptionsCard-1" >
              <div style={{ padding: showAdvanced ? "17px 22px 20px" : "15px 22px" }}>
                <button id="assumptions" onClick={() => setShowAdvanced((v) => !v)} aria-expanded={showAdvanced} className="panel-head u-college-sections-AssumptionsCard-2" >
                  <span className="u-college-sections-AssumptionsCard-3">Assumptions</span>
                  <span className="panel-sum u-college-sections-AssumptionsCard-4" >
                    {!showAdvanced && <span className="u-college-sections-AssumptionsCard-5">{rate}% return{fee > 0 ? ` · ${fee}% fees` : ""} · {inflation}% inflation</span>}
                    <Chevron open={showAdvanced} />
                  </span>
                </button>
                {showAdvanced && (
                  <div className="u-college-sections-AssumptionsCard-6">
                    <div>
                      <Field label="Expected annual return" value={rate} onChange={setRate} min={1} max={15} step={0.5} suffix="%" accent={C.gold} limits={[-5, 30]}
                        warn={(v) => v > 12 ? "Above long-run market history. Treat this as a what-if." : v < 0 ? "Negative: the account loses value each year." : null} />
                      <div className="u-college-sections-AssumptionsCard-7">
                        Around 6% to 7% is a common long-run assumption for a stock/bond blend, and 8% to 10% is more aggressive (all stocks). Markets vary year to year.
                      </div>
                    </div>
                    <div>
                      <Field label="Investment fees (expense ratio)" value={fee} onChange={setFee} min={0} max={2} step={0.05} suffix="% / yr" accent={C.rose} limits={[0, 5]} decimal
                        warn={(v) => v >= 0.75 ? "High 529 plan fees chip away at long-run compounding." : null} />
                      <div className="u-college-sections-AssumptionsCard-7">
                        {fee > 0
                          ? <>Subtracted from return (net <strong style={{ color: C.ink, fontFamily: F.mono }}>{+(rate - fee).toFixed(2)}%</strong>).{feeDrag > 50 ? <> Reduces your balance at 18 by about <strong style={{ color: C.roseInk, fontFamily: F.mono }}>{fmt(feeDrag)}</strong>.</> : null}</>
                          : "Optional annual 529 plan & fund fees subtracted from return (0% = your expected return is already net of fees)."}
                      </div>
                    </div>
                    <div>
                      <Field label="Inflation rate" value={inflation} onChange={setInflation} min={0} max={8} step={0.5} suffix="%" accent={C.steel} limits={[0, 20]}
                        warn={(v) => v > 8 ? "Well above recent history. Treat this as a what-if." : null} />
                      <div className="u-college-sections-AssumptionsCard-7">
                        Used only to translate future amounts into “Today’s $” ({rr.toFixed(2)}% return after inflation).
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div id="tax" className="u-college-sections-AssumptionsCard-8" style={{ padding: taxOpen ? "17px 22px 20px" : "15px 22px" }}>
                <button onClick={() => setTaxOpen((v) => !v)} aria-expanded={taxOpen} className="panel-head u-college-sections-AssumptionsCard-9" >
                  <span className="u-college-sections-AssumptionsCard-10">State tax benefit</span>
                  <span className="panel-sum u-college-sections-AssumptionsCard-11" >
                    {!taxOpen && <span className="u-college-sections-AssumptionsCard-12" style={{ color: taxState && taxSavingYr > 0 ? C.jadeInk : C.sub, fontWeight: taxState && taxSavingYr > 0 ? 600 : 400 }}>
                      {taxState && taxSavingYr > 0 ? `≈ ${fmt(taxSavingYr)}/yr` : "estimate your state tax break"}
                    </span>}
                    <Chevron open={taxOpen} />
                  </span>
                </button>
              {taxOpen && (
                <div className="u-college-sections-AssumptionsCard-13">
                  <div className="u-college-sections-AssumptionsCard-14">
                    <label className="u-college-sections-AssumptionsCard-15">
                      Your state
                      <select value={taxState} onChange={(e) => { setTaxState(e.target.value); setTaxRate(null); }}
                        className="u-college-sections-AssumptionsCard-16">
                        <option value="">Select your state…</option>
                        {Object.entries(STATE_TAX).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([code, info]) => (
                          <option key={code} value={code}>{info.name}</option>
                        ))}
                      </select>
                    </label>
                    <div className="u-college-sections-AssumptionsCard-15">
                      Filing
                      <div role="group" aria-label="Filing status" className="u-college-sections-AssumptionsCard-17">
                        {[{ j: false, l: "Single" }, { j: true, l: "Married" }].map((o) => (
                          <button key={o.l} className="tap-ctrl" onClick={() => setTaxJoint(o.j)} aria-pressed={taxJoint === o.j}
                            style={{ fontFamily: F.sans, fontSize: 13, fontWeight: taxJoint === o.j ? 600 : 500, color: taxJoint === o.j ? C.ink : C.sub,
                              background: taxJoint === o.j ? C.neutralTint : "transparent", border: `1px solid ${taxJoint === o.j ? C.controlEdge : "transparent"}`,
                              borderRadius: 6, padding: "7px 13px", cursor: "pointer", transition: "background .15s, color .15s, border-color .15s" }}>{o.l}</button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {taxInfo && (
                    taxInfo.type === "none" ? (
                      <div className="u-college-sections-AssumptionsCard-18">
                        {taxInfo.name} offers <strong className="u-college-sections-AssumptionsCard-19">no state income-tax benefit</strong> for 529 contributions{taxInfo.note ? ` (${taxInfo.note})` : ""}. Your earnings still grow federal-tax-free.
                      </div>
                    ) : (
                      <div className="u-college-sections-AssumptionsCard-13">
                        <div className="u-college-sections-AssumptionsCard-20">
                          In {taxInfo.name}, contributing <strong className="u-college-sections-AssumptionsCard-21">{fmt(taxContribTotal)}/yr</strong> could save about{" "}
                          <strong className="u-college-sections-AssumptionsCard-22">{fmt(taxSavingYr)}/yr</strong> in state income tax
                          {taxSavingLife > taxSavingYr ? <>, or roughly <strong className="u-college-sections-AssumptionsCard-22">{fmt(taxSavingLife)}</strong> over the life of your contributions</> : null}.
                        </div>
                        {(taxInfo.pctByIncome || taxInfo.altCredit) && (
                          <CurrencyInput label={taxJoint ? "Household salary (optional)" : "Your salary (optional)"} hint="per year, sets your credit"
                            value={taxIncome} onChange={setTaxIncome} base={250000} step={1000} noSlider />
                        )}
                        {taxInfo.type === "deduction" && (
                          <div className="u-college-sections-AssumptionsCard-23">
                            <span>Assuming a</span>
                            <input type="number" min={0} max={TAX_RATE_MAX} step={0.1} aria-label="State marginal tax rate (percent)"
                              value={taxDraft != null ? taxDraft : taxRate != null ? taxRate : +(taxInfo.rate * 100).toFixed(2)}
                              onChange={(e) => { setTaxDraft(e.target.value); if (e.target.value !== "") setTaxRate(clampTaxRate(e.target.value)); }}
                              onBlur={() => { if (taxDraft === "") setTaxRate(null); setTaxDraft(null); }}
                              className="u-college-sections-AssumptionsCard-24" />
                            <span>% state tax rate (edit to match your bracket).</span>
                          </div>
                        )}
                        <div className="u-college-sections-AssumptionsCard-25">
                          {taxInfo.type === "credit"
                            ? <>{taxInfo.name} gives a credit of {taxInfo.pctRange ? `${taxInfo.pctRange} (by income)` : `${+(taxInfo.pct * 100).toFixed(2)}%`} of contributions, up to {fmt(taxJoint ? taxInfo.maxJ : taxInfo.maxS)}/yr{taxInfo.perReturn === false ? " per child" : " per return"}.{taxInfo.parity ? " Any state’s plan qualifies." : " Requires the in-state plan."}{sentence(taxInfo.note)}</>
                            : <>Deduction cap: {taxInfo.capS >= BIG ? "no cap" : `${fmt(taxJoint ? taxInfo.capJ : taxInfo.capS)}/yr${taxInfo.perReturn ? " per return" : " per child"}`}.{taxInfo.parity ? " Any state’s plan qualifies." : " Requires the in-state plan."}{sentence(taxInfo.note)}</>}
                          {" "}Estimate only. Verify current rules for your situation.
                        </div>
                      </div>
                    )
                  )}
                  <div className="u-college-sections-AssumptionsCard-26">
                    <a href="/529-tax-deduction/" target="_blank" rel="noopener noreferrer" className="u-college-sections-AssumptionsCard-27">Browse all 50 states’ 529 tax rules →</a>
                  </div>
                </div>
              )}
              </div>
            </div>
  );
}
