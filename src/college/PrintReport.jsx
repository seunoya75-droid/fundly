import React from "react";
import { F, P_COLORS, P_DASH, P_GOLD, P_INK, P_RULE, P_SUB, P_TINT, fmt, niceTicks } from "../ui.jsx";
import { chartPeak } from "../collegeMath.js";
import { countShort, goalBasis, noGoalText, shortText, wholePct } from "./goalText.js";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

export const PrintReport = React.memo(function PrintReport({ goalPct, computed, merged, qr, totalWealth, totalPrincipal, totalInterest, rate, fee = 0, inflation, rr,
  realDollars, schoolType, aidPct, taxInfo, taxState, taxJoint, taxSavingYr, taxSavingLife }) {
  const sans = F.sans, mono = F.mono, serif = F.serif;
  const dateStr = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const totalGoal = computed.reduce((a, c) => a + (c.goal || 0), 0);
  const kidsShort = countShort(computed.map((c) => ({ balance: c.end.balance * (realDollars ? Math.pow(1 + inflation / 100, c.yrs) : 1), goal: c.goalNom })));
  const noGoal = computed.length > 1 ? computed.filter((c) => !(c.goalNom > 0)).length : 0;
  const basis = goalBasis(computed, aidPct, "full sticker price");
  const totalMonthly = computed.reduce((a, c) => a + c.effMonthly, 0);
  const totalStart = computed.reduce((a, c) => a + c.start, 0);
  const th = { textAlign: "right", fontWeight: 600, fontSize: "7.5pt", color: P_SUB, padding: "5px 6px", borderBottom: `1.5px solid ${P_INK}`, textTransform: "uppercase", letterSpacing: ".04em", whiteSpace: "nowrap" };
  const td = { textAlign: "right", padding: "6px 6px", borderBottom: `1px solid ${P_RULE}`, fontFamily: mono, fontSize: "8.5pt", whiteSpace: "nowrap" };
  const yMax = chartPeak(computed.map((c) => c.series), false);
  const ticks = niceTicks(yMax);
  const tickTop = ticks.length ? ticks[ticks.length - 1] : yMax;
  const money = (n) => fmt(n);
  const short = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}k` : `$${n}`);
  const Row = ({ k, v }) => (
    <div className="u-college-PrintReport-1" style={{ borderBottom: `1px solid ${P_RULE}` }}>
      <span style={{ color: P_SUB }}>{k}</span><span className="u-college-PrintReport-2">{v}</span>
    </div>
  );
  return (
    <div className="print-report u-college-PrintReport-3" style={{ fontFamily: sans, color: P_INK }}>
      {/* header */}
      <div className="u-college-PrintReport-4" style={{ borderBottom: `2px solid ${P_INK}` }}>
        <div>
          <div className="u-college-PrintReport-5" style={{ fontFamily: mono, color: P_GOLD }}>◆ FUNDLY</div>
          <div className="u-college-PrintReport-6" style={{ fontFamily: serif }}>College Fund Plan</div>
        </div>
        <div className="u-college-PrintReport-7" style={{ color: P_SUB }}>Prepared {dateStr}<br />fundlysavings.com</div>
      </div>

      {/* hero */}
      <div style={{ display: "flex", alignItems: "center", gap: 22, margin: "14px 0 12px", background: P_TINT, border: `1px solid ${P_RULE}`, borderRadius: 8, padding: "12px 16px", breakInside: "avoid" }}>
        <div>
          <div className="u-college-PrintReport-8" style={{ fontFamily: mono }}>{money(totalWealth)}</div>
          <div className="u-college-PrintReport-9" style={{ color: P_SUB }}>projected {computed.length > 1 ? "combined " : ""}balance, each child at age 18 · {realDollars ? "today’s dollars" : "future dollars"}</div>
        </div>
        <div className="u-college-PrintReport-10">
          <div><b style={{ fontFamily: mono }}>{money(totalPrincipal)}</b> invested · {totalInterest >= 0
            ? <><b style={{ fontFamily: mono, color: P_GOLD }}>{money(totalInterest)}</b> compound growth ({totalWealth ? Math.round((totalInterest / totalWealth) * 100) : 0}%)</>
            : <><b style={{ fontFamily: mono }}>{money(-totalInterest)}</b> {rate - fee < 0 ? "market loss" : "loss after inflation"}</>}</div>
          {goalPct != null && (
            <div className="u-college-PrintReport-11">
              <div className="u-college-PrintReport-12" style={{ color: P_SUB }}>
                <span>{wholePct(goalPct)}% of the {money(totalGoal)} combined college goal{` (${basis})`}{goalPct >= 99.9 && kidsShort ? ` · ${shortText(kidsShort)}` : ""}{noGoal ? ` · ${noGoalText(noGoal)}` : ""}</span>
              </div>
              <div className="u-college-PrintReport-13">
                <div className="u-college-PrintReport-14" style={{ width: `${Math.min(100, goalPct)}%`, background: goalPct >= 100 && !kidsShort ? "#1F9C7D" : P_GOLD }} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* chart */}
      <div className="u-college-PrintReport-15">
        <div className="u-college-PrintReport-16">
          {computed.map((c) => (
            <span key={c.i} className="u-college-PrintReport-17">
              <svg width="26" height="8"><line x1="0" y1="4" x2="26" y2="4" stroke={P_COLORS[c.i]} strokeWidth="2.4" strokeDasharray={P_DASH[c.i]} /></svg>
              <b>{c.displayName}</b> <span style={{ fontFamily: mono, color: P_SUB }}>{money(c.end.balance)}</span>
            </span>
          ))}
        </div>
        <LineChart width={700} height={230} data={merged} margin={{ top: 10, right: 14, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="#e4ded2" vertical={false} />
          <XAxis dataKey="age" type="number" domain={[0, 18]} ticks={[0, 3, 6, 9, 12, 15, 18]} tick={{ fontSize: 10, fill: P_SUB }} tickLine={false} axisLine={{ stroke: P_SUB }}
            label={{ value: "child’s age", position: "insideBottomRight", offset: -2, fontSize: 9, fill: P_SUB }} />
          <YAxis domain={[0, tickTop]} ticks={ticks} tickFormatter={short} tick={{ fontSize: 10, fill: P_SUB }} tickLine={false} axisLine={false} width={46} />
          {computed.map((c) => (
            <Line key={c.i} type="monotone" dataKey={`c${c.i}`} stroke={P_COLORS[c.i]} strokeWidth={2.4} strokeDasharray={P_DASH[c.i]} dot={false} connectNulls isAnimationActive={false} />
          ))}
        </LineChart>
      </div>

      {/* per-child table */}
      <div className="u-college-PrintReport-15">
        <div className="u-college-PrintReport-18" style={{ fontFamily: serif }}>By child</div>
        <table className="u-college-PrintReport-19">
          <thead>
            <tr>
              <th style={{ ...th, textAlign: "left" }}>Child</th><th style={th}>Age</th><th style={th}>College</th><th style={th}>Per month</th><th style={th}>To hit goal</th>
              <th style={th}>Start</th><th style={th}>Invested</th><th style={th}>Growth</th><th style={th}>At 18</th><th style={th}>Goal</th><th style={th}>% of goal</th>
            </tr>
          </thead>
          <tbody>
            {computed.map((c) => (
              <tr key={c.i}>
                <td style={{ ...td, textAlign: "left", fontFamily: sans, fontWeight: 600 }}>
                  <svg width="18" height="6" className="u-college-PrintReport-20"><line x1="0" y1="3" x2="18" y2="3" stroke={P_COLORS[c.i]} strokeWidth="2.4" strokeDasharray={P_DASH[c.i]} /></svg>{c.displayName}
                </td>
                <td style={td}>{c.age}</td><td style={td}>{c.classYear}</td><td style={td}>{money(c.effMonthly)}</td><td style={td}>{c.need != null ? money(c.need) : "—"}</td>
                <td style={td}>{money(c.start)}</td><td style={td}>{money(c.end.principal)}</td><td style={td}>{money(c.end.interest)}</td>
                <td style={{ ...td, fontWeight: 700 }}>{money(c.end.balance)}</td><td style={td}>{money(c.goal)}</td>
                <td style={td}>{c.goal > 0 ? wholePct((c.end.balance / c.goal) * 100) + "%" : "—"}</td>
              </tr>
            ))}
            {computed.length > 1 && (
              <tr className="u-college-PrintReport-21">
                <td style={{ ...td, textAlign: "left", fontFamily: sans, borderBottom: `1.5px solid ${P_INK}` }}>Total</td>
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }} /><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }} />
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalMonthly)}</td><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(computed.reduce((a, c) => a + (c.need || 0), 0))}</td><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalStart)}</td>
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalPrincipal)}</td><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalInterest)}</td>
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalWealth)}</td><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalGoal)}</td>
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{goalPct != null ? wholePct(goalPct) + "%" : "—"}</td>
              </tr>
            )}
          </tbody>
        </table>
        {computed.length > 1 && <div className="u-college-PrintReport-22" style={{ color: P_SUB }}>The total adds each child’s balance at their own age 18, so it mixes dollars from different years.</div>}
      </div>

      {/* assumptions */}
      <div className="u-college-PrintReport-23">
        <div>
          <div className="u-college-PrintReport-24" style={{ fontFamily: serif }}>Assumptions</div>
          <Row k="Expected annual return" v={`${rate}%${fee > 0 ? ` (−${fee}% fees)` : ""}`} />
          <Row k="Inflation" v={`${inflation}% (${rr.toFixed(2)}% after inflation)`} />
          <Row k="Shown in" v={realDollars ? "Today’s dollars" : "Future dollars"} />
          <Row k="College plan" v={schoolType} />
          <Row k="Expected financial aid" v={aidPct > 0 ? `${aidPct}% of cost` : "None (sticker price)"} />
        </div>
        <div>
          <div className="u-college-PrintReport-24" style={{ fontFamily: serif }}>Notes</div>
          {taxInfo && taxState && taxSavingYr > 0 ? (
            <Row k={`${taxState} state tax benefit (${taxJoint ? "joint" : "single"})`} v={`≈ ${money(taxSavingYr)}/yr`} />
          ) : (
            <Row k={taxInfo && taxState ? `${taxState} state tax benefit` : "State tax benefit"} v={taxInfo && taxState ? (taxInfo.type === "none" ? "No state deduction" : "None at this contribution level") : "Not estimated"} />
          )}
          {taxInfo && taxState && taxSavingLife > taxSavingYr && <Row k="Over contribution years" v={`≈ ${money(taxSavingLife)}`} />}
          <Row k="Cost data" v="College Board 2026" />
          <div className="u-college-PrintReport-25" style={{ color: P_SUB }}>Contributions are monthly, and growth builds to the annual return you entered. Goals are 4-year costs starting at age 18, except goals you typed.</div>
        </div>
      </div>

      {/* footer */}
      <div className="u-college-PrintReport-26" style={{ borderTop: `1px solid ${P_RULE}` }}>
        {qr && (
          <svg viewBox={`-2 -2 ${qr.n + 4} ${qr.n + 4}`} width={qr.n > 70 ? 120 : 92} height={qr.n > 70 ? 120 : 92} shapeRendering="crispEdges" className="u-college-PrintReport-27">
            <path d={qr.d} fill="#000" />
          </svg>
        )}
        <div className="u-college-PrintReport-28" style={{ color: P_SUB }}>
          {qr && <div className="u-college-PrintReport-29" style={{ color: P_INK }}>Scan to open this exact plan and adjust it.</div>}
          This is a long-run estimate. It doesn’t model {fee > 0 ? "market ups and downs" : "investment fees, market ups and downs"}, or financial aid beyond the percentage shown. It’s an educational tool, not financial or tax advice.
          <div className="u-college-PrintReport-30">Made with Fundly · fundlysavings.com</div>
        </div>
      </div>
    </div>
  );
});
