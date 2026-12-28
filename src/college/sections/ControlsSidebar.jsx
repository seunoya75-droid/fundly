import { C, Chevron, CurrencyInput, F, Field, LockRow, SectionLabel, fmt } from "../../ui.jsx";
import { COLLEGE, COLLEGE_INFL } from "../data.js";
import { NAME_MAX } from "../../collegeMath.js";

export function ControlsSidebar({ aidPct, annualToday, basisWord, kids, computed, editGoal, infl, kidOpen, realDollars, resetAll, schoolType, setAidPct, setCount, setEditGoal, setSchoolType, showBar, toggleKid, updateChild }) {
  return (
    <aside id="controls" aria-label="Setup" className="no-print" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: 26, position: "sticky", top: showBar ? 72 : 20, "--aside-top": showBar ? "72px" : "20px", transition: "top .28s cubic-bezier(.4,0,.2,1)", scrollMarginTop: 16 }}>
            {/* Setup */}
            <div className="u-college-sections-ControlsSidebar-1">
              <SectionLabel color={C.goldInk}>Setup</SectionLabel>
              <button className="tap-inline u-college-sections-ControlsSidebar-2" onClick={resetAll} >↺ Reset</button>
            </div>
            <div className="u-college-sections-ControlsSidebar-3">How many children?</div>
            <div role="group" aria-label="How many children?" className="u-college-sections-ControlsSidebar-4">
              {[1, 2, 3, 4].map((n) => {
                const active = kids.length === n;
                return (
                  <button key={n} className="tap-ctrl" onClick={() => setCount(n)} aria-pressed={active} aria-label={`${n} ${n === 1 ? "child" : "children"}`} style={{
                    flex: 1, padding: "10px 0", borderRadius: 8,
                    border: `1px solid ${active ? C.ink : C.controlEdge}`,
                    background: active ? C.neutralTint : "transparent",
                    color: active ? C.ink : C.sub, fontFamily: F.mono, fontSize: 14,
                    fontWeight: active ? 600 : 400, cursor: "pointer", transition: ".15s",
                  }}>{n}</button>
                );
              })}
            </div>

            {/* College plan — the single high-level choice that sets every child’s goal */}
            <div className="u-college-sections-ControlsSidebar-5" />
            <SectionLabel color={C.goldInk}>College plan</SectionLabel>
            <div className="u-college-sections-ControlsSidebar-3">What are you planning for?</div>
            <div role="group" aria-label="College plan" className="u-college-sections-ControlsSidebar-6">
              {Object.keys(COLLEGE).map((type) => {
                const active = schoolType === type;
                const short = type.replace(" public", "");
                return (
                  <button key={type} className="tap-ctrl" onClick={() => setSchoolType(type)} aria-pressed={active} aria-label={type} style={{
                    flex: 1, padding: "9px 4px", borderRadius: 8, cursor: "pointer", transition: ".15s",
                    border: `1px solid ${active ? C.ink : C.controlEdge}`,
                    background: active ? C.neutralTint : "transparent",
                    color: active ? C.ink : C.sub, fontFamily: F.sans, fontSize: 12.5,
                    fontWeight: active ? 600 : 400, lineHeight: 1.25,
                  }}>{short}</button>
                );
              })}
            </div>
            <div className="u-college-sections-ControlsSidebar-7">
              {fmt(annualToday)}/yr today (tuition, housing, food, books, transportation &amp; personal costs), rising ~{Math.round(COLLEGE_INFL * 100)}%/yr{realDollars ? " (shown in today’s $)" : ""}. Target is the 4-year {aidPct > 0 ? <strong className="u-college-sections-ControlsSidebar-8">cost after ~{aidPct}% aid</strong> : "sticker cost before aid"} (College Board 2026).
            </div>

            {/* Expected aid (optional) — nets grants/scholarships off the sticker goal. */}
            <div id="aid" className="u-college-sections-ControlsSidebar-9">
              <div className="u-college-sections-ControlsSidebar-10">
                <label htmlFor="expected-aid" className="u-college-sections-ControlsSidebar-11">Expected aid <span className="u-college-sections-ControlsSidebar-12">· optional</span></label>
                <span className="u-college-sections-ControlsSidebar-13" style={{ color: aidPct > 0 ? C.jadeInk : C.sub }}>{aidPct}%</span>
              </div>
              <input id="expected-aid" type="range" min={0} max={80} step={5} value={aidPct} onChange={(e) => setAidPct(Number(e.target.value))} aria-label="Expected aid as percent of cost" className="u-college-sections-ControlsSidebar-14"
                style={{ accentColor: aidPct > 0 ? C.jade : C.gold, "--thumb": aidPct > 0 ? C.jade : C.gold, "--pct": `${(aidPct / 80) * 100}%` }} />
              <div className="u-college-sections-ControlsSidebar-15">
                {aidPct > 0
                  ? <>Goals reflect <strong className="u-college-sections-ControlsSidebar-8">~{aidPct}% off sticker price</strong> for grants &amp; scholarships (not loans). Aid varies widely by school and income, so treat this as a rough guide. Goals you typed stay as typed.</>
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
                <div key={c.i} style={{ marginTop: 18, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: expanded ? "15px 16px 17px" : "12px 14px" }}>
                  <HeaderTag {...(collapsible ? { onClick: () => toggleKid(c.i), "aria-expanded": expanded } : {})}
                    style={{ width: "100%", display: "flex", alignItems: "center", gap: 9, marginBottom: expanded ? 15 : 0, background: "transparent", border: "none", cursor: collapsible ? "pointer" : "default", padding: 0, textAlign: "left" }}>
                    <span className="u-college-sections-ControlsSidebar-16" style={{ background: c.color }} />
                    <span className="u-college-sections-ControlsSidebar-17">{c.displayName}</span>
                    {collapsible && !expanded && <span className="kid-collapse-meta u-college-sections-ControlsSidebar-18" ><span className="u-college-sections-ControlsSidebar-19">{fmt(monthlyShown)}</span>/mo · <span className="u-college-sections-ControlsSidebar-20">{fmt(c.goal)}</span></span>}
                    {collapsible && <span className="kid-collapse-meta u-college-sections-ControlsSidebar-21" style={{ marginLeft: expanded ? "auto" : 10 }}><Chevron open={expanded} /></span>}
                  </HeaderTag>
                  <div className="kid-body" style={{ display: expanded ? "block" : "none" }}>
                  <input type="text" value={c.name} maxLength={NAME_MAX} aria-label={`Child ${c.i + 1} name`} placeholder={`Child ${c.i + 1}’s name (optional)`}
                    onChange={(e) => updateChild(c.i, { name: e.target.value })}
                    className="u-college-sections-ControlsSidebar-22" />
                  <Field who={c.displayName || `Child ${c.i + 1}`} label="Current age" value={c.age} onChange={(v) => updateChild(c.i, { age: v })} min={0} max={17} step={1} suffix=" yrs" accent={c.color} limits={[0, 17]} />
                  <CurrencyInput who={c.displayName || `Child ${c.i + 1}`} label="Starting balance" hint="already saved" value={c.start} onChange={(v) => updateChild(c.i, { start: v })} base={50000} step={500} accent={c.color} />
                  <CurrencyInput who={c.displayName || `Child ${c.i + 1}`} label="Monthly contribution" hint="every month" value={c.lock && c.need != null ? Math.round(c.effMonthly) : c.monthly} onChange={(v) => updateChild(c.i, { monthly: v, lock: false })} base={2000} step={25} accent={c.color} disabled={c.lock && c.need != null} />
                  {c.need != null && <LockRow on={c.lock} color={c.textColor} need={c.need} onClick={() => updateChild(c.i, { lock: !c.lock })} disabled={false} />}

                  {/* Per-child goal: auto from the plan, overridable */}
                  <div className="u-college-sections-ControlsSidebar-23">
                    <div className="u-college-sections-ControlsSidebar-1">
                      <span className="u-college-sections-ControlsSidebar-24">Goal at 18</span>
                      <span className="u-college-sections-ControlsSidebar-25">
                        <span className="u-college-sections-ControlsSidebar-26" style={{ color: c.textColor }}>{fmt(c.goal)}</span>
                        <button className="tap-inline u-college-sections-ControlsSidebar-27" onClick={() => setEditGoal((e) => ({ ...e, [c.i]: !e[c.i] }))} >{open ? "done" : "edit"}</button>
                      </span>
                    </div>
                    <div className="u-college-sections-ControlsSidebar-28">
                      {custom ? "custom goal" : `${schoolType} · class of ${c.classYear} · costs rising ~5%/yr`}
                    </div>
                    {open && (
                      <div className="u-college-sections-ControlsSidebar-29">
                        <CurrencyInput who={c.displayName || `Child ${c.i + 1}`} label="Set a custom goal" hint={`${basisWord} dollars`} value={c.goal} onChange={(v) => updateChild(c.i, { goalOverride: realDollars ? Math.round(v * Math.pow(1 + infl, c.yrs)) : v })} base={800000} step={5000} accent={c.color} />
                        {custom && (
                          <button className="tap u-college-sections-ControlsSidebar-30" onClick={() => updateChild(c.i, { goalOverride: null })} style={{ color: c.textColor }}>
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
