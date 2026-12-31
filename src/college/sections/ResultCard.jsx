import { noGoalText, shortText, wholePct } from "../goalText.js";
import { layoutGoalNames, layoutMarkers } from "../chartLabels.js";
import { ExamplePlanNote } from "../../ExamplePlanNote.jsx";
import { C, ChartTabs, F, HeroContext, Legend, fmt, fmtK, gridProps, END_LABEL_MARGIN, scrollBehavior } from "../../ui.jsx";
import { Area, CartesianGrid, ComposedChart, Customized, LabelList, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import React from "react";

function CTip({ active, payload, label, shown }) {
  if (!active || !payload?.length) return null;
  const rows = shown
    .map((c) => {
      const item = payload.find((p) => p.dataKey === `c${c.i}` && p.value != null);
      return item ? { key: c.i, name: c.displayName, color: c.color, value: item.value } : null;
    })
    .filter(Boolean);
  if (!rows.length) return null;
  const sum = rows.reduce((a, r) => a + r.value, 0);
  return (
    <div className="chart-tip">
      <div className="chart-tip-head">Age {Math.round(Number(label))}</div>
      {rows.map((r) => (
        <div key={r.key} className="chart-tip-row">
          <span className="chart-tip-swatch" style={{ background: r.color }} />
          <span className="chart-tip-name">{r.name}</span>
          <span className="chart-tip-val">{fmt(r.value)}</span>
        </div>
      ))}
      {rows.length > 1 && (
        <div className="chart-tip-total">
          <span className="chart-tip-name">Combined</span>
          <span>{fmt(sum)}</span>
        </div>
      )}
    </div>
  );
}

const shortEndName = (name) => (name.length > 11 ? `${name.slice(0, 10)}…` : name);

export function ResultCard({ sumAge, sumYears, nudge, heroBasis, heroShort, heroMissing, goalCount, heroNoGoal, onStateTax, aidPct, chartKeys, chartSummary, computed, endLabelDy = {}, fee = 0, focus, goalCrossings, heroContext, heroGoal, heroGoalMet, heroGoalPct, heroInterest, heroShare, heroTotal, insight, isExampleNumbers, liveText, lossView, merged, minShownAge, multi, rate, realDollars, scrub, setFocus, setScrub, shown, singleView, yTickVals, yTop }) {
  const xMin = minShownAge > 6 ? Math.floor(minShownAge / 3) * 3 : 0;
  const xTicks = (() => {
    const step = 18 - xMin <= 6 ? 2 : 3;
    const out = [];
    for (let a = xMin; a < 18; a += step) out.push(a);
    if (out[out.length - 1] !== 18) out.push(18);
    return out;
  })();
  // A focused child's two bands name themselves on the chart, as the retirement Savings chart does; the legend returns when either band is too thin to hold its name.
  const bandLabels = (() => {
    if (!singleView || lossView || !merged.length || !shown[0]) return [];
    const i = shown[0].i, target = minShownAge + (18 - minShownAge) * 0.62;
    const rows = merged.filter((d) => d[`p${i}`] != null && d[`int${i}`] != null);
    if (!rows.length) return [];
    const pt = rows.reduce((a, d) => (Math.abs(d.age - target) < Math.abs(a.age - target) ? d : a), rows[0]);
    const p = pt[`p${i}`], g = pt[`int${i}`], out = [];
    if (p > yTop * 0.075) out.push({ x: pt.age, y: p / 2, l: "Contributed" });
    if (g > yTop * 0.075) out.push({ x: pt.age, y: p + g / 2, l: "Growth" });
    return out;
  })();
  // Shown with or without a goal (a cleared goal hides the progress block).
  const stateTaxLink = <button type="button" className="no-print hide-narrow tap-inline u-college-sections-ResultCard-14" onClick={onStateTax}>State tax benefit →</button>;
  const legendBands = singleView && bandLabels.length < 2;
  const hits = goalCrossings.filter((x) => x.goal <= yTop && x.age <= 17.3);
  return (
    <div className="panel-card u-college-sections-ResultCard-1" >
              {/* HERO — the projected number is the headline and tracks the scrub (Robinhood-style). */}
              <div className="u-college-sections-ResultCard-2">
                {isExampleNumbers && <ExamplePlanNote wrapClass="u-college-sections-ResultCard-3" pillClass="u-college-sections-ResultCard-4" shortClass="u-college-sections-ResultCard-5" />}
                <span className="u-college-sections-ResultCard-6">{fmt(heroTotal)}</span>
                <HeroContext>
                  {heroContext}
                  {scrub != null && (
                    <>
                      <span className="scrub-badge">Inspecting age {Math.round(scrub)}</span>{" "}
                      <button type="button" className="tap-inline scrub-reset" onClick={() => setScrub(null)}>Reset</button>
                    </>
                  )}
                </HeroContext>
                {/* A total of balances reached in different years reads as one pot on one date unless it says otherwise. */}
                {sumYears.length > 1 && (
                  <div className="college-sum-note">{realDollars
                    ? `Adds balances at ${sumAge} (${sumYears.length === 2 ? `${sumYears[0]} and ${sumYears[1]}` : `${sumYears[0]} to ${sumYears[sumYears.length - 1]}`}), in today’s dollars.`
                    : `Adds balances at ${sumAge}, in ${sumYears.length === 2 ? `${sumYears[0]} and ${sumYears[1]}` : `${sumYears[0]} to ${sumYears[sumYears.length - 1]}`} dollars.`}</div>
                )}
                {heroGoalPct == null && stateTaxLink}
                {heroGoalPct != null && (
                  <div className="u-college-sections-ResultCard-7">
                    <div className="u-college-sections-ResultCard-8">
                      <span>{heroGoalMet
                        ? <span className="u-college-sections-ResultCard-9">✓ {singleView ? "goal reached" : heroMissing ? `goal reached for ${goalCount - heroMissing} of ${goalCount} children` : "all goals reached"}</span>
                        : <>{wholePct(heroGoalPct)}% of {singleView ? "your goal" : heroMissing ? `the goal for ${goalCount - heroMissing} of ${goalCount} children` : "your combined goal"}</>} · <span className="u-college-sections-ResultCard-10">{fmt(heroGoal)}</span>{heroBasis === "sticker" ? " sticker" : ` (${heroBasis})`}{!heroGoalMet && heroShort && !singleView ? ` · ${shortText(heroShort)}` : ""}{!singleView && heroNoGoal ? ` · ${noGoalText(heroNoGoal)}` : ""}</span>
                      <span className="hero-links">
                        {stateTaxLink}
                        <button className="no-print tap-inline u-college-sections-ResultCard-14" onClick={() => { const el = document.getElementById("aid"); if (el) { el.scrollIntoView({ behavior: scrollBehavior(), block: "center" }); const r = el.querySelector("input[type=range]"); if (r) setTimeout(() => r.focus(), 450); } }}
                          >{aidPct > 0 ? "Edit expected aid" : "Set expected aid"}</button>
                      </span>
                    </div>
                    <div className="u-college-sections-ResultCard-11">
                      <div className="u-college-sections-ResultCard-12" style={{ width: `${Math.min(100, heroGoalPct)}%`, background: heroGoalMet ? C.jade : C.gold }} />
                    </div>
                  </div>
                )}
                {nudge}
              </div>
              <p id="college-chart-summary" className="sr-only">{chartSummary}</p>
              <div className="sr-only" aria-live="polite">{liveText}</div>
              <ChartTabs ariaLabel="Chart view" value={focus} onChange={setFocus}
                options={multi ? [{ value: null, label: "Combined" }, ...computed.map((c) => ({ value: c.i, label: c.displayName, color: c.color }))] : []}
                right={(
                  <details className="no-print how-to-read chart-how">
                    <summary><span aria-hidden="true">ⓘ</span> How to read this</summary>
                    <div className="chart-how-body">
                      {!singleView && realDollars && <p>The funding percentage matches Future $. Each child’s balance and goal are adjusted for their own years until college, so combined totals in today’s dollars may not divide to that percentage.</p>}
                      <p>Each child’s goal is the projected 4-year cost (growing ~5%/yr{aidPct > 0 ? `, after ~${aidPct}% expected aid` : ""}) saved by age 18, except goals you typed; growth during the college years isn’t counted, which errs on the safe side.</p>
                      <p>Assumes the same annual return every year and doesn’t model {fee > 0 ? "market ups and downs" : "investment fees (unless set in Assumptions), market ups and downs"}, or financial aid beyond the % you set.</p>
                    </div>
                  </details>
                )} />
              <div className="no-print chart-sub">
                <span>{singleView ? "Balance vs. contributions to age 18. Hover or drag to inspect any age." : "Each child’s balance to age 18. Hover or drag to inspect any age."}</span>
              </div>
              {/* Keyboard: the chart is a slider over age — arrows step the scrub, the hero follows. */}
              <div className="chart-wrap" tabIndex={0} role="slider" aria-label="Fund growth by age. Use the arrow keys to step through ages."
                aria-describedby="college-chart-summary" aria-valuemin={minShownAge} aria-valuemax={18} aria-valuenow={scrub ?? 18}
                aria-valuetext={`Age ${scrub ?? 18}: ${fmt(heroTotal)}${heroGoalPct != null ? `, ${wholePct(heroGoalPct)}% of ${singleView ? "the goal" : heroMissing ? `the goal for ${goalCount - heroMissing} of ${goalCount} children` : "the combined goal"}` : ""}`}
                onKeyDown={chartKeys} onBlur={() => setScrub(null)}><ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={merged} margin={{ top: 14, right: END_LABEL_MARGIN, left: 0, bottom: 6 }}
                  onMouseMove={(s) => { if (s && s.activeLabel != null) setScrub(Math.max(minShownAge, Number(s.activeLabel))); }}
                  onMouseLeave={() => setScrub(null)}
                  onTouchStart={(s) => { if (s && s.activeLabel != null) setScrub(Math.max(minShownAge, Number(s.activeLabel))); }}
                  onTouchMove={(s) => { if (s && s.activeLabel != null) setScrub(Math.max(minShownAge, Number(s.activeLabel))); }}
                  onTouchEnd={() => setScrub(null)}>
                  <defs>
                    {computed.map((c) => (
                      <React.Fragment key={c.i}>
                        <linearGradient id={`g${c.i}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={c.color} stopOpacity={0.20} />
                          <stop offset="100%" stopColor={c.color} stopOpacity={0} />
                        </linearGradient>
                        {/* Saturated fill for the focused "growth" band, so it clearly outweighs
                            the muted contributions base below it. */}
                        <linearGradient id={`grow${c.i}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={c.color} stopOpacity={0.28} />
                          <stop offset="100%" stopColor={c.color} stopOpacity={0.08} />
                        </linearGradient>
                      </React.Fragment>
                    ))}
                  </defs>
                  <CartesianGrid {...gridProps()} />
                  <XAxis dataKey="age" type="number" domain={[xMin, 18]} ticks={xTicks} allowDataOverflow padding={{ right: 8 }}
                    tick={{ fill: C.sub, fontSize: 12, fontFamily: F.mono }} stroke={C.panelEdge} tickLine={false}
                    label={{ value: "child’s age", position: "insideBottom", offset: -2, fill: C.sub, fontSize: 12 }} />
                  {/* A whisper-quiet y-scale: labels and one hairline per tick, no axis line, so the
                      magnitude reads across without the chart feeling like a spreadsheet. */}
                  <YAxis domain={[0, yTop]} ticks={yTickVals} tickFormatter={fmtK} axisLine={false} tickLine={false}
                    tick={{ fill: C.sub, fontSize: 12, fontFamily: F.mono }} width={46} />
                  <Tooltip content={singleView ? () => null : <CTip shown={shown} />} cursor={{ stroke: C.ink, strokeWidth: 1, strokeDasharray: "3 4", strokeOpacity: 0.35 }} />
                  {singleView && !lossView ? (
                    // Focused child: stacked contributions (steel) + compound growth (gold band),
                    // so the shaded area literally reads as "money you never paid in."
                    [
                      <Area key={`p${shown[0].i}`} type="monotone" dataKey={`p${shown[0].i}`} stackId={`s${shown[0].i}`} connectNulls
                        stroke={C.steel} strokeWidth={1.5} strokeOpacity={0.85} fill={C.steel} fillOpacity={0.09}
                        isAnimationActive={false} dot={false} activeDot={false} />,
                      <Area key={`int${shown[0].i}`} type="monotone" dataKey={`int${shown[0].i}`} stackId={`s${shown[0].i}`} name={shown[0].displayName} connectNulls
                        stroke={shown[0].color} strokeWidth={2} fill={`url(#grow${shown[0].i})`} isAnimationActive={false}
                        dot={(p) => (p.index === merged.length - 1 && p.value != null)
                          ? <circle key="end" cx={p.cx} cy={p.cy} r={4} fill={shown[0].color} stroke={C.panel} strokeWidth={2} />
                          : null}
                        activeDot={{ r: 5, fill: shown[0].color, stroke: C.panel, strokeWidth: 2 }}>
                        <LabelList dataKey={`int${shown[0].i}`} content={(p) => {
                          if (p.index !== merged.length - 1 || p.value == null) return null;
                          return <text x={p.x + 9} y={p.y} dy={4} fill={shown[0].textColor} fontSize={12.5} fontWeight={600} fontFamily={F.sans}>{shortEndName(shown[0].displayName)}</text>;
                        }} />
                      </Area>,
                    ]
                  ) : [lossView ? (
                    // Losing money: contributions sit above the balance, so they can't be a stacked base —
                    // draw them as a dashed line over the balance curve instead.
                    <Area key="lossp" type="monotone" dataKey={`p${shown[0].i}`} connectNulls stroke={C.steel} strokeWidth={1.5}
                      strokeDasharray="5 4" fill="none" isAnimationActive={false} dot={false} activeDot={false} />
                  ) : null, ...shown.map((c) => (
                    <Area key={c.i} type="monotone" dataKey={`c${c.i}`} name={c.displayName} stroke={c.color} strokeWidth={2} fill={`url(#g${c.i})`} connectNulls isAnimationActive={false}
                      dot={(p) => (p.index === merged.length - 1 && p.value != null)
                        ? <circle key={`end${c.i}`} cx={p.cx} cy={p.cy} r={4} fill={c.color} stroke={C.panel} strokeWidth={2} />
                        : null}
                      activeDot={{ r: 5, fill: c.color, stroke: C.panel, strokeWidth: 2 }}>
                      <LabelList dataKey={`c${c.i}`} content={(p) => {
                        if (p.index !== merged.length - 1 || p.value == null) return null;
                        return (
                          <text x={p.x + 9} y={p.y} dy={endLabelDy[c.i] ?? 4} fill={c.textColor} fontSize={12.5} fontWeight={600} fontFamily={F.sans}>{shortEndName(c.displayName)}</text>
                        );
                      }} />
                    </Area>
                  ))]}
                  {/* Goal targets — a subtle dashed line at each shown child's goal (the one
                      dotted reference). Only drawn when in view, so the curve is never squashed. */}
                  {shown.map((c) => (c.goal > 0 ? (
                    <ReferenceLine key={`goal${c.i}`} y={c.goal} ifOverflow="discard"
                      stroke={c.color} strokeDasharray="5 5" strokeWidth={1.25} strokeOpacity={0.6} />
                  ) : null))}
                  {/* The moment each curve reaches its goal line — a dot at the crossing.
                      Skipped when the goal is met in the final stretch (≈ age 18): there the
                      marker just crowds the curve's end label, and the endpoint already sits
                      on the goal line, so "hit at 18" is self-evident. */}
                  {hits.map((x) => (
                    <ReferenceDot key={`cross${x.i}`} x={x.age} y={x.goal} r={4} ifOverflow="discard"
                      fill={x.color} stroke={C.panel} strokeWidth={2} isFront />
                  ))}
                  {/* Goal names (at each line's left end, in the child's colour) and crossing ages are laid out
                      together in pixels, so close goals never print over each other. */}
                  <Customized component={({ xAxisMap, yAxisMap, offset }) => {
                    const xs = Object.values(xAxisMap || {})[0]?.scale, ys = Object.values(yAxisMap || {})[0]?.scale;
                    if (!xs || !ys || !offset) return null;
                    const names = layoutGoalNames(shown.filter((c) => c.goal > 0 && c.goal <= yTop).map((c) => {
                      const text = singleView ? "Goal" : `${shortEndName(c.displayName)} goal`;
                      return { i: c.i, text, fill: c.textColor, x: offset.left + 6, w: text.length * 6.8, y: ys(c.goal) };
                    }));
                    const ages = layoutMarkers(hits.map((h) => {
                      const text = `✓ age ${h.age < 1 ? "<1" : Math.round(h.age)}`;
                      return { i: h.i, text, fill: h.textColor, x: xs(h.age), y: ys(h.goal), w: text.length * 6.8 };
                    }), names);
                    return (
                      <g>
                        {names.map((n) => <text key={`n${n.i}`} x={n.x} y={n.base} fill={n.fill} fontSize={12} fontWeight={600} fontFamily={F.sans}>{n.text}</text>)}
                        {ages.map((m) => <text key={`a${m.i}`} x={m.x} y={m.base} textAnchor="middle" fill={m.fill} fontSize={12} fontWeight={600} fontFamily={F.sans}>{m.text}</text>)}
                      </g>
                    );
                  }} />
                  {bandLabels.map((b) => (
                    <ReferenceDot key={b.l} x={b.x} y={b.y} r={0} ifOverflow="hidden" isFront
                      label={{ value: b.l, position: "center", fill: C.ink, fontSize: 12, fontFamily: F.sans, fontWeight: 600 }} />
                  ))}
                </ComposedChart>
              </ResponsiveContainer></div>
              {legendBands && (
                <div className="u-college-sections-ResultCard-24">
                  <Legend color={C.steel} label="Contributed" dashed={lossView} />
                  <Legend color={shown[0]?.color || C.gold} label={lossView ? "Balance" : "Compound growth"} />
                </div>
              )}
              <div className="college-breakdown">
                {scrub == null ? "At 18:" : `At age ${Math.round(scrub)}:`}{" "}
                Contributed <strong className="u-college-sections-ResultCard-16">{fmt(heroTotal - heroInterest)}</strong> · {heroInterest >= 0 ? "Growth" : rate < 0 ? "Market loss" : "Loss after inflation"} <strong className="u-college-sections-ResultCard-17" style={{ color: heroInterest >= 0 ? C.goldInk : C.roseInk }}>{fmt(Math.abs(heroInterest))}</strong>{heroInterest > 0 ? ` (${heroShare.toFixed(0)}%)` : ""}
              </div>
              {insight && (
                <div className="no-print insight-strip u-college-sections-ResultCard-21" >
                  <span className="u-college-sections-ResultCard-22">◆</span>
                  <p className="u-college-sections-ResultCard-23">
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
  );
}
