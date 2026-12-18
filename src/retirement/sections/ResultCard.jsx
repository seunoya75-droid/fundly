import { C, ChartTabs, F, HeroContext, Legend, fmt } from "../../ui.jsx";
import { BAR_PCT, TIERS_TXT } from "../constants.js";
import { MTip, RTip, Stat } from "../parts.jsx";
import { ODDS_BAR, isRetiredNow } from "../../retireEngine.js";
import { Area, Bar, ComposedChart, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip } from "recharts";

export function ResultCard({ atToday, avgTax, bandLabels, bucket, chartData, chartSummary, dfl, dies, earnColor, eff, fr, ft, fyRow, hasB, hasI, heroContext, heroValue, incomeData, infl, insight, isExampleNumbers, lensSpend, matchRate, mcData, mcSims, mcStale, n, nm, outflow, overflowYr, own, people, pin, real, res, retLine, retired, saveRate, savedYr, scrubRow, setOpen, setPin, setPl, setScrub, setView, solversPending, succ, succLabel, sustain, taxJump, taxLater, theme, verdict, verdictFill, view, viewTabs, workingNow, xAxis, yAxis }) {
  return (
    <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "22px 10px 14px" }}>
              <div style={{ padding: "0 10px 14px" }}>
                {isExampleNumbers && (
                  <div className="no-print" style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontFamily: F.sans, fontSize: 12, color: C.goldInk, background: C.goldTint, border: `1px solid ${C.gold}`, borderRadius: 999, padding: "2px 10px", whiteSpace: "nowrap", fontWeight: 600 }}>Example plan</span>
                    <span style={{ fontFamily: F.sans, fontSize: 12, color: C.sub }}>Sample numbers loaded. Edit any input to model your own plan.</span>
                  </div>
                )}
                <span style={{ fontFamily: F.mono, fontSize: "clamp(32px, 7vw, 48px)", fontWeight: 600, color: C.ink, letterSpacing: "-.02em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{fmt(scrubRow ? scrubRow.P + scrubRow.R + scrubRow.X : heroValue)}</span>
                <HeroContext>{heroContext}</HeroContext>
                <div style={{ marginTop: 8, fontFamily: F.sans, fontSize: 14, color: C.sub, opacity: mcStale && res.ok ? 0.6 : 1, transition: "opacity .2s" }}>
                  <span style={{ color: verdict.color, fontWeight: 700 }}>{verdict.kind === "ok" ? "✓ " : verdict.kind === "warn" ? "≈ " : "! "}{verdict.label}.</span> {verdict.detail}
                </div>
                {eff.stress && n === 2 && (
                  <div role="note" style={{ marginTop: 10, padding: "9px 12px", borderRadius: 14, background: C.goldTint, border: `1px solid ${C.warn}`, fontFamily: F.sans, fontSize: 12.5, color: C.ink, lineHeight: 1.45, display: "flex", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <strong>Surviving-spouse test is on:</strong> {dies(eff.stress.who)} at age {eff.stress.age}{eff.stress.who !== 0 ? ` (${own} age ${eff.stress.age + people[0].age - people[eff.stress.who].age})` : ""} (single filer, larger SS check, {Math.round(eff.survivorSpend)}% spending, {eff.basisStepUp === "community" ? "100% community-property basis step-up" : eff.basisStepUp === "none" ? "no basis step-up" : "common-law basis step-up"}{eff.pensionSurv > 0 ? `, ${eff.pensionSurv}% deceased’s pension` : ", deceased’s pension stops"}).
                    </div>
                    <button className="tap-inline" onClick={() => setPl({ stress: null })} style={{ flexShrink: 0, background: "transparent", border: "none", color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12.5, fontWeight: 600, textDecoration: "underline", padding: 0 }}>Turn off</button>
                  </div>
                )}
                {/* The progress bar directly follows the result status; metrics sit below it. */}
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontFamily: F.sans, fontSize: 12.5, color: C.sub, marginBottom: 6, gap: "4px 8px", flexWrap: "wrap" }}>
                    <span>Chance money lasts <strong style={{ color: verdict.color, fontFamily: F.mono }}>{succLabel}</strong> · target {BAR_PCT}%+</span>
                    {!pin && (
                      <button className="no-print tap-inline" onClick={() => setPin({ total: fr.total, t: fr.t, succ, sustain })} disabled={succ == null || mcStale}
                        style={{ background: "transparent", border: "none", padding: 0, color: C.goldInk, cursor: succ == null || mcStale ? "default" : "pointer", fontFamily: F.sans, fontSize: 12, textDecoration: "underline" }}>
                        Pin to compare
                      </button>
                    )}
                  </div>
                  <div style={{ position: "relative", opacity: mcStale ? 0.6 : 1, transition: "opacity .2s" }}
                    role="img" aria-label={succ == null ? "Chance money lasts: checking" : `Chance money lasts ${succLabel}; ${BAR_PCT}% or higher is on track.`}>
                    <div style={{ height: 6, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 999, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${succ == null ? 0 : Math.min(100, succ * 100)}%`, background: verdictFill, borderRadius: 999, transition: "width .3s" }} />
                    </div>
                    <span aria-hidden="true" style={{ position: "absolute", left: `${BAR_PCT}%`, top: -3, width: 2, height: 14, marginLeft: -1, background: C.ink, opacity: 0.55, borderRadius: 1 }} />
                  </div>
                </div>
                {retired && (
                  <div className="stat-row stat-strip" style={{ marginTop: 12 }}>
                    {workingNow ? (
                      <>
                        <Stat label={matchRate > 0 ? "Total saving" : "Saving now"} value={`${fmt(savedYr / 12)}/mo`} color={C.ink}
                          sub={saveRate != null ? (matchRate > 0 ? `${saveRate.toFixed(0)}% of pay · incl. ${matchRate.toFixed(0)}% match` : `${saveRate.toFixed(0)}% of pay`) : undefined} />
                        <Stat label="Total outflow" value={`${fmt(outflow)}/yr`} color={C.ink}
                          sub={`lifestyle + healthcare + tax${n === 2 && ft > fr.t ? ", once both retire" : ""}`}
                          title={`${fmt((fyRow?.spendOnly || 0) * dfl(ft))} lifestyle + ${fmt((fyRow?.health || 0) * dfl(ft))} healthcare + ${fmt((fyRow?.tax || 0) * dfl(ft))} tax, ${n === 2 && ft > fr.t ? "once both are retired" : atToday ? "this year" : "in the first retired year"}`} />
                        {taxLater && <Stat label="Avg tax" value={`${fmt(avgTax)}/yr`} color={C.ink} sub="over retirement" />}
                      </>
                    ) : (
                      <>
                        <Stat label="SS & pension" value={`${fmt(((fyRow?.ss || 0) + (fyRow?.pension || 0)) * dfl(ft))}/yr`} color={C.ink}
                          sub={`${fmt((((fyRow?.ss || 0) + (fyRow?.pension || 0)) * dfl(ft)) / 12)}/mo guaranteed`} />
                        <Stat label="From savings" value={`${fmt(((fyRow?.wP || 0) + (fyRow?.wR || 0) + (fyRow?.wX || 0)) * dfl(ft))}/yr`} color={C.ink}
                          sub="this year’s draw" />
                        <Stat label="Total outflow" value={`${fmt(outflow)}/yr`} color={C.ink}
                          sub="lifestyle + healthcare + tax"
                          title={`${fmt((fyRow?.spendOnly || 0) * dfl(ft))} lifestyle + ${fmt((fyRow?.health || 0) * dfl(ft))} healthcare + ${fmt((fyRow?.tax || 0) * dfl(ft))} tax this year`} />
                      </>
                    )}
                  </div>
                )}
                {pin && (() => {
                  const dv = heroValue - pin.total * dfl(pin.t);
                  const dOdds = succ != null && pin.succ != null ? Math.round(succ * 100) - Math.round(pin.succ * 100) : null;
                  const dSpend = lensSpend(sustain) - (real ? pin.sustain : pin.sustain * Math.pow(1 + infl, pin.t)); // each in its own first-retirement-year dollars
                  const sign = (x, f) => (Math.round(x) === 0 ? "no change" : `${x > 0 ? "+" : "−"}${f(Math.abs(x))}`);
                  const col = (x) => (Math.round(x) === 0 ? C.sub : x > 0 ? C.jadeInk : C.roseInk);
                  return (
                    <div className="no-print" style={{ marginTop: 9, fontFamily: F.sans, fontSize: 12.5, color: C.sub }}>
                      <span role="status">
                        vs pinned plan: <strong style={{ color: col(dv), fontFamily: F.mono }}>{sign(dv, fmt)}</strong> {retired ? (atToday ? "saved" : "at retirement") : "at the end"}
                        {dOdds != null && <> · <strong style={{ color: col(dOdds), fontFamily: F.mono }}>{sign(dOdds, (x) => `${x} pts`)}</strong> chance</>}
                        {" "}· supports <strong style={{ color: col(dSpend), fontFamily: F.mono }}>{sign(dSpend, fmt)}</strong>/yr
                        {" "}<button className="tap-inline" onClick={() => setPin(null)} style={{ background: "transparent", border: "none", padding: 0, color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12.5, textDecoration: "underline" }}>clear</button>
                      </span>
                    </div>
                  );
                })()}
                {insight && (
                  <div className="no-print insight-strip" style={{ marginTop: 12, padding: "10px 14px", borderRadius: 14, background: C.bg, border: `1px solid ${C.panelEdge}`, display: "flex", gap: "8px 12px", alignItems: "center", flexWrap: "wrap" }}>
                    <span style={{ color: C.goldInk, fontSize: 10, lineHeight: 2, alignSelf: "flex-start", flexShrink: 0 }}>◆</span>
                    <p style={{ margin: 0, fontSize: 13.5, color: C.ink, lineHeight: 1.5, flex: "1 1 220px", minWidth: 0 }}>{insight}</p>
                    {(!res.ok || (succ != null && succ < ODDS_BAR)) && !solversPending && (
                      <button className="tap" onClick={() => { setOpen((o) => ({ ...o, whatif: true })); requestAnimationFrame(() => document.getElementById("whatif")?.scrollIntoView({ behavior: "smooth", block: "start" })); }}
                        style={{ flexShrink: 0, background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 999, padding: "5px 12px", color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>See options</button>
                    )}
                  </div>
                )}
              </div>

              <ChartTabs label="Show" ariaLabel="Chart view" value={view} onChange={setView}
                options={viewTabs.map((t) => ({ value: t.v, label: t.l }))} />
              <div className="chart-wrap" style={view === "odds" && mcStale ? { opacity: 0.5, transition: "opacity .2s" } : undefined} role="img" aria-label={chartSummary}>
                <ResponsiveContainer width="100%" height="100%">
                  {view === "balance" ? (
                    <ComposedChart data={chartData} margin={{ top: 14, right: 16, bottom: 6, left: 0 }}
                      onMouseMove={(st) => setScrub(st && st.activeLabel != null ? Number(st.activeLabel) : null)} onMouseLeave={() => setScrub(null)}
                      onTouchMove={(st) => setScrub(st && st.activeLabel != null ? Number(st.activeLabel) : null)} onTouchEnd={() => setScrub(null)}>
                      {xAxis}{yAxis}
                      <Tooltip content={<RTip total="Total" />} cursor={{ stroke: C.ink, strokeWidth: 1, strokeDasharray: "3 4", strokeOpacity: 0.35 }} />
                      {hasB.X && <Area type="monotone" dataKey="X" name="Taxable" stackId="a" stroke={bucket.X} strokeWidth={theme === "dark" ? 2 : 1.5} fill={bucket.X} fillOpacity={theme === "dark" ? 0.5 : 0.3} isAnimationActive={false} dot={false} />}
                      {hasB.R && <Area type="monotone" dataKey="R" name="Roth" stackId="a" stroke={bucket.R} strokeWidth={1.5} fill={bucket.R} fillOpacity={0.28} isAnimationActive={false} dot={false} />}
                      {hasB.P && <Area type="monotone" dataKey="P" name="Pre-tax" stackId="a" stroke={bucket.P} strokeWidth={1.5} fill={bucket.P} fillOpacity={0.3} isAnimationActive={false} dot={false} />}
                      {retLine}
                      {bandLabels.map((b) => (
                        <ReferenceDot key={b.l} x={b.x} y={b.y} r={0} ifOverflow="hidden" isFront
                          label={{ value: b.l, position: "center", fill: C.ink, fontSize: 12, fontFamily: F.sans, fontWeight: 600 }} />
                      ))}
                    </ComposedChart>
                  ) : view === "income" ? (
                    <ComposedChart data={incomeData} margin={{ top: 14, right: 16, bottom: 6, left: 0 }} barCategoryGap="12%">
                      {xAxis}{yAxis}
                      <Tooltip content={<RTip total="Total income" />} cursor={{ fill: C.ink, fillOpacity: 0.05 }} />
                      {hasI.ss && <Bar dataKey="ss" name="Social Security" stackId="i" fill={C.palette[0]} isAnimationActive={false} />}
                      {hasI.pension && <Bar dataKey="pension" name="Pension" stackId="i" fill={C.palette[2]} isAnimationActive={false} />}
                      {hasI.earn && <Bar dataKey="earn" name="Earnings" stackId="i" fill={earnColor} isAnimationActive={false} />}
                      {hasI.wP && <Bar dataKey="wP" name="Pre-tax savings" stackId="i" fill={C.palette[3]} isAnimationActive={false} />}
                      {hasI.wR && <Bar dataKey="wR" name="Roth savings" stackId="i" fill={C.palette[1]} isAnimationActive={false} />}
                      {hasI.wX && <Bar dataKey="wX" name="Taxable savings" stackId="i" fill={C.steel} isAnimationActive={false} />}
                      {hasI.gap && <Bar dataKey="gap" name="Unfunded gap" stackId="i" fill={C.rose} isAnimationActive={false} />}
                      <Line type="monotone" dataKey="line" name="_need" stroke={C.ink} strokeWidth={1.5} strokeDasharray="5 4" dot={false} activeDot={false} isAnimationActive={false} />
                    </ComposedChart>
                  ) : view === "taxes" ? (
                    <ComposedChart data={incomeData} margin={{ top: 14, right: 16, bottom: 6, left: 0 }} barCategoryGap="12%">
                      {xAxis}{yAxis}
                      <Tooltip content={<RTip total="Total tax" />} cursor={{ fill: C.ink, fillOpacity: 0.05 }} />
                      {hasI.fed && <Bar dataKey="fed" name="Federal" stackId="t" fill={C.palette[3]} isAnimationActive={false} />}
                      {hasI.state && <Bar dataKey="state" name="State" stackId="t" fill={C.palette[0]} isAnimationActive={false} />}
                      {hasI.pen && <Bar dataKey="pen" name="10% early penalty" stackId="t" fill={C.rose} isAnimationActive={false} />}
                      {taxJump && incomeData.some((d) => d.age === taxJump.age) && <ReferenceLine x={taxJump.age} stroke={C.sub} strokeDasharray="3 3" strokeOpacity={0.8}
                        label={{ value: "tax jumps", position: "insideTopLeft", fill: C.sub, fontSize: 12, fontFamily: F.sans }} />}
                    </ComposedChart>
                  ) : (
                    <ComposedChart data={mcData} margin={{ top: 14, right: 16, bottom: 6, left: 0 }}>
                      {xAxis}{yAxis}
                      <Tooltip content={<MTip />} cursor={{ stroke: C.ink, strokeWidth: 1, strokeDasharray: "3 4", strokeOpacity: 0.35 }} />
                      <Area type="monotone" dataKey="base" name="_base" stackId="m" stroke="none" fill="none" isAnimationActive={false} dot={false} activeDot={false} />
                      <Area type="monotone" dataKey="lo" name="_lo" stackId="m" stroke="none" fill={C.palette[3]} fillOpacity={0.22} isAnimationActive={false} dot={false} activeDot={false} />
                      <Area type="monotone" dataKey="hi" name="_hi" stackId="m" stroke="none" fill={C.palette[3]} fillOpacity={0.11} isAnimationActive={false} dot={false} activeDot={false} />
                      <Line type="monotone" dataKey="p50" name="Typical (middle)" stroke={C.palette[3]} strokeWidth={2.5} dot={false} isAnimationActive={false} />
                      {retLine}
                    </ComposedChart>
                  )}
                </ResponsiveContainer>
              </div>

              <div style={{ display: "flex", gap: 18, padding: "12px 10px 0", fontSize: 13, fontFamily: F.sans, flexWrap: "wrap" }}>
                {view === "balance" && <>{hasB.P && <Legend color={bucket.P} label="pre-tax" />}{hasB.R && <Legend color={bucket.R} label="Roth" />}{hasB.X && <Legend color={bucket.X} label="taxable" />}</>}
                {view === "income" && <>{hasI.ss && <Legend color={C.palette[0]} label="Social Security" />}{hasI.pension && <Legend color={C.palette[2]} label="pension" />}{hasI.earn && <Legend color={earnColor} label="earnings" />}{hasI.wP && <Legend color={C.palette[3]} label="pre-tax savings" />}{hasI.wR && <Legend color={C.palette[1]} label="Roth savings" />}{hasI.wX && <Legend color={C.steel} label="taxable savings" />}<Legend color={C.ink} label="total outflow (lifestyle + healthcare + tax)" dashed />{hasI.gap && <Legend color={C.rose} label="unfunded gap" />}</>}
                {view === "taxes" && <>{hasI.fed && <Legend color={C.palette[3]} label="federal" />}{hasI.state && <Legend color={C.palette[0]} label="state" />}{hasI.pen && <Legend color={C.rose} label="10% penalty" />}{!hasI.fed && !hasI.state && !hasI.pen && <span style={{ color: C.sub }}>No tax in any retired year.</span>}</>}
                {view === "odds" && <><Legend color={C.palette[3]} label="typical (middle)" /><span style={{ color: C.sub }}>shaded: strong to weak markets ({mcSims} simulated markets)</span></>}
              </div>
              {view === "income" && incomeData.some((d) => d.surplus > 1) && <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, padding: "8px 10px 0", lineHeight: 1.5 }}>Required withdrawals from pre-tax accounts can be larger than what you spend. The extra is taxed and reinvested in a taxable account.</div>}
              {view === "odds" && <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, padding: "8px 10px 0", lineHeight: 1.5 }}>Each year’s return is drawn at random around your {eff.people.slice(0, eff.hh).every((p) => isRetiredNow(p)) ? `${eff.rRet}% return` : `${eff.rAcc}%/${eff.rRet}%`} with {eff.vol}% yearly swings. “Chance money lasts” is the share of those {mcSims} simulated markets where your savings never ran out. {TIERS_TXT}</div>}
              {n === 2 && (view === "balance" || view === "odds" || view === "income" || view === "taxes") && <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, padding: "8px 10px 0" }}>Ages shown are {own === "your" ? "yours" : own} ({nm(1)} is {Math.abs(people[1].age - people[0].age) === 0 ? "the same age" : `${Math.abs(people[1].age - people[0].age)} year${Math.abs(people[1].age - people[0].age) === 1 ? "" : "s"} ${people[1].age < people[0].age ? "younger" : "older"}`}).</div>}
              {view === "taxes" && taxJump && <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, padding: "8px 10px 0", lineHeight: 1.5 }}>Tax rises at {n === 2 ? `${own} age` : "age"} {taxJump.age}, from {fmt(taxJump.from)} to {fmt(taxJump.to)} a year: {taxJump.why}.</div>}
              {overflowYr > 1 && <div style={{ fontSize: 12, color: C.goldInk, fontFamily: F.sans, padding: "8px 10px 0", lineHeight: 1.5 }}>{fmt(overflowYr)}/yr of your saving is over a contribution limit or the Roth IRA income limit, so it goes to a taxable account instead.</div>}
            </div>
  );
}
