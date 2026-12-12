import React from "react";
import { ComposedChart, Area, XAxis, YAxis, CartesianGrid } from "recharts";
import { F, fmt, niceTicks, P_INK, P_SUB, P_RULE, P_GOLD, P_TINT, P_COLORS } from "./ui.jsx";

// One-page printable retirement plan. Fixed colors (independent of the on-screen theme) and fixed pixel
// chart sizes (no ResponsiveContainer), like the college report.
const money = (n) => fmt(n);
const short = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}k` : `$${Math.round(n)}`);

export default React.memo(function RetirementPrint({ rep }) {
  const { people, hh, hero, verdict, funded, chart, years, assume, notes, qr, real } = rep;
  const sans = F.sans, mono = F.mono, serif = F.serif;
  const dateStr = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const th = { textAlign: "right", fontWeight: 600, fontSize: "7.5pt", color: P_SUB, padding: "5px 6px", borderBottom: `1.5px solid ${P_INK}`, textTransform: "uppercase", letterSpacing: ".04em", whiteSpace: "nowrap" };
  const td = { textAlign: "right", padding: "3px 6px", borderBottom: `1px solid ${P_RULE}`, fontFamily: mono, fontSize: "8.5pt", whiteSpace: "nowrap" };
  const Row = ({ k, v }) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "3.5px 0", borderBottom: `1px solid ${P_RULE}`, fontSize: "8.5pt" }}>
      <span style={{ color: P_SUB }}>{k}</span><span style={{ fontWeight: 600, textAlign: "right" }}>{v}</span>
    </div>
  );
  const yMax = Math.max(1, ...chart.map((d) => d.P + d.R + d.X));
  const ticks = niceTicks(yMax);
  const tickTop = ticks.length ? ticks[ticks.length - 1] : yMax;
  const vcol = verdict.kind === "ok" ? "#157D63" : verdict.kind === "warn" ? "#A84900" : "#B53F51";
  return (
    <div className="print-report" style={{ fontFamily: sans, color: P_INK, fontSize: "9pt", lineHeight: 1.35 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: `2px solid ${P_INK}`, paddingBottom: 8 }}>
        <div>
          <div style={{ fontFamily: mono, fontSize: "8.5pt", fontWeight: 700, color: P_GOLD, letterSpacing: ".12em" }}>◆ FUNDLY</div>
          <div style={{ fontFamily: serif, fontSize: "21pt", fontWeight: 700, lineHeight: 1.1, marginTop: 2 }}>Retirement Plan</div>
        </div>
        <div style={{ textAlign: "right", fontSize: "8.5pt", color: P_SUB }}>Prepared {dateStr}<br />fundlysavings.com</div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 22, margin: "12px 0 10px", background: P_TINT, border: `1px solid ${P_RULE}`, borderRadius: 8, padding: "12px 16px", breakInside: "avoid" }}>
        <div>
          <div style={{ fontFamily: mono, fontSize: "26pt", fontWeight: 700, lineHeight: 1 }}>{money(hero.value)}</div>
          <div style={{ fontSize: "8pt", color: P_SUB, marginTop: 4 }}>{hero.label || "projected savings at retirement"} ({hero.context}) · {real ? "today’s dollars" : "future dollars"}</div>
        </div>
        <div style={{ flex: 1, fontSize: "8.5pt" }}>
          <div style={{ fontWeight: 700, color: vcol }}>{verdict.label}</div>
          <div style={{ marginTop: 2 }}>{verdict.detail}</div>
          <div style={{ marginTop: 7 }}>
            <div style={{ display: "flex", justifyContent: "space-between", color: P_SUB, marginBottom: 3 }}>
              <span>{funded.odds != null ? `Chance money lasts: ${funded.oddsLabel} of ${funded.sims} markets (85%+ = on track) · steady return ${Math.round(funded.pct)}% of target` : `Steady return: ${money(funded.supports)}/yr lifestyle vs. ${money(funded.target)} target (${Math.round(funded.pct)}%)`}</span>
            </div>
            <div style={{ position: "relative", height: 7, background: "#e6e0d3", borderRadius: 4, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${Math.min(100, funded.odds != null ? funded.odds * 100 : funded.pct)}%`, background: verdict.kind === "ok" ? "#1F9C7D" : verdict.kind === "warn" ? "#C45A0A" : "#B53F51" }} />
              {funded.odds != null && <div style={{ position: "absolute", left: `${funded.bar * 100}%`, top: 0, bottom: 0, width: 1.5, background: P_INK }} />}
            </div>
          </div>
        </div>
      </div>

      {funded.way ? <div style={{ fontSize: "8.5pt", fontWeight: 600, margin: "-6px 0 8px" }}>{funded.way}</div> : null}

      <div style={{ breakInside: "avoid", marginBottom: 12 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 18px", fontSize: "8.5pt", marginBottom: 2 }}>
          {[["Pre-tax", P_COLORS[3]], ["Roth", P_COLORS[1]], ["Taxable", "#8a8f98"]].map(([l, c]) => (
            <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 10, height: 10, background: c, borderRadius: 2 }} />{l}
            </span>
          ))}
          <span style={{ color: P_SUB }}>Account balances by {hh === 2 ? (people[0].name === "You" ? "your age" : `${people[0].name}’s age`) : "age"} ({hero.label === "savings today" ? "already retired" : hero.label === "savings at plan end" ? "working through the plan" : `retirement at ${hero.retAge}`}).</span>
        </div>
        <ComposedChart width={700} height={122} data={chart} margin={{ top: 10, right: 14, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="#e4ded2" vertical={false} />
          <XAxis dataKey="age" type="number" domain={["dataMin", "dataMax"]} tick={{ fontSize: 10, fill: P_SUB }} tickLine={false} axisLine={{ stroke: P_SUB }} />
          <YAxis domain={[0, tickTop]} ticks={ticks} tickFormatter={short} tick={{ fontSize: 10, fill: P_SUB }} tickLine={false} axisLine={false} width={46} />
          <Area type="monotone" dataKey="P" stackId="a" stroke={P_COLORS[3]} fill={P_COLORS[3]} fillOpacity={0.35} isAnimationActive={false} dot={false} />
          <Area type="monotone" dataKey="R" stackId="a" stroke={P_COLORS[1]} fill={P_COLORS[1]} fillOpacity={0.35} isAnimationActive={false} dot={false} />
          <Area type="monotone" dataKey="X" stackId="a" stroke="#8a8f98" fill="#8a8f98" fillOpacity={0.3} isAnimationActive={false} dot={false} />
        </ComposedChart>
      </div>

      <div style={{ breakInside: "avoid", marginBottom: 9 }}>
        <div style={{ fontFamily: serif, fontSize: "11.5pt", fontWeight: 700, marginBottom: 4 }}>Key years</div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ ...th, textAlign: "left" }}>Age{hh === 2 ? "s" : ""}</th><th style={th}>Year</th><th style={th}>Balance</th><th style={th}>Social Sec.</th>
              <th style={th}>Pension</th><th style={th}>From savings</th><th style={th}>Taxes</th><th style={th}>Lifestyle + health</th>
            </tr>
          </thead>
          <tbody>
            {years.map((y) => (
              <tr key={y.year}>
                <td style={{ ...td, textAlign: "left", fontFamily: sans, fontWeight: 600 }}>{y.ages}{y.tag ? <span style={{ color: P_SUB, fontWeight: 400 }}> · {y.tag}</span> : null}</td>
                <td style={td}>{y.year}</td><td style={{ ...td, fontWeight: 700 }}>{money(y.balance)}</td>
                <td style={td}>{y.ss ? money(y.ss) : "—"}</td><td style={td}>{y.pension ? money(y.pension) : "—"}</td>
                <td style={td}>{y.withdrawal ? money(y.withdrawal) : "—"}</td><td style={td}>{y.tax ? money(y.tax) : "—"}</td><td style={td}>{y.need ? money(y.need) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ fontSize: "7.5pt", color: P_SUB, marginTop: 4 }}>Balances are at the start of each year, and the other columns are that year’s totals. {real ? "All amounts are in today’s dollars." : "All amounts are future (nominal) dollars."}</div>
      </div>

      <div style={{ breakInside: "avoid", display: "grid", gridTemplateColumns: `repeat(${hh + 1}, 1fr)`, gap: "0 22px", marginBottom: 10 }}>
        {people.map((p, i) => (
          <div key={i}>
            <div style={{ fontFamily: serif, fontSize: "11.5pt", fontWeight: 700, marginBottom: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{hh === 2 ? p.name : "You"}</div>
            {p.rows.map(([k, v]) => <Row key={k} k={k} v={v} />)}
          </div>
        ))}
        <div>
          <div style={{ fontFamily: serif, fontSize: "11.5pt", fontWeight: 700, marginBottom: 3 }}>Assumptions</div>
          {assume.map(([k, v]) => <Row key={k} k={k} v={v} />)}
        </div>
      </div>
      <div style={{ fontSize: "7.5pt", color: P_SUB, marginBottom: 8 }}>{notes}</div>

      <div style={{ display: "flex", alignItems: "center", gap: 14, borderTop: `1px solid ${P_RULE}`, paddingTop: 9, breakInside: "avoid" }}>
        {qr && (
          <svg viewBox={`-2 -2 ${qr.n + 4} ${qr.n + 4}`} width={qr.n > 70 ? 84 : 76} height={qr.n > 70 ? 84 : 76} shapeRendering="crispEdges" style={{ flex: "none", background: "#fff" }}>
            <path d={qr.d} fill="#000" />
          </svg>
        )}
        <div style={{ fontSize: "7.5pt", color: P_SUB, lineHeight: 1.45 }}>
          {qr && <div style={{ color: P_INK, fontWeight: 600, fontSize: "8.5pt", marginBottom: 2 }}>Scan to open this exact plan and adjust it.</div>}
          This is a planning estimate using 2027 tax and Social Security rules indexed for inflation. It assumes a steady return and a flat state tax, includes Medicare IRMAA and the net investment income tax, and leaves out long-term care and state-specific rules. Both spouses are assumed to live to the plan age unless a surviving-spouse test is listed. It’s an educational tool, not financial or tax advice.
          <div style={{ marginTop: 3 }}>Made with Fundly · fundlysavings.com</div>
        </div>
      </div>
    </div>
  );
});
