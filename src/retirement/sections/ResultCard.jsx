import { useState } from "react";
import { ExamplePlanNote } from "../../ExamplePlanNote.jsx";
import { C, ChartTabs, F, HeroContext, Legend, fmt, fmtK, gridProps, END_LABEL_MARGIN, scrollBehavior } from "../../ui.jsx";
import { BAR_PCT, TIERS_TXT } from "../constants.js";
import { Collapse, MTip, RTip, Stat } from "../parts.jsx";
import { ODDS_BAR } from "../../retireEngine.js";
import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip } from "recharts";

export function ResultCard({ accBreakdown, breakdownAge, age0, atToday, avgTax, bandLabels, bucket, chartData, chartKeys, chartSummary, crashLabel, crashRes, crashTest, dfl, dies, earnColor, eff, fr, ft, fundedPct, fyRow, hasB, hasI, heroContext, heroValue, incomeData, insight, isExampleNumbers, lensSpend, liveText, matchRate, mcData, mcLabels = [], mcSims, mcStale, mcSummary, n, nm, outflow, overflowYr, own, people, real, res, retLine, retYear, retired, saveRate, savedYr, scrubCur, scrubMax, scrubMin, scrubReadout, scrubRow, scrubValueText, setCrashTest, setOpen, setPl, setScrub, setView, solversPending, succ, succLabel, sustain, taxJump, taxLater, theme, untilDetail, verdict, verdictFill, view, viewTabs, workingNow, xAxis, yAxis }) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  // Every band names itself on the chart, so Savings has no legend (unless no band is wide enough to take a label inside): a band wide enough takes a label inside it (bandLabels);
  // one too thin to hold text is named at the right end of its line, as the college chart names its children.
  const labelled = new Set(bandLabels.map((b) => b.l));
  const lastRow = chartData[chartData.length - 1];
  const endLabels = (() => {
    if (view !== "balance" || !lastRow || !bandLabels.length) return [];
    const out = []; let base = 0;
    [["X", "Taxable", bucket.X, hasB.X], ["R", "Roth", bucket.R, hasB.R], ["P", "Pre-tax", bucket.P, hasB.P]].forEach(([k, l, c, has]) => {
      const v = lastRow[k] || 0;
      if (has && !labelled.has(l)) out.push({ l, c, x: lastRow.age, y: base + v / 2 });
      base += v;
    });
    // Thin bands sharing the right end would print on top of each other, so stack them 13px apart.
    out.forEach((e, i) => { e.dy = 4 - i * 13; });
    return out;
  })();
  // If nothing at all could be labelled inside the chart (savings run out early), the legend comes back to name the lines.
  const legendEmpty = view === "balance" && bandLabels.length > 0;
  const chartSub = view === "balance"
    ? "At a steady average return. Hover or drag to inspect any age."
    : view === "income"
      ? "Where your retirement paycheck comes from each year — bars should reach the dashed outflow line."
      : view === "taxes"
        ? "Estimated federal and state taxes each year once you retire."
        : `${mcSims} markets with good and bad years. Typical can differ from Savings because their order matters.`;
  return (
    <div id="results" className="panel-card u-retirement-sections-ResultCard-1" style={{ scrollMarginTop: 70 }}>
              <div className="u-retirement-sections-ResultCard-2">
                {isExampleNumbers && <ExamplePlanNote wrapClass="u-retirement-sections-ResultCard-3" pillClass="u-retirement-sections-ResultCard-4" shortClass="u-retirement-sections-ResultCard-5" />}
                <span className="u-retirement-sections-ResultCard-6">{fmt(scrubRow ? scrubRow.P + scrubRow.R + scrubRow.X : heroValue)}</span>
                <HeroContext>
                  {heroContext}
                  {scrubRow && (
                    <>
                      <span className="scrub-badge">Inspecting age {scrubRow.age}</span>{" "}
                      <button type="button" className="tap-inline scrub-reset" onClick={() => setScrub(null)}>Reset</button>
                    </>
                  )}
                </HeroContext>
                <div className="u-retirement-sections-ResultCard-7" style={{ opacity: mcStale && res.ok ? 0.6 : 1 }}>
                  <span className="u-retirement-sections-ResultCard-8" style={{ color: verdict.color }}>{verdict.kind === "ok" ? "✓ " : verdict.kind === "warn" ? "≈ " : "! "}{verdict.label}.</span> {verdict.detail}
                </div>
                {eff.stress && n === 2 && (
                  <div role="note" className="u-retirement-sections-ResultCard-9">
                    <div className="u-retirement-sections-ResultCard-10">
                      <strong>Surviving-spouse test is on:</strong> {dies(eff.stress.who)} at age {eff.stress.age}{eff.stress.who !== 0 ? ` (${own} age ${eff.stress.age + people[0].age - people[eff.stress.who].age})` : ""} (single filer, larger SS check, {Math.round(eff.survivorSpend)}% spending, {eff.basisStepUp === "community" ? "100% community-property basis step-up" : eff.basisStepUp === "none" ? "no basis step-up" : "common-law basis step-up"}{eff.pensionSurv > 0 ? `, ${eff.pensionSurv}% deceased’s pension` : ", deceased’s pension stops"}).
                    </div>
                    <button className="tap-inline u-retirement-sections-ResultCard-11" onClick={() => setPl({ stress: null })} >Turn off</button>
                  </div>
                )}
                {/* The progress bar directly follows the result status; metrics sit below it. */}
                <div className="u-retirement-sections-ResultCard-12">
                  <div className="u-retirement-sections-ResultCard-13">
                    <span><span className="hide-narrow">Chance money lasts</span><span className="show-narrow">Chance it lasts</span> <strong className="u-retirement-sections-ResultCard-14" style={{ color: verdict.color }}>{succLabel}</strong> · target {BAR_PCT}%+{mcStale && succ != null ? <span className="u-retirement-sections-ResultCard-27"> · updating…</span> : null}</span>
                  </div>
                  <div className="u-retirement-sections-ResultCard-16" style={{ opacity: mcStale ? 0.6 : 1 }}
                    role="img" aria-label={succ == null ? "Chance money lasts: checking" : `Chance money lasts ${succLabel}; ${BAR_PCT}% or higher is on track.`}>
                    <div className="u-retirement-sections-ResultCard-17">
                      <div className="u-retirement-sections-ResultCard-18" style={{ width: `${succ == null ? 0 : Math.min(100, succ * 100)}%`, background: verdictFill }} />
                    </div>
                    <span aria-hidden="true" className="u-retirement-sections-ResultCard-19" style={{ left: `${BAR_PCT}%` }} />
                  </div>
                </div>
              </div>

              <p id="retire-chart-summary" className="sr-only">{chartSummary}</p>
              <div className="sr-only" aria-live="polite">{liveText}</div>
              <ChartTabs ariaLabel="Chart view" value={view} onChange={setView}
                options={viewTabs.map((t) => ({ value: t.v, label: t.l }))}
                right={(
                  <details className="no-print how-to-read chart-how">
                    <summary><span aria-hidden="true">ⓘ</span> How to read this</summary>
                    <div className="chart-how-body">
                      <p>At a steady return, your plan supports <strong className="u-Retirement-23">{fmt(lensSpend(sustain))}/yr</strong> in lifestyle spending {fundedPct != null && ` (${fundedPct}% of your target)`}. Real markets don’t grow in a straight line, and a drop right around the year you retire hurts much more than one later because you’re pulling money out while balances are down. We also run your plan across {mcSims} simulated markets. The score is an estimate, so don’t worry about differences of a few points. Planners aim for {BAR_PCT}%+ instead of 100%, since small spending adjustments usually cover the worst 15%.</p>
                      <p>Lifestyle spending is after tax, separate from healthcare (including Medicare’s income-related surcharges, or IRMAA), and shown {real ? "in today’s dollars" : `in ${retYear} dollars`}. {TIERS_TXT}</p>
                      <p>We index 2027 tax and Social Security rules for inflation where the law does, estimate state tax from your state’s brackets and main retirement rules (or one flat rate if none is chosen), and leave out long-term-care costs.</p>
                    </div>
                  </details>
                )} />
              <div className="no-print chart-sub">
                <span>{chartSub}</span>
                {view === "odds" && retired && (
                  <button type="button" className="tap-ctrl crash-btn" aria-pressed={crashTest} onClick={() => setCrashTest((v) => !v)}>
                    {crashTest ? `✓ ${crashLabel}` : `Test ${crashLabel}`}
                  </button>
                )}
              </div>
              <div className="chart-wrap" tabIndex={0} role="slider"
                aria-label="Retirement projection by age. Use the arrow keys to step through ages."
                aria-describedby="retire-chart-summary" aria-valuemin={scrubMin} aria-valuemax={scrubMax}
                aria-valuenow={scrubCur} aria-valuetext={scrubValueText}
                onKeyDown={chartKeys} onBlur={() => setScrub(null)}
                style={view === "odds" && mcStale ? { opacity: 0.5, transition: "opacity .2s" } : undefined}>
                <ResponsiveContainer width="100%" height="100%">
                  {view === "balance" ? (
                    <ComposedChart data={chartData} margin={{ top: 14, right: endLabels.length ? END_LABEL_MARGIN : 16, bottom: 6, left: 0 }}
                      onMouseMove={(st) => setScrub(st && st.activeLabel != null ? Number(st.activeLabel) : null)} onMouseLeave={() => setScrub(null)}
                      onTouchStart={(st) => setScrub(st && st.activeLabel != null ? Number(st.activeLabel) : null)}
                      onTouchMove={(st) => setScrub(st && st.activeLabel != null ? Number(st.activeLabel) : null)} onTouchEnd={() => setScrub(null)}>
                      <defs>
                        <linearGradient id="retX" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={bucket.X} stopOpacity={theme === "dark" ? 0.30 : 0.28} />
                          <stop offset="100%" stopColor={bucket.X} stopOpacity={0.08} />
                        </linearGradient>
                        <linearGradient id="retR" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={bucket.R} stopOpacity={theme === "dark" ? 0.25 : 0.28} />
                          <stop offset="100%" stopColor={bucket.R} stopOpacity={0.07} />
                        </linearGradient>
                        <linearGradient id="retP" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={bucket.P} stopOpacity={theme === "dark" ? 0.26 : 0.30} />
                          <stop offset="100%" stopColor={bucket.P} stopOpacity={0.08} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid {...gridProps()} />
                      {xAxis}{yAxis}
                      <Tooltip content={<RTip total="Total" couple={n === 2} />} cursor={{ stroke: C.ink, strokeWidth: 1, strokeDasharray: "3 4", strokeOpacity: 0.35 }} />
                      {hasB.X && <Area type="monotone" dataKey="X" name="Taxable" stackId="a" stroke={bucket.X} strokeWidth={2} fill="url(#retX)" isAnimationActive={false} dot={false} activeDot={{ r: 4, fill: bucket.X, stroke: C.panel, strokeWidth: 2 }} />}
                      {hasB.R && <Area type="monotone" dataKey="R" name="Roth" stackId="a" stroke={bucket.R} strokeWidth={2} fill="url(#retR)" isAnimationActive={false} dot={false} activeDot={{ r: 4, fill: bucket.R, stroke: C.panel, strokeWidth: 2 }} />}
                      {hasB.P && <Area type="monotone" dataKey="P" name="Pre-tax" stackId="a" stroke={bucket.P} strokeWidth={2} fill="url(#retP)" isAnimationActive={false} dot={false} activeDot={{ r: 5, fill: bucket.P, stroke: C.panel, strokeWidth: 2 }} />}
                      {retLine}
                      {endLabels.map((e) => (
                        <ReferenceDot key={`end${e.l}`} x={e.x} y={e.y} r={0} ifOverflow="visible" isFront
                          label={(props) => { const vb = props.viewBox || {}; return <text x={(vb.x ?? 0) + 8} y={vb.y ?? 0} dy={e.dy} fill={C.ink} fontSize={12} fontWeight={600} fontFamily={F.sans}>{e.l}</text>; }} />
                      ))}
                      {bandLabels.map((b) => (
                        <ReferenceDot key={b.l} x={b.x} y={b.y} r={0} ifOverflow="hidden" isFront
                          label={{ value: b.l, position: "center", fill: C.ink, fontSize: 12, fontFamily: F.sans, fontWeight: 600 }} />
                      ))}
                    </ComposedChart>
                  ) : view === "income" ? (
                    <ComposedChart data={incomeData} margin={{ top: 14, right: 16, bottom: 6, left: 0 }} barCategoryGap="20%">
                      <CartesianGrid {...gridProps()} />
                      {xAxis}{yAxis}
                      <Tooltip content={<RTip total="Total income" outflowKey="line" couple={n === 2} />} cursor={{ fill: C.ink, fillOpacity: 0.05 }} />
                      {hasI.ss && <Bar dataKey="ss" name="Social Security" stackId="i" fill={C.palette[0]} isAnimationActive={false} />}
                      {hasI.pension && <Bar dataKey="pension" name="Pension" stackId="i" fill={C.palette[2]} isAnimationActive={false} />}
                      {hasI.earn && <Bar dataKey="earn" name="Earnings" stackId="i" fill={earnColor} isAnimationActive={false} />}
                      {hasI.wP && <Bar dataKey="wP" name="Pre-tax savings" stackId="i" fill={C.palette[3]} isAnimationActive={false} />}
                      {hasI.wR && <Bar dataKey="wR" name="Roth savings" stackId="i" fill={C.palette[1]} isAnimationActive={false} />}
                      {hasI.wX && <Bar dataKey="wX" name="Taxable savings" stackId="i" fill={C.steel} isAnimationActive={false} />}
                      {hasI.gap && <Bar dataKey="gap" name="Unfunded gap" stackId="i" fill={C.rose} isAnimationActive={false} />}
                      <Line type="monotone" dataKey="line" name="_need" stroke={C.ink} strokeWidth={1.5} strokeOpacity={0.85} strokeDasharray="5 4" dot={false} activeDot={false} isAnimationActive={false} />
                    </ComposedChart>
                  ) : view === "taxes" ? (
                    <ComposedChart data={incomeData} margin={{ top: 14, right: 16, bottom: 6, left: 0 }} barCategoryGap="20%">
                      <CartesianGrid {...gridProps()} />
                      {xAxis}{yAxis}
                      <Tooltip content={<RTip total="Total tax" couple={n === 2} />} cursor={{ fill: C.ink, fillOpacity: 0.05 }} />
                      {hasI.fed && <Bar dataKey="fed" name="Federal" stackId="t" fill={C.palette[3]} isAnimationActive={false} />}
                      {hasI.state && <Bar dataKey="state" name="State" stackId="t" fill={C.palette[0]} isAnimationActive={false} />}
                      {hasI.pen && <Bar dataKey="pen" name="10% early penalty" stackId="t" fill={C.rose} isAnimationActive={false} />}
                      {taxJump && incomeData.some((d) => d.age === taxJump.age) && <ReferenceLine x={taxJump.age} stroke={C.sub} strokeDasharray="3 3" strokeOpacity={0.8}
                        label={{ value: "tax jumps", position: "insideTopLeft", fill: C.sub, fontSize: 12, fontFamily: F.sans }} />}
                    </ComposedChart>
                  ) : (
                    <ComposedChart data={mcData} margin={{ top: 14, right: 16, bottom: 6, left: 0 }}
                      onTouchStart={(st) => setScrub(st && st.activeLabel != null ? Number(st.activeLabel) : null)}
                      onTouchMove={(st) => setScrub(st && st.activeLabel != null ? Number(st.activeLabel) : null)} onTouchEnd={() => setScrub(null)}>
                      <CartesianGrid {...gridProps()} />
                      {xAxis}{yAxis}
                      <Tooltip content={<MTip couple={n === 2} crashLabel={crashTest && crashRes ? crashLabel : null} />} cursor={{ stroke: C.ink, strokeWidth: 1, strokeDasharray: "3 4", strokeOpacity: 0.35 }} />
                      <Area type="monotone" dataKey="base" name="_base" stackId="m" stroke="none" fill="none" isAnimationActive={false} dot={false} activeDot={false} />
                      <Area type="monotone" dataKey="lo" name="_lo" stackId="m" stroke="none" fill={C.palette[3]} fillOpacity={0.22} isAnimationActive={false} dot={false} activeDot={false} />
                      <Area type="monotone" dataKey="hi" name="_hi" stackId="m" stroke="none" fill={C.palette[3]} fillOpacity={0.11} isAnimationActive={false} dot={false} activeDot={false} />
                      <Line type="monotone" dataKey="base" name="_weak" stroke={C.palette[3]} strokeWidth={1.5} strokeDasharray="4 4" strokeOpacity={0.7} dot={false} activeDot={{ r: 4, fill: C.palette[3], stroke: C.panel, strokeWidth: 2 }} isAnimationActive={false} />
                      <Line type="monotone" dataKey="p50" name="Typical (middle)" stroke={C.palette[3]} strokeWidth={2} dot={false} activeDot={{ r: 5, fill: C.palette[3], stroke: C.panel, strokeWidth: 2 }} isAnimationActive={false} />
                      {crashTest && crashRes && (
                        <Line type="monotone" dataKey="crash" name={crashLabel} stroke={C.rose} strokeWidth={2.25} strokeDasharray="6 3" dot={false} activeDot={{ r: 5, fill: C.rose, stroke: C.panel, strokeWidth: 2 }} isAnimationActive={false} />
                      )}
                      {retLine}
                      {mcLabels.map((b) => (
                        <ReferenceDot key={b.l} x={b.x} y={b.y} r={0} ifOverflow="hidden" isFront
                          label={{ value: b.l, position: b.l === "Typical" ? "top" : "center", offset: b.l === "Typical" ? 8 : 0, fill: C.ink, fontSize: 12, fontFamily: F.sans, fontWeight: 600 }} />
                      ))}
                    </ComposedChart>
                  )}
                </ResponsiveContainer>
              </div>
              {scrubReadout && (
                <div className="no-print scrub-readout" role="status">
                  <span>{scrubReadout}</span>
                  <button type="button" className="tap-inline scrub-reset" onClick={() => setScrub(null)}>Reset</button>
                </div>
              )}

              <div className="u-retirement-sections-ResultCard-26" style={legendEmpty ? { display: "none" } : undefined}>
                {view === "balance" && <>{hasB.P && <Legend color={bucket.P} label="Pre-tax" />}{hasB.R && <Legend color={bucket.R} label="Roth" />}{hasB.X && <Legend color={bucket.X} label="Taxable" />}</>}
                {view === "income" && <>{hasI.ss && <Legend color={C.palette[0]} label="Social Security" />}{hasI.pension && <Legend color={C.palette[2]} label="Pension" />}{hasI.earn && <Legend color={earnColor} label="Earnings" />}{hasI.wP && <Legend color={C.palette[3]} label="Pre-tax savings" />}{hasI.wR && <Legend color={C.palette[1]} label="Roth savings" />}{hasI.wX && <Legend color={C.steel} label="Taxable savings" />}<Legend color={C.ink} label="Total outflow (lifestyle + healthcare + tax)" dashed />{hasI.gap && <Legend color={C.rose} label="Unfunded gap" />}</>}
                {view === "taxes" && <>{hasI.fed && <Legend color={C.palette[3]} label="Federal" />}{hasI.state && <Legend color={C.palette[0]} label="State" />}{hasI.pen && <Legend color={C.rose} label="10% penalty" />}{!hasI.fed && !hasI.state && !hasI.pen && <span className="u-retirement-sections-ResultCard-27">No tax in any retired year.</span>}</>}
                {view === "odds" && <>
                  <Legend color={C.palette[3]} label="Typical (middle)" />
                  <Legend color={C.palette[3]} label={`Lucky–unlucky range (${mcSims} markets)`} soft />
                  <Legend color={C.palette[3]} label="Unlucky (bottom 10%)" dashed />
                  {crashTest && crashRes && <Legend color={C.rose} label={crashLabel} dashed />}
                </>}
              </div>
              {view === "balance" && accBreakdown && (
                <div className="ret-breakdown">
                  <span>{breakdownAge != null ? `At age ${breakdownAge}:` : "At retirement:"}</span>{" "}
                  {accBreakdown.start > 0.5 && <>Started with <strong className="ret-breakdown-num">{fmt(accBreakdown.start)}</strong> · </>}
                  {accBreakdown.growth >= 0
                    ? <>Growth <strong className="ret-breakdown-num" style={{ color: C.goldInk }}>{fmt(accBreakdown.growth)}</strong>{accBreakdown.share >= 1 ? ` (${Math.round(accBreakdown.share)}%)` : ""}</>
                    : <>{(eff.rAcc - (eff.fee || 0)) < 0 ? (eff.rAcc < 0 ? "Market loss" : "Loss after fees") : "Loss after inflation"} <strong className="ret-breakdown-num" style={{ color: C.roseInk }}>{fmt(-accBreakdown.growth)}</strong></>}
                  {(accBreakdown.youSaved > 0.5 || accBreakdown.empMatch > 0.5) && (
                    <>{" "}<button type="button" className="tap-inline ret-breakdown-toggle" aria-expanded={showBreakdown} aria-controls={showBreakdown ? "ret-breakdown-more" : undefined} onClick={() => setShowBreakdown((v) => !v)}>{showBreakdown ? "Hide what you added" : "What you added"}</button></>
                  )}
                  <Collapse open={showBreakdown && (accBreakdown.youSaved > 0.5 || accBreakdown.empMatch > 0.5)} id="ret-breakdown-more">
                    <ul className="ret-breakdown-list" aria-label="What you added">
                      {accBreakdown.youSaved > 0.5 && <li><span>You saved</span><strong className="ret-breakdown-num">{fmt(accBreakdown.youSaved)}</strong></li>}
                      {accBreakdown.empMatch > 0.5 && <li><span>Employer match</span><strong className="ret-breakdown-num" style={{ color: C.jadeInk }}>{fmt(accBreakdown.empMatch)}</strong></li>}
                    </ul>
                  </Collapse>
                </div>
              )}
              {view === "income" && incomeData.some((d) => d.surplus > 1) && <div className="u-retirement-sections-ResultCard-28">Required withdrawals from pre-tax accounts can be larger than what you spend. The extra is taxed and reinvested in a taxable account.</div>}
              {view === "odds" && mcSummary && (
                <div className="u-retirement-sections-ResultCard-28">
                  {mcSummary.weakDepletedAge != null
                    ? <>In a typical market, <strong style={{ color: C.ink }}>{fmt(mcSummary.typicalEnd)}</strong> is left at age {mcSummary.endAge}; an unlucky downturn (bottom 10%) runs out around <strong style={{ color: C.ink }}>age {mcSummary.weakDepletedAge}</strong>.</>
                    : <>In a typical market, <strong style={{ color: C.ink }}>{fmt(mcSummary.typicalEnd)}</strong> is left at age {mcSummary.endAge}; even an unlucky downturn (bottom 10%) still leaves <strong style={{ color: C.ink }}>{fmt(mcSummary.weakEnd)}</strong>.</>}
                </div>
              )}
              {view === "odds" && crashTest && crashRes && (
                <div role="status" className="crash-note">
                  {crashRes.ok
                    ? <>With a <strong>−25% crash</strong> {atToday ? "this year" : `at age ${fr.age}`}: your plan still lasts {untilDetail}, ending with <strong>{fmt(crashRes.endTotal * dfl(res.T))}</strong>.</>
                    : <>With a <strong>−25% crash</strong> {atToday ? "this year" : `at age ${fr.age}`}: savings run out around <strong>age {age0 + crashRes.depletedT}</strong> — showing how an early drop hurts when you’re withdrawing.</>}
                </div>
              )}
              {n === 2 && (view === "balance" || view === "odds" || view === "income" || view === "taxes") && <div className="u-retirement-sections-ResultCard-29">Ages shown are {own === "your" ? "yours" : own} ({nm(1)} is {Math.abs(people[1].age - people[0].age) === 0 ? "the same age" : `${Math.abs(people[1].age - people[0].age)} year${Math.abs(people[1].age - people[0].age) === 1 ? "" : "s"} ${people[1].age < people[0].age ? "younger" : "older"}`}).</div>}
              {view === "taxes" && taxJump && <div className="u-retirement-sections-ResultCard-28">Tax rises at {n === 2 ? `${own} age` : "age"} {taxJump.age}, from {fmt(taxJump.from)} to {fmt(taxJump.to)} a year: {taxJump.why}.</div>}
              {overflowYr > 1 && <div className="u-retirement-sections-ResultCard-30">{fmt(overflowYr)}/yr of your saving is over a contribution limit or the Roth IRA income limit, so it goes to a taxable account instead.</div>}
              {retired && (
                <div className="stat-row stat-strip" >
                  {workingNow ? (
                    <>
                      <Stat label={matchRate > 0 ? "Total saving" : "Saving now"} value={`${fmt(savedYr / 12)}/mo`} color={C.ink}
                        sub={saveRate != null ? (matchRate > 0 ? `${saveRate.toFixed(0)}% of pay · incl. ${matchRate.toFixed(0)}% match` : `${saveRate.toFixed(0)}% of pay`) : undefined} />
                      <Stat label="Total outflow" value={`${fmt(outflow)}/yr`} color={C.ink}
                        sub={`incl. ${fmtK((fyRow?.health || 0) * dfl(ft))} healthcare + ${fmtK((fyRow?.tax || 0) * dfl(ft))} tax${n === 2 && ft > fr.t ? ", once both retire" : ""}`}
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
                        sub={`incl. ${fmtK((fyRow?.health || 0) * dfl(ft))} healthcare + ${fmtK((fyRow?.tax || 0) * dfl(ft))} tax`}
                        title={`${fmt((fyRow?.spendOnly || 0) * dfl(ft))} lifestyle + ${fmt((fyRow?.health || 0) * dfl(ft))} healthcare + ${fmt((fyRow?.tax || 0) * dfl(ft))} tax this year`} />
                    </>
                  )}
                </div>
              )}
              {insight && (
                <div className={"no-print insight-strip u-retirement-sections-ResultCard-22" + ((!res.ok || (succ != null && succ < ODDS_BAR)) ? "" : " insight-quiet")} >
                  <span className="u-retirement-sections-ResultCard-23" aria-hidden="true">◆</span>
                  <p className="u-retirement-sections-ResultCard-24">{insight}</p>
                  {(!res.ok || (succ != null && succ < ODDS_BAR)) && !solversPending && (
                    <button className="tap u-retirement-sections-ResultCard-25" onClick={() => { setOpen((o) => ({ ...o, whatif: true })); requestAnimationFrame(() => document.getElementById("whatif")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" })); }}
                      >See options</button>
                  )}
                </div>
              )}
            </div>
  );
}
