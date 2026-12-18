import React from "react";
import { F, P_COLORS, P_DASH, P_GOLD, P_INK, P_RULE, P_SUB, P_TINT, fmt, niceTicks } from "../ui.jsx";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

export const PrintReport = React.memo(function PrintReport({ goalPct, computed, merged, qr, planUrl, totalWealth, totalPrincipal, totalInterest, rate, inflation, rr,
  realDollars, schoolType, aidPct, taxInfo, taxState, taxJoint, taxSavingYr, taxSavingLife }) {
  const sans = F.sans, mono = F.mono, serif = F.serif;
  const dateStr = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const totalGoal = computed.reduce((a, c) => a + (c.goal || 0), 0);
  const totalMonthly = computed.reduce((a, c) => a + c.effMonthly, 0);
  const totalStart = computed.reduce((a, c) => a + c.start, 0);
  const th = { textAlign: "right", fontWeight: 600, fontSize: "7.5pt", color: P_SUB, padding: "5px 6px", borderBottom: `1.5px solid ${P_INK}`, textTransform: "uppercase", letterSpacing: ".04em", whiteSpace: "nowrap" };
  const td = { textAlign: "right", padding: "6px 6px", borderBottom: `1px solid ${P_RULE}`, fontFamily: mono, fontSize: "8.5pt", whiteSpace: "nowrap" };
  const yMax = Math.max(1, ...computed.map((c) => c.end.balance));
  const ticks = niceTicks(yMax);
  const tickTop = ticks.length ? ticks[ticks.length - 1] : yMax;
  const money = (n) => fmt(n);
  const short = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}k` : `$${n}`);
  const Row = ({ k, v }) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "3.5px 0", borderBottom: `1px solid ${P_RULE}`, fontSize: "8.5pt" }}>
      <span style={{ color: P_SUB }}>{k}</span><span style={{ fontWeight: 600, textAlign: "right" }}>{v}</span>
    </div>
  );
  return (
    <div className="print-report" style={{ fontFamily: sans, color: P_INK, fontSize: "9pt", lineHeight: 1.35 }}>
      {/* header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: `2px solid ${P_INK}`, paddingBottom: 8 }}>
        <div>
          <div style={{ fontFamily: mono, fontSize: "8.5pt", fontWeight: 700, color: P_GOLD, letterSpacing: ".12em" }}>◆ FUNDLY</div>
          <div style={{ fontFamily: serif, fontSize: "21pt", fontWeight: 700, lineHeight: 1.1, marginTop: 2 }}>College Fund Plan</div>
        </div>
        <div style={{ textAlign: "right", fontSize: "8.5pt", color: P_SUB }}>Prepared {dateStr}<br />fundlysavings.com</div>
      </div>

      {/* hero */}
      <div style={{ display: "flex", alignItems: "center", gap: 22, margin: "14px 0 12px", background: P_TINT, border: `1px solid ${P_RULE}`, borderRadius: 8, padding: "12px 16px", breakInside: "avoid" }}>
        <div>
          <div style={{ fontFamily: mono, fontSize: "26pt", fontWeight: 700, lineHeight: 1 }}>{money(totalWealth)}</div>
          <div style={{ fontSize: "8pt", color: P_SUB, marginTop: 4 }}>projected {computed.length > 1 ? "combined " : ""}balance, each child at age 18 · {realDollars ? "today’s dollars" : "future dollars"}</div>
        </div>
        <div style={{ flex: 1, fontSize: "8.5pt" }}>
          <div><b style={{ fontFamily: mono }}>{money(totalPrincipal)}</b> invested · {totalInterest >= 0
            ? <><b style={{ fontFamily: mono, color: P_GOLD }}>{money(totalInterest)}</b> compound growth ({totalWealth ? Math.round((totalInterest / totalWealth) * 100) : 0}%)</>
            : <><b style={{ fontFamily: mono }}>{money(-totalInterest)}</b> {rate < 0 ? "market loss" : "loss after inflation"}</>}</div>
          {goalPct != null && (
            <div style={{ marginTop: 7 }}>
              <div style={{ display: "flex", justifyContent: "space-between", color: P_SUB, marginBottom: 3 }}>
                <span>{Math.round(goalPct)}% of the {money(totalGoal)} combined college goal{aidPct > 0 ? ` (after ~${aidPct}% aid)` : " (full sticker price)"}</span>
              </div>
              <div style={{ height: 7, background: "#e6e0d3", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min(100, goalPct)}%`, background: goalPct >= 100 ? "#1F9C7D" : P_GOLD }} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* chart */}
      <div style={{ breakInside: "avoid", marginBottom: 12 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 18px", fontSize: "8.5pt", marginBottom: 2 }}>
          {computed.map((c) => (
            <span key={c.i} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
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
      <div style={{ breakInside: "avoid", marginBottom: 12 }}>
        <div style={{ fontFamily: serif, fontSize: "11.5pt", fontWeight: 700, marginBottom: 4 }}>By child</div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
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
                  <svg width="18" height="6" style={{ marginRight: 5 }}><line x1="0" y1="3" x2="18" y2="3" stroke={P_COLORS[c.i]} strokeWidth="2.4" strokeDasharray={P_DASH[c.i]} /></svg>{c.displayName}
                </td>
                <td style={td}>{c.age}</td><td style={td}>{c.classYear}</td><td style={td}>{money(c.effMonthly)}</td><td style={td}>{c.need != null ? money(c.need) : "—"}</td>
                <td style={td}>{money(c.start)}</td><td style={td}>{money(c.end.principal)}</td><td style={td}>{money(c.end.interest)}</td>
                <td style={{ ...td, fontWeight: 700 }}>{money(c.end.balance)}</td><td style={td}>{money(c.goal)}</td>
                <td style={td}>{c.goal > 0 ? Math.round((c.end.balance / c.goal) * 100) + "%" : "—"}</td>
              </tr>
            ))}
            {computed.length > 1 && (
              <tr style={{ fontWeight: 700 }}>
                <td style={{ ...td, textAlign: "left", fontFamily: sans, borderBottom: `1.5px solid ${P_INK}` }}>Total</td>
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }} /><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }} />
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalMonthly)}</td><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(computed.reduce((a, c) => a + (c.need || 0), 0))}</td><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalStart)}</td>
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalPrincipal)}</td><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalInterest)}</td>
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalWealth)}</td><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalGoal)}</td>
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{goalPct != null ? Math.round(goalPct) + "%" : "—"}</td>
              </tr>
            )}
          </tbody>
        </table>
        {computed.length > 1 && <div style={{ fontSize: "7.5pt", color: P_SUB, marginTop: 4 }}>The total adds each child’s balance at their own age 18, so it mixes dollars from different years.</div>}
      </div>

      {/* assumptions */}
      <div style={{ breakInside: "avoid", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 26px", marginBottom: 12 }}>
        <div>
          <div style={{ fontFamily: serif, fontSize: "11.5pt", fontWeight: 700, marginBottom: 3 }}>Assumptions</div>
          <Row k="Expected annual return" v={`${rate}%`} />
          <Row k="Inflation" v={`${inflation}% (${rr.toFixed(2)}% after inflation)`} />
          <Row k="Shown in" v={realDollars ? "Today’s dollars" : "Future dollars"} />
          <Row k="College plan" v={schoolType} />
          <Row k="Expected financial aid" v={aidPct > 0 ? `${aidPct}% of cost` : "None (sticker price)"} />
        </div>
        <div>
          <div style={{ fontFamily: serif, fontSize: "11.5pt", fontWeight: 700, marginBottom: 3 }}>Notes</div>
          {taxInfo && taxState && taxSavingYr > 0 ? (
            <Row k={`${taxState} state tax benefit (${taxJoint ? "joint" : "single"})`} v={`≈ ${money(taxSavingYr)}/yr`} />
          ) : (
            <Row k={taxInfo && taxState ? `${taxState} state tax benefit` : "State tax benefit"} v={taxInfo && taxState ? (taxInfo.type === "none" ? "No state deduction" : "None at this contribution level") : "Not estimated"} />
          )}
          {taxInfo && taxState && taxSavingLife > taxSavingYr && <Row k="Over contribution years" v={`≈ ${money(taxSavingLife)}`} />}
          <Row k="Cost data" v="College Board 2026" />
          <div style={{ fontSize: "7.5pt", color: P_SUB, marginTop: 5 }}>Contributions are monthly, and growth compounds monthly at a constant rate. Goals are 4-year costs starting at age 18.</div>
        </div>
      </div>

      {/* footer */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, borderTop: `1px solid ${P_RULE}`, paddingTop: 9, breakInside: "avoid" }}>
        {qr && (
          <svg viewBox={`-2 -2 ${qr.n + 4} ${qr.n + 4}`} width={qr.n > 70 ? 120 : 92} height={qr.n > 70 ? 120 : 92} shapeRendering="crispEdges" style={{ flex: "none", background: "#fff" }}>
            <path d={qr.d} fill="#000" />
          </svg>
        )}
        <div style={{ fontSize: "7.5pt", color: P_SUB, lineHeight: 1.45 }}>
          {qr && <div style={{ color: P_INK, fontWeight: 600, fontSize: "8.5pt", marginBottom: 2 }}>Scan to open this exact plan and adjust it.</div>}
          This is a long-run estimate. It doesn’t model investment fees, market ups and downs, or financial aid beyond the percentage shown. It’s an educational tool, not financial or tax advice.
          <div style={{ marginTop: 3 }}>Made with Fundly · fundlysavings.com</div>
        </div>
      </div>
    </div>
  );
});
