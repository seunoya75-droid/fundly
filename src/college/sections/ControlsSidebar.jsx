import { C, Chevron, CurrencyInput, F, Field, LockRow, SectionLabel, fmt } from "../../ui.jsx";
import { COLLEGE, COLLEGE_INFL } from "../data.js";
import { NAME_MAX } from "../../collegeMath.js";

export function ControlsSidebar({ aidPct, annualToday, basisWord, kids, computed, editGoal, infl, kidOpen, realDollars, resetAll, schoolType, setAidPct, setCount, setEditGoal, setSchoolType, showBar, toggleKid, updateChild }) {
  return (
    <aside id="controls" className="no-print" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: 26, position: "sticky", top: showBar ? 72 : 20, "--aside-top": showBar ? "72px" : "20px", transition: "top .28s cubic-bezier(.4,0,.2,1)", scrollMarginTop: 16 }}>
            {/* Setup */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
              <SectionLabel color={C.goldInk}>Setup</SectionLabel>
              <button className="tap-inline" onClick={resetAll} style={{ background: "transparent", border: "none", color: C.sub, cursor: "pointer", fontFamily: F.sans, fontSize: 12, textDecoration: "underline", padding: 0, whiteSpace: "nowrap" }}>↺ Reset</button>
            </div>
            <div style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, marginBottom: 10 }}>How many children?</div>
            <div role="group" aria-label="How many children?" style={{ display: "flex", gap: 8, marginBottom: 6 }}>
              {[1, 2, 3, 4].map((n) => {
                const active = kids.length === n;
                return (
                  <button key={n} className="tap-ctrl" onClick={() => setCount(n)} aria-pressed={active} aria-label={`${n} ${n === 1 ? "child" : "children"}`} style={{
                    flex: 1, padding: "10px 0", borderRadius: 8,
                    border: `1px solid ${active ? C.gold : C.controlEdge}`,
                    background: active ? C.goldTint : "transparent",
                    color: active ? C.goldInk : C.sub, fontFamily: F.mono, fontSize: 14,
                    fontWeight: active ? 600 : 400, cursor: "pointer", transition: ".15s",
                  }}>{n}</button>
                );
              })}
            </div>

            {/* College plan — the single high-level choice that sets every child’s goal */}
            <div style={{ height: 1, background: C.panelEdge, margin: "22px 0" }} />
            <SectionLabel color={C.goldInk}>College plan</SectionLabel>
            <div style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, marginBottom: 10 }}>What are you planning for?</div>
            <div role="group" aria-label="College plan" style={{ display: "flex", gap: 6 }}>
              {Object.keys(COLLEGE).map((type) => {
                const active = schoolType === type;
                const short = type.replace(" public", "");
                return (
                  <button key={type} className="tap-ctrl" onClick={() => setSchoolType(type)} aria-pressed={active} aria-label={type} style={{
                    flex: 1, padding: "9px 4px", borderRadius: 8, cursor: "pointer", transition: ".15s",
                    border: `1px solid ${active ? C.gold : C.controlEdge}`,
                    background: active ? C.goldTint : "transparent",
                    color: active ? C.goldInk : C.sub, fontFamily: F.sans, fontSize: 12.5,
                    fontWeight: active ? 600 : 400, lineHeight: 1.25,
                  }}>{short}</button>
                );
              })}
            </div>
            <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 9, lineHeight: 1.45 }}>
              {fmt(annualToday)}/yr today (tuition, housing &amp; food), rising ~{Math.round(COLLEGE_INFL * 100)}%/yr{realDollars ? " (shown in today’s $)" : ""}. Target is the 4-year {aidPct > 0 ? <strong style={{ color: C.ink }}>cost after ~{aidPct}% aid</strong> : "sticker cost before aid"} (College Board 2026).
            </div>

            {/* Expected aid (optional) — nets grants/scholarships off the sticker goal. */}
            <div id="aid" style={{ marginTop: 16, scrollMarginTop: 80 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, marginBottom: 7 }}>
                <label htmlFor="expected-aid" style={{ fontSize: 13, color: C.ink, fontFamily: F.sans }}>Expected aid <span style={{ color: C.sub, fontSize: 12 }}>· optional</span></label>
                <span style={{ fontFamily: F.mono, fontSize: 13, color: aidPct > 0 ? C.jadeInk : C.sub, fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0 }}>{aidPct}%</span>
              </div>
              <input id="expected-aid" type="range" min={0} max={80} step={5} value={aidPct} onChange={(e) => setAidPct(Number(e.target.value))} aria-label="Expected aid as percent of cost" style={{ width: "100%" }} />
              <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 5, lineHeight: 1.45 }}>
                {aidPct > 0
                  ? <>Goals reflect <strong style={{ color: C.ink }}>~{aidPct}% off sticker price</strong> for grants &amp; scholarships (not loans). Aid varies widely by school and income, so treat this as a rough guide.</>
                  : "Slide to subtract expected grants & scholarships from the full sticker price."}
              </div>
            </div>

            {/* Per-child controls — each child grouped in its own color-accented card,
                mirroring the result cards so the panel reads as composed, not a long form */}
            {computed.map((c) => {
              const open = !!editGoal[c.i];
              const custom = c.goalOverride != null;
              const collapsible = kids.length > 2;
              const expanded = kidOpen(c.i);
              const monthlyShown = c.lock && c.need != null ? Math.round(c.effMonthly) : c.monthly;
              const HeaderTag = collapsible ? "button" : "div";
              return (
                <div key={c.i} style={{ marginTop: 18, border: `1px solid ${C.panelEdge}`, borderTop: `3px solid ${c.color}`, borderRadius: 14, padding: expanded ? "15px 16px 17px" : "12px 14px" }}>
                  <HeaderTag {...(collapsible ? { onClick: () => toggleKid(c.i), "aria-expanded": expanded } : {})}
                    style={{ width: "100%", display: "flex", alignItems: "center", gap: 9, marginBottom: expanded ? 15 : 0, background: "transparent", border: "none", cursor: collapsible ? "pointer" : "default", padding: 0, textAlign: "left" }}>
                    <span style={{ width: 9, height: 9, borderRadius: "50%", background: c.color, flexShrink: 0 }} />
                    <span style={{ fontFamily: F.serif, fontSize: 17, color: C.ink, fontWeight: 600 }}>{c.displayName}</span>
                    {collapsible && !expanded && <span className="kid-collapse-meta" style={{ marginLeft: "auto", fontFamily: F.sans, fontSize: 12, color: C.sub, whiteSpace: "nowrap" }}><span style={{ fontFamily: F.mono, color: C.ink }}>{fmt(monthlyShown)}</span>/mo · <span style={{ fontFamily: F.mono }}>{fmt(c.goal)}</span></span>}
                    {collapsible && <span className="kid-collapse-meta" style={{ display: "inline-flex", flexShrink: 0, marginLeft: expanded ? "auto" : 10 }}><Chevron open={expanded} /></span>}
                  </HeaderTag>
                  <div className="kid-body" style={{ display: expanded ? "block" : "none" }}>
                  <input type="text" value={c.name} maxLength={NAME_MAX} aria-label={`Child ${c.i + 1} name`} placeholder={`Child ${c.i + 1}’s name (optional)`}
                    onChange={(e) => updateChild(c.i, { name: e.target.value })}
                    style={{ width: "100%", boxSizing: "border-box", background: C.bg, border: `1px solid ${C.controlEdge}`, borderRadius: 8, padding: "10px 12px", color: C.ink, fontFamily: F.sans, fontSize: 14, marginBottom: 18, outline: "none" }} />
                  <Field who={c.displayName || `Child ${c.i + 1}`} label="Current age" value={c.age} onChange={(v) => updateChild(c.i, { age: v })} min={0} max={17} step={1} suffix=" yrs" accent={c.color} />
                  <CurrencyInput who={c.displayName || `Child ${c.i + 1}`} label="Starting balance" hint="already saved" value={c.start} onChange={(v) => updateChild(c.i, { start: v })} base={50000} step={500} accent={c.color} />
                  <CurrencyInput who={c.displayName || `Child ${c.i + 1}`} label="Monthly contribution" hint="every month" value={c.lock && c.need != null ? Math.round(c.effMonthly) : c.monthly} onChange={(v) => updateChild(c.i, { monthly: v })} base={2000} step={25} accent={c.color} disabled={c.lock} />
                  {c.need != null && <LockRow on={c.lock} color={c.textColor} need={c.need} onClick={() => updateChild(c.i, { lock: !c.lock })} disabled={false} />}

                  {/* Per-child goal: auto from the plan, overridable */}
                  <div style={{ marginTop: 10, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 8, padding: "11px 13px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                      <span style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>Goal at 18</span>
                      <span style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                        <span style={{ fontFamily: F.mono, fontSize: 15, fontWeight: 600, color: c.textColor, fontVariantNumeric: "tabular-nums" }}>{fmt(c.goal)}</span>
                        <button className="tap-inline" onClick={() => setEditGoal((e) => ({ ...e, [c.i]: !e[c.i] }))} style={{ background: "transparent", border: "none", color: C.sub, cursor: "pointer", fontFamily: F.sans, fontSize: 12, textDecoration: "underline", padding: 0 }}>{open ? "done" : "edit"}</button>
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 4 }}>
                      {custom ? "custom goal" : `${schoolType} · class of ${c.classYear}`}
                    </div>
                    {open && (
                      <div style={{ marginTop: 12 }}>
                        <CurrencyInput who={c.displayName || `Child ${c.i + 1}`} label="Set a custom goal" hint={`${basisWord} dollars`} value={c.goal} onChange={(v) => updateChild(c.i, { goalOverride: realDollars ? Math.round(v * Math.pow(1 + infl, c.yrs)) : v })} base={800000} step={5000} accent={c.color} />
                        {custom && (
                          <button className="tap" onClick={() => updateChild(c.i, { goalOverride: null })} style={{ background: "transparent", border: "none", color: c.textColor, cursor: "pointer", fontFamily: F.sans, fontSize: 12, padding: 0, marginTop: -8 }}>
                            ↺ use the estimate ({fmt(c.autoGoal)})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                </div>
              );
            })}
          </aside>
  );
}
