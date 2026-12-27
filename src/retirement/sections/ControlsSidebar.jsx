import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { C, CurrencyInput, F, Field, SectionLabel, fmt, fmtK } from "../../ui.jsx";
import { Collapse, Seg, SetupGroup, SetupToggle } from "../parts.jsx";
import { SPEND_PRESETS } from "../constants.js";
import { RETIREMENT_STATES } from "../../stateTax.js";
import { stateSummaryNote } from "../stateNote.js";

export function ControlsSidebar({ applyRetState, isExample, ssOpen, setSsOpen, hh, indivTaxOpen, n, personCard, plan, pn, resetAll, retStateInfo, setCount, setIndivTaxOpen, setP, setPl, showBar, totalIncome }) {
  // Switching to a couple un-pins Setup (it flows with the page), so keep its top in view instead of letting it jump away.
  const asideRef = useRef(null), prevN = useRef(n);
  useLayoutEffect(() => {
    const was = prevN.current; prevN.current = n;
    const el = asideRef.current;
    if (was === n || !el || window.innerWidth < 881) return;
    const top = el.getBoundingClientRect().top, bar = showBar ? 72 : 20;
    if (top < bar - 1) window.scrollBy({ top: top - bar, behavior: "instant" });
  }, [n, showBar]);
  const lifeOpen = ssOpen.life ?? false;
  const jointOpen = ssOpen.joint ?? indivTaxOpen;
  // The first edit folds the open balances into their summary row; say so for screen readers.
  const [foldNote, setFoldNote] = useState("");
  const wasExample = useRef(!!isExample), balancesWereAuto = useRef(ssOpen.ss0bal === undefined);
  useEffect(() => {
    if (wasExample.current && !isExample && balancesWereAuto.current && ssOpen.ss0bal === undefined) setFoldNote("Saved balances folded into a summary row. Press the row to reopen it.");
    if (isExample) setFoldNote("");
    wasExample.current = !!isExample;
    if (isExample) balancesWereAuto.current = ssOpen.ss0bal === undefined;
  }, [isExample, ssOpen.ss0bal]);
  return (
    <aside id="controls" ref={asideRef} className={`no-print ret-aside${n === 2 ? " ret-flow" : ""}`} style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: 22, position: "sticky", top: showBar ? 72 : 20, "--aside-top": showBar ? "72px" : "20px", transition: "top .28s cubic-bezier(.4,0,.2,1)", scrollMarginTop: 16 }}>
            <div role="status" aria-live="polite" className="sr-only">{foldNote}</div>
            <div className="u-retirement-sections-ControlsSidebar-1">
              <SectionLabel color={C.goldInk}>Setup</SectionLabel>
              <button className="tap-inline u-retirement-sections-ControlsSidebar-2" onClick={resetAll} >↺ Reset</button>
            </div>
            <div className="u-retirement-sections-ControlsSidebar-3">Who’s retiring?</div>
            <Seg label="Who is retiring" value={hh} onChange={setCount} options={[{ v: 1, l: "Just me" }, { v: 2, l: "Me + partner" }]} />
            {hh === 2 && <div className="u-retirement-sections-ControlsSidebar-4">A couple plans as one household.</div>}

            {/* iterate the deferred count so cards never outrun the deferred results they read */}
            {plan.people.slice(0, n).map((p, i) => personCard(p, i))}

            {n === 2 && (() => {
              const ind0 = plan.people[0].taxable || 0, ind1 = plan.people[1].taxable || 0, indSum = ind0 + ind1;
              const jTax = plan.jointTaxable || 0, allTax = jTax + indSum;
              const indSummary = indSum > 0 ? `${fmtK(indSum)} total` : "none set";
              return (
                <div className="u-retirement-sections-ControlsSidebar-5">
                  <SetupGroup id="joint-taxable" label="Joint & taxable" summary={allTax > 0 ? fmtK(allTax) : "none set"} dot={C.steel} open={jointOpen}
                    onToggle={() => setSsOpen((o) => ({ ...o, joint: !jointOpen }))} onTouch={() => setSsOpen((o) => (o.joint === undefined ? { ...o, joint: true } : o))}>
                  <CurrencyInput label="Joint brokerage" hint="shared taxable" value={jTax} onChange={(v) => setPl({ jointTaxable: v })} base={500000} step={2500} accent={C.steel} noSlider />
                  <SetupToggle nested id="individual-brokerages" label="Separate individual brokerages" summary={indSummary} open={indivTaxOpen} onToggle={() => setIndivTaxOpen((o) => !o)} />
                  <Collapse open={indivTaxOpen} id="individual-brokerages" className="u-retirement-sections-ControlsSidebar-11">
                      <CurrencyInput who={pn(0)} label={`${pn(0) === "You" ? "Your" : `${pn(0)}’s`} individual`} hint="non-joint" value={ind0} onChange={(v) => setP(0, { taxable: v })} base={500000} step={2500} accent={C.steel} noSlider />
                      <CurrencyInput who={pn(1)} label={`${pn(1)}’s individual`} hint="non-joint" value={ind1} onChange={(v) => setP(1, { taxable: v })} base={500000} step={2500} accent={C.steel} noSlider />
                  </Collapse>
                  {jTax > 0 && indSum > 0 && (
                    <div className="u-retirement-sections-ControlsSidebar-12">
                      Total taxable savings: <strong className="u-retirement-sections-ControlsSidebar-13">{fmt(allTax)}</strong> combined.
                    </div>
                  )}
                  </SetupGroup>
                </div>
              );
            })()}

            <div style={n === 2
              ? { marginTop: 18, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "15px 16px 17px" }
              : { marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.panelEdge}` }}>
              {n === 2 && <div className="setup-toggle static"><span className="setup-label"><span className="setup-dot" style={{ background: C.jade }} />Life in retirement</span> <span className="setup-sum"><small>whole household</small></span></div>}
              <CurrencyInput label="Lifestyle spending per year" hint="after tax, today’s $" value={plan.spend} onChange={(v) => setPl({ spend: v })} base={200000} step={1000} accent={C.jade} max={50000000} />
              <div className="u-retirement-sections-ControlsSidebar-18" style={{ margin: "-8px 0 12px" }}>
                About <strong className="u-retirement-sections-ControlsSidebar-13">{fmt(plan.spend / 12)}/mo</strong>{totalIncome > 0 ? <> ({Math.round((plan.spend / totalIncome) * 100)}% of today’s pay)</> : null}
              </div>
              <SetupGroup id="plan-details" label="Plan age & state" summary={`to ${plan.planTo}${plan.retState ? ` · ${plan.retState}` : ""}`} open={lifeOpen}
                onToggle={() => setSsOpen((o) => ({ ...o, life: !lifeOpen }))} onTouch={() => setSsOpen((o) => (o.life === undefined ? { ...o, life: true } : o))}>
              {totalIncome > 0 && (
                <div role="group" aria-label="Lifestyle spending presets" className="u-retirement-sections-ControlsSidebar-15">
                  {SPEND_PRESETS.map((pr) => {
                    const amt = Math.max(1000, Math.round((totalIncome * pr.pct / 100) / 1000) * 1000);
                    const active = Math.abs(plan.spend - amt) <= 500;
                    return (
                      <button key={pr.id} type="button" aria-pressed={active} onClick={() => setPl({ spend: amt })} className="tap-ctrl"
                        style={{
                          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, flex: "1 1 80px",
                          padding: "6px 2px", borderRadius: 8, cursor: "pointer",
                          border: `1px solid ${active ? C.jade : C.controlEdge}`,
                          background: active ? C.jadeTint : C.bg,
                          color: active ? C.jadeInk : C.ink,
                          fontFamily: F.sans, lineHeight: 1.25, transition: "background .15s, border-color .15s",
                        }}>
                        <span className="u-retirement-sections-ControlsSidebar-16" style={{ fontWeight: active ? 600 : 500, whiteSpace: "nowrap" }}>{pr.label}</span>{" "}
                        <span className="u-retirement-sections-ControlsSidebar-17" style={{ color: active ? C.jadeInk : C.sub, whiteSpace: "nowrap" }}>{fmtK(amt)}</span>{" "}
                        <span className="u-retirement-sections-ControlsSidebar-17" style={{ color: active ? C.jadeInk : C.sub, whiteSpace: "nowrap" }}>{pr.pct}% of pay</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="u-retirement-sections-ControlsSidebar-18" style={{ margin: "-4px 0 16px" }}>
                Spending covers housing, food, and travel, <strong className="u-retirement-sections-ControlsSidebar-19">not</strong> healthcare or taxes (the plan adds those on top).
              </div>
              <Field label="Plan to age" value={plan.planTo} onChange={(v) => setPl({ planTo: v })} min={80} max={105} step={1} suffix=" yrs" accent={C.jade} limits={[70, 110]}
                warn={(v) => (v < 85 ? "Many people live past 85, and a short horizon makes any plan look safer than it is." : null)} />
              <div className="u-retirement-sections-ControlsSidebar-20">
                <div className="u-retirement-sections-ControlsSidebar-21">
                  <label htmlFor="ret-state" className="u-retirement-sections-ControlsSidebar-22">State in retirement</label>
                  <span className="u-retirement-sections-ControlsSidebar-23">{retStateInfo && !retStateInfo.noIncomeTax && !retStateInfo.retExempt && Math.abs(plan.stateTax - retStateInfo.ratePct) <= 0.005 ? "state brackets" : `${plan.stateTax}% tax`}</span>
                </div>
                <select id="ret-state" value={plan.retState || ""} onChange={(e) => applyRetState(e.target.value)}
                  className="u-retirement-sections-ControlsSidebar-24">
                  <option value="">Not set (default 3% tax)</option>
                  {RETIREMENT_STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.noIncomeTax ? "0% · no income tax" : s.retExempt ? "0% qualifying retirement" : "state brackets"})
                    </option>
                  ))}
                </select>
                {retStateInfo && (
                  <div className="u-retirement-sections-ControlsSidebar-25">
                    {stateSummaryNote(retStateInfo, plan.hh === 2, plan.stateTax)}
                  </div>
                )}
              </div>
              </SetupGroup>
            </div>
          </aside>
  );
}
