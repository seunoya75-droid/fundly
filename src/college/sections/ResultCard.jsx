import { C, ChartTabs, F, HeroContext, Legend, fmt, fmtK } from "../../ui.jsx";
import { Area, ComposedChart, LabelList, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import React from "react";

export function ResultCard({ aidPct, anyGoalVisible, chartKeys, chartSummary, computed, focus, goalCrossings, heroContext, heroGoal, heroGoalMet, heroGoalPct, heroInterest, heroShare, heroTotal, insight, isExampleNumbers, liveText, lossView, merged, minShownAge, multi, rate, realDollars, scrub, setFocus, setScrub, shown, singleView, yTickVals, yTop }) {
  return (
    <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "22px 10px 14px" }}>
              {/* HERO — the projected number is the headline and tracks the scrub (Robinhood-style). */}
              <div style={{ padding: "0 10px 14px" }}>
                {isExampleNumbers && (
                  <div className="no-print" style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontFamily: F.sans, fontSize: 12, color: C.goldInk, background: C.goldTint, border: `1px solid ${C.gold}`, borderRadius: 999, padding: "2px 10px", whiteSpace: "nowrap", fontWeight: 600 }}>Example plan</span>
                    <span style={{ fontFamily: F.sans, fontSize: 12, color: C.sub }}>Sample numbers loaded. Edit any input to model your own plan.</span>
                  </div>
                )}
                <span style={{ fontFamily: F.mono, fontSize: "clamp(32px, 7vw, 48px)", fontWeight: 600, color: C.ink, letterSpacing: "-.02em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{fmt(heroTotal)}</span>
                <HeroContext>{heroContext}</HeroContext>
                {heroGoalPct != null && (
                  <div style={{ marginTop: 14, maxWidth: 480 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontFamily: F.sans, fontSize: 12.5, color: C.sub, marginBottom: 6 }}>
                      <span>{heroGoalMet
                        ? <span style={{ color: C.jadeInk, fontWeight: 600 }}>✓ {singleView ? "goal reached" : "all goals reached"}</span>
                        : <>{Math.min(99, Math.floor(heroGoalPct))}% of your {singleView ? "" : "combined "}goal</>}</span>
                      <span style={{ fontFamily: F.mono }}>{fmt(heroGoal)}</span>
                    </div>
                    <div style={{ height: 6, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 999, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${Math.min(100, heroGoalPct)}%`, background: heroGoalMet ? C.jade : C.gold, borderRadius: 999, transition: "width .2s ease" }} />
                    </div>
                    <div style={{ marginTop: 7, fontSize: 12, color: C.sub, fontFamily: F.sans }}>
                      {aidPct > 0 ? `Goal includes ~${aidPct}% expected aid` : "Goal uses full sticker price"} ·{" "}
                      <button className="tap-inline" onClick={() => { const el = document.getElementById("aid"); if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); const r = el.querySelector("input[type=range]"); if (r) setTimeout(() => r.focus(), 450); } }}
                        style={{ background: "transparent", border: "none", color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12, textDecoration: "underline", padding: 0 }}>{aidPct > 0 ? "Edit expected aid" : "Set expected aid"}</button>
                    </div>
                  </div>
                )}
                <div style={{ marginTop: 12, fontFamily: F.sans, fontSize: 13, color: C.sub }}>
                  Contributed <strong style={{ color: C.steelInk, fontWeight: 600, fontFamily: F.mono }}>{fmt(heroTotal - heroInterest)}</strong> · {heroInterest >= 0 ? "Growth" : rate < 0 ? "Market loss" : "Loss after inflation"} <strong style={{ color: heroInterest >= 0 ? C.goldInk : C.roseInk, fontWeight: 600, fontFamily: F.mono }}>{fmt(Math.abs(heroInterest))}</strong>{heroInterest > 0 ? ` (${heroShare.toFixed(0)}%)` : ""}
                </div>
                <details className="no-print" style={{ marginTop: 8, fontSize: 12, color: C.sub, fontFamily: F.sans, lineHeight: 1.5 }}>
                  <summary style={{ cursor: "pointer", color: C.goldInk, fontWeight: 600 }}>How this estimate works</summary>
                  {!singleView && realDollars && <p style={{ margin: "6px 0 0" }}>The funding percentage matches Future $. Each child’s balance and goal are adjusted for their own years until college, so combined totals in today’s dollars may not divide to that percentage.</p>}
                  <p style={{ margin: "6px 0 0" }}>{aidPct > 0 ? `The goal includes about ${aidPct}% expected aid.` : "The goal uses the full college sticker price; grants and aid may lower what you pay."}</p>
                </details>
                {insight && (
                  <div className="no-print insight-strip" style={{ marginTop: 12, padding: "10px 14px", borderRadius: 14, background: C.bg, border: `1px solid ${C.panelEdge}`, display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <span style={{ color: C.goldInk, fontSize: 10, lineHeight: 2, flexShrink: 0 }}>◆</span>
                    <p style={{ margin: 0, fontSize: 13.5, color: C.ink, lineHeight: 1.5 }}>
                      {insight.type === "compare" ? (
                        <>Each $1 for <strong style={{ color: insight.young.textColor }}>{insight.young.displayName}</strong> grows to{" "}
                        <strong style={{ color: insight.young.textColor }}>${insight.ym.toFixed(2)}</strong> by 18, vs. <strong style={{ color: insight.old.textColor }}>${insight.om.toFixed(2)}</strong> for{" "}
                        <strong style={{ color: insight.old.textColor }}>{insight.old.displayName}</strong>. {insight.young.displayName} has {insight.young.yrs - insight.old.yrs} extra years to grow.</>
                      ) : (
                        <>Each $1 for <strong style={{ color: insight.c.textColor }}>{insight.c.displayName}</strong> grows to <strong style={{ color: insight.c.textColor }}>${insight.mult.toFixed(2)}</strong> by 18.</>
                      )}
                    </p>
                  </div>
                )}
              </div>
              <p id="college-chart-summary" className="sr-only">{chartSummary}</p>
              <div className="sr-only" aria-live="polite">{liveText}</div>
              {multi && <ChartTabs label="Show" ariaLabel="Chart view" value={focus}
                onChange={setFocus} options={[{ value: null, label: "Combined" }, ...computed.map((c) => ({ value: c.i, label: c.displayName, color: c.color }))]} />}
              {/* Keyboard: the chart is a slider over age — arrows step the scrub, the hero follows. */}
              <div className="chart-wrap" tabIndex={0} role="slider" aria-label="Fund growth by age. Use the arrow keys to step through ages."
                aria-describedby="college-chart-summary" aria-valuemin={minShownAge} aria-valuemax={18} aria-valuenow={scrub ?? 18}
                aria-valuetext={`Age ${scrub ?? 18}: ${fmt(heroTotal)}${heroGoalPct != null ? `, ${Math.round(heroGoalPct)}% of ${singleView ? "the" : "the combined"} goal` : ""}`}
                onKeyDown={chartKeys} onBlur={() => setScrub(null)}><ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={merged} margin={{ top: 10, right: 74, left: 0, bottom: 6 }}
                  onMouseMove={(s) => { if (s && s.activeLabel != null) setScrub(Math.max(minShownAge, Number(s.activeLabel))); }}
                  onMouseLeave={() => setScrub(null)}
                  onTouchMove={(s) => { if (s && s.activeLabel != null) setScrub(Math.max(minShownAge, Number(s.activeLabel))); }}
                  onTouchEnd={() => setScrub(null)}>
                  <defs>
                    {computed.map((c) => (
                      <React.Fragment key={c.i}>
                        <linearGradient id={`g${c.i}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={c.color} stopOpacity={multi ? 0.13 : 0.18} />
                          <stop offset="100%" stopColor={c.color} stopOpacity={0} />
                        </linearGradient>
                        {/* Saturated fill for the focused "growth" band, so it clearly outweighs
                            the muted contributions base below it. */}
                        <linearGradient id={`grow${c.i}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={c.color} stopOpacity={0.34} />
                          <stop offset="100%" stopColor={c.color} stopOpacity={0.10} />
                        </linearGradient>
                      </React.Fragment>
                    ))}
                  </defs>
                  <XAxis dataKey="age" type="number" domain={[0, 18]} ticks={[0,3,6,9,12,15,18]}
                    tick={{ fill: C.sub, fontSize: 12, fontFamily: F.mono }} stroke={C.panelEdge} tickLine={false}
                    label={{ value: "child’s age", position: "insideBottom", offset: -2, fill: C.sub, fontSize: 12 }} />
                  {/* A whisper-quiet y-scale — labels only, no axis line or gridlines — so the
                      magnitude is legible without the chart feeling like a spreadsheet. */}
                  <YAxis domain={[0, yTop]} ticks={yTickVals} tickFormatter={fmtK} axisLine={false} tickLine={false}
                    tick={{ fill: C.sub, fontSize: 12, fontFamily: F.mono }} width={46} />
                  <Tooltip content={() => null} cursor={{ stroke: C.ink, strokeWidth: 1, strokeDasharray: "3 4", strokeOpacity: 0.35 }} />
                  {singleView && !lossView ? (
                    // Focused child: stacked contributions (steel) + compound growth (gold band),
                    // so the shaded area literally reads as "money you never paid in."
                    [
                      <Area key={`p${shown[0].i}`} type="monotone" dataKey={`p${shown[0].i}`} stackId={`s${shown[0].i}`} connectNulls
                        stroke={C.steel} strokeWidth={1.5} strokeOpacity={0.85} fill={C.steel} fillOpacity={0.09}
                        isAnimationActive={false} dot={false} activeDot={false} />,
                      <Area key={`int${shown[0].i}`} type="monotone" dataKey={`int${shown[0].i}`} stackId={`s${shown[0].i}`} name={shown[0].displayName} connectNulls
                        stroke={shown[0].color} strokeWidth={2.5} fill={`url(#grow${shown[0].i})`} isAnimationActive={false}
                        dot={(p) => (p.index === merged.length - 1 && p.value != null)
                          ? <circle key="end" cx={p.cx} cy={p.cy} r={4} fill={shown[0].color} stroke={C.panel} strokeWidth={2} />
                          : null}
                        activeDot={{ r: 5, fill: shown[0].color, stroke: C.panel, strokeWidth: 2 }}>
                        <LabelList dataKey={`int${shown[0].i}`} content={(p) => {
                          if (p.index !== merged.length - 1 || p.value == null) return null;
                          return <text x={p.x + 9} y={p.y} dy={4} fill={shown[0].textColor} fontSize={12.5} fontWeight={600} fontFamily={F.sans}>{shown[0].displayName}</text>;
                        }} />
                      </Area>,
                    ]
                  ) : [lossView ? (
                    // Losing money: contributions sit above the balance, so they can't be a stacked base —
                    // draw them as a dashed line over the balance curve instead.
                    <Area key="lossp" type="monotone" dataKey={`p${shown[0].i}`} connectNulls stroke={C.steel} strokeWidth={1.5}
                      strokeDasharray="5 4" fill="none" isAnimationActive={false} dot={false} activeDot={false} />
                  ) : null, ...shown.map((c) => (
                    <Area key={c.i} type="monotone" dataKey={`c${c.i}`} name={c.displayName} stroke={c.color} strokeWidth={2.5} fill={`url(#g${c.i})`} connectNulls isAnimationActive={false}
                      dot={(p) => (p.index === merged.length - 1 && p.value != null)
                        ? <circle key={`end${c.i}`} cx={p.cx} cy={p.cy} r={4} fill={c.color} stroke={C.panel} strokeWidth={2} />
                        : null}
                      activeDot={{ r: 5, fill: c.color, stroke: C.panel, strokeWidth: 2 }}>
                      <LabelList dataKey={`c${c.i}`} content={(p) => {
                        if (p.index !== merged.length - 1 || p.value == null) return null;
                        return (
                          <text x={p.x + 9} y={p.y} dy={4} fill={c.textColor} fontSize={12.5} fontWeight={600} fontFamily={F.sans}>{c.displayName}</text>
                        );
                      }} />
                    </Area>
                  ))]}
                  {/* Goal targets — a subtle dashed line at each shown child's goal (the one
                      dotted reference). Only drawn when in view, so the curve is never squashed. */}
                  {shown.map((c) => (
                    c.goal > 0 ? (
                      <ReferenceLine key={`goal${c.i}`} y={c.goal} ifOverflow="discard"
                        stroke={c.color} strokeDasharray="5 5" strokeWidth={1.25} strokeOpacity={0.6} />
                    ) : null
                  ))}
                  {/* The moment each curve reaches its goal line — a dot at the crossing, aged.
                      Skipped when the goal is met in the final stretch (≈ age 18): there the
                      marker just crowds the curve's end label, and the endpoint already sits
                      on the goal line, so "hit at 18" is self-evident. */}
                  {goalCrossings.map((x) => (
                    x.goal <= yTop && x.age <= 17.3 ? (
                      <ReferenceDot key={`cross${x.i}`} x={x.age} y={x.goal} r={4} ifOverflow="discard"
                        fill={x.color} stroke={C.panel} strokeWidth={2} isFront
                        label={(props) => {
                          const vb = props.viewBox || {};
                          const cx = vb.x ?? 0, cy = vb.y ?? 0;
                          return (
                            <text x={cx} y={cy - 11} textAnchor="middle"
                              fill={x.textColor} fontSize={10.5} fontWeight={600} fontFamily={F.sans}>
                              ✓ age {x.age < 1 ? "<1" : Math.round(x.age)}
                            </text>
                          );
                        }} />
                    ) : null
                  ))}
                </ComposedChart>
              </ResponsiveContainer></div>
              <div style={{ display: "flex", gap: 18, padding: "12px 10px 0", fontSize: 13, fontFamily: F.sans, flexWrap: "wrap" }}>
                {!multi && <>
                  <Legend color={C.steel} label="contributed" dashed={lossView} />
                  <Legend color={computed[0]?.color || C.gold} label={lossView ? "balance" : "compound growth"} />
                </>}
                {multi && lossView && <Legend color={C.steel} label="contributed" dashed />}
                {anyGoalVisible && <Legend color={C.sub} label="goal" dashed />}
              </div>
            </div>
  );
}
