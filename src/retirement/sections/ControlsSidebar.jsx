import { C, Chevron, CurrencyInput, F, Field, SectionLabel, fmt, fmtK } from "../../ui.jsx";
import { Seg } from "../parts.jsx";
import { SPEND_PRESETS } from "../constants.js";
import { RETIREMENT_STATES } from "../../stateTax.js";
import { stateSummaryNote } from "../stateNote.js";

export function ControlsSidebar({ applyRetState, hh, indivTaxOpen, n, personCard, plan, pn, resetAll, retStateInfo, setCount, setIndivTaxOpen, setP, setPl, showBar, totalIncome }) {
  return (
    <aside id="controls" className="no-print ret-aside" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: 26, position: "sticky", top: showBar ? 72 : 20, "--aside-top": showBar ? "72px" : "20px", transition: "top .28s cubic-bezier(.4,0,.2,1)", scrollMarginTop: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
              <SectionLabel color={C.goldInk}>Setup</SectionLabel>
              <button className="tap-inline" onClick={resetAll} style={{ background: "transparent", border: "none", color: C.sub, cursor: "pointer", fontFamily: F.sans, fontSize: 12, textDecoration: "underline", padding: 0, whiteSpace: "nowrap" }}>↺ Reset</button>
            </div>
            <div style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, marginBottom: 10 }}>Who’s retiring?</div>
            <Seg label="Who is retiring" value={hh} onChange={setCount} options={[{ v: 1, l: "Just me" }, { v: 2, l: "Me + partner" }]} />
            {hh === 2 && <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 8 }}>A couple plans as one household.</div>}

            {/* iterate the deferred count so cards never outrun the deferred results they read */}
            {plan.people.slice(0, n).map((p, i) => personCard(p, i))}

            {n === 2 && (() => {
              const ind0 = plan.people[0].taxable || 0, ind1 = plan.people[1].taxable || 0, indSum = ind0 + ind1;
              const jTax = plan.jointTaxable || 0, allTax = jTax + indSum;
              const indSummary = indSum > 0 ? `${fmtK(indSum)} total` : "none set";
              return (
                <div style={{ marginTop: 18, border: `1px solid ${C.panelEdge}`, borderTop: `3px solid ${C.steel}`, borderRadius: 14, padding: "15px 16px 17px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 14 }}>
                    <span style={{ width: 9, height: 9, borderRadius: "50%", background: C.steel, flexShrink: 0 }} />
                    <span style={{ fontFamily: F.serif, fontSize: 17, color: C.ink, fontWeight: 600 }}>Joint &amp; taxable savings</span>
                  </div>
                  <CurrencyInput label="Joint brokerage" hint="shared taxable" value={jTax} onChange={(v) => setPl({ jointTaxable: v })} base={500000} step={2500} accent={C.steel} noSlider />
                  <button type="button" onClick={() => setIndivTaxOpen((o) => !o)} aria-expanded={indivTaxOpen} className="tap"
                    style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "transparent", border: "none", cursor: "pointer", padding: "2px 0 6px", textAlign: "left", fontFamily: F.sans, fontSize: 13, color: C.goldInk, fontWeight: 600 }}>
                    <span>Separate individual brokerages</span>
                    <span style={{ display: "flex", alignItems: "center", gap: 6, color: C.sub, fontWeight: 400, fontSize: 12 }}>{!indivTaxOpen && indSummary}<Chevron open={indivTaxOpen} /></span>
                  </button>
                  {indivTaxOpen && (
                    <div style={{ marginTop: 10, paddingTop: 12, borderTop: `1px solid ${C.panelEdge}` }}>
                      <CurrencyInput who={pn(0)} label={`${pn(0) === "You" ? "Your" : `${pn(0)}’s`} individual`} hint="non-joint" value={ind0} onChange={(v) => setP(0, { taxable: v })} base={500000} step={2500} accent={C.steel} noSlider />
                      <CurrencyInput who={pn(1)} label={`${pn(1)}’s individual`} hint="non-joint" value={ind1} onChange={(v) => setP(1, { taxable: v })} base={500000} step={2500} accent={C.steel} noSlider />
                    </div>
                  )}
                  {jTax > 0 && indSum > 0 && (
                    <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 6, lineHeight: 1.45 }}>
                      Total taxable savings: <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(allTax)}</strong> combined.
                    </div>
                  )}
                </div>
              );
            })()}

            <div style={n === 2
              ? { marginTop: 18, border: `1px solid ${C.panelEdge}`, borderTop: `3px solid ${C.jade}`, borderRadius: 14, padding: "15px 16px 17px" }
              : { marginTop: 18, paddingTop: 18, borderTop: `1px solid ${C.panelEdge}` }}>
              <div style={{ fontFamily: F.serif, fontSize: 17, color: C.ink, fontWeight: 600, marginBottom: 14 }}>Life in retirement</div>
              <CurrencyInput label="Lifestyle spending per year" hint="after tax, today’s $, household" value={plan.spend} onChange={(v) => setPl({ spend: v })} base={200000} step={1000} accent={C.jade} />
              {totalIncome > 0 && (
                <div role="group" aria-label="Lifestyle spending presets" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, margin: "-10px 0 14px" }}>
                  {SPEND_PRESETS.map((pr) => {
                    const amt = Math.max(1000, Math.round((totalIncome * pr.pct / 100) / 1000) * 1000);
                    const active = Math.abs(plan.spend - amt) <= 500;
                    return (
                      <button key={pr.id} type="button" aria-pressed={active} onClick={() => setPl({ spend: amt })} className="tap-ctrl"
                        style={{
                          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1,
                          padding: "6px 4px", borderRadius: 8, cursor: "pointer",
                          border: `1px solid ${active ? C.jade : C.controlEdge}`,
                          background: active ? C.jadeTint : C.bg,
                          color: active ? C.jadeInk : C.ink,
                          fontFamily: F.sans, lineHeight: 1.25, transition: "background .15s, border-color .15s",
                        }}>
                        <span style={{ fontSize: 12, fontWeight: active ? 600 : 500 }}>{pr.label}</span>
                        <span style={{ fontSize: 11, fontFamily: F.mono, color: active ? C.jadeInk : C.sub, fontVariantNumeric: "tabular-nums" }}>{pr.pct}% · {fmtK(amt)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, margin: totalIncome > 0 ? "-4px 0 16px" : "-8px 0 16px", lineHeight: 1.5 }}>
                About <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(plan.spend / 12)}/mo</strong>{totalIncome > 0 ? <> ({Math.round((plan.spend / totalIncome) * 100)}% of today’s pay)</> : null}. Housing, food, and travel, <strong style={{ color: C.ink }}>not</strong> healthcare or taxes (the plan adds those on top).
              </div>
              <Field label="Plan to age" value={plan.planTo} onChange={(v) => setPl({ planTo: v })} min={80} max={105} step={1} suffix=" yrs" accent={C.jade} limits={[70, 110]}
                warn={(v) => (v < 85 ? "Many people live past 85, and a short horizon makes any plan look safer than it is." : null)} />
              <div style={{ marginTop: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
                  <label htmlFor="ret-state" style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>State in retirement</label>
                  <span style={{ fontSize: 12, color: C.ink, fontFamily: F.mono, fontVariantNumeric: "tabular-nums" }}>{plan.stateTax}% tax</span>
                </div>
                <select id="ret-state" value={plan.retState || ""} onChange={(e) => applyRetState(e.target.value)}
                  style={{ width: "100%", boxSizing: "border-box", background: C.bg, border: `1px solid ${C.controlEdge}`, borderRadius: 8, padding: "9px 12px", color: C.ink, fontFamily: F.sans, fontSize: 14, cursor: "pointer", outline: "none" }}>
                  <option value="">Not set (default 3% tax)</option>
                  {RETIREMENT_STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.noIncomeTax ? "0% · no income tax" : s.retExempt ? "0% qualifying retirement" : `${s.ratePct}%`})
                    </option>
                  ))}
                </select>
                {retStateInfo && (
                  <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 7, lineHeight: 1.5 }}>
                    {stateSummaryNote(retStateInfo, plan.hh === 2, plan.stateTax)}
                  </div>
                )}
              </div>
            </div>
          </aside>
  );
}
