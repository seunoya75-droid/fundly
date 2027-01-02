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
    <div className="u-RetirementPrint-1" style={{ padding: hh === 2 ? "2.2px 0" : "3.5px 0", borderBottom: `1px solid ${P_RULE}` }}>
      <span style={{ color: P_SUB }}>{k}</span><span className="u-RetirementPrint-2">{v}</span>
    </div>
  );
  const yMax = Math.max(1, ...chart.map((d) => d.P + d.R + d.X));
  const ticks = niceTicks(yMax);
  const tickTop = ticks.length ? ticks[ticks.length - 1] : yMax;
  const vcol = verdict.kind === "ok" ? "#157D63" : verdict.kind === "warn" ? "#A84900" : "#B53F51";
  return (
    <div className="print-report u-RetirementPrint-3" style={{ fontFamily: sans, color: P_INK }}>
      <div className="u-RetirementPrint-4" style={{ borderBottom: `2px solid ${P_INK}` }}>
        <div>
          <div className="u-RetirementPrint-5" style={{ fontFamily: mono, color: P_GOLD }}>◆ FUNDLY</div>
          <div className="u-RetirementPrint-6" style={{ fontFamily: serif }}>Retirement Plan</div>
        </div>
        <div className="u-RetirementPrint-7" style={{ color: P_SUB }}>Prepared {dateStr}<br />fundlysavings.com</div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 22, margin: "12px 0 10px", background: P_TINT, border: `1px solid ${P_RULE}`, borderRadius: 8, padding: "12px 16px", breakInside: "avoid" }}>
        <div>
          <div className="u-RetirementPrint-8" style={{ fontFamily: mono }}>{money(hero.value)}</div>
          <div className="u-RetirementPrint-9" style={{ color: P_SUB }}>{hero.label || "projected savings at retirement"} ({hero.context}) · {real ? "today’s dollars" : "future dollars"}</div>
        </div>
        <div className="u-RetirementPrint-10">
          <div className="u-RetirementPrint-11" style={{ color: vcol }}>{verdict.label}</div>
          <div className="u-RetirementPrint-12">{verdict.detail}</div>
          <div className="u-RetirementPrint-13">
            <div className="u-RetirementPrint-14" style={{ color: P_SUB }}>
              <span>{funded.odds != null ? `Chance money lasts: ${funded.oddsLabel} of ${funded.sims} markets (85%+ = on track) ${funded.pct != null ? ` · steady return ${funded.pct}% of target` : ""}` : `Steady return: ${money(funded.supports)}/yr lifestyle vs. ${money(funded.target)} target${funded.pct != null ? ` (${funded.pct}%)` : ""}`}</span>
            </div>
            {(funded.odds != null || funded.pct != null) && (
              <div className="u-RetirementPrint-15">
                <div className="u-RetirementPrint-16" style={{ width: `${Math.min(100, funded.odds != null ? funded.odds * 100 : funded.pct)}%`, background: verdict.kind === "ok" ? "#1F9C7D" : verdict.kind === "warn" ? "#C45A0A" : "#B53F51" }} />
                {funded.odds != null && <div className="u-RetirementPrint-17" style={{ left: `${funded.bar * 100}%`, background: P_INK }} />}
              </div>
            )}
          </div>
        </div>
      </div>

      {funded.way ? <div className="u-RetirementPrint-18">{funded.way}</div> : null}

      <div className="u-RetirementPrint-19">
        <div className="u-RetirementPrint-20">
          {[["Pre-tax", P_COLORS[3]], ["Roth", P_COLORS[1]], ["Taxable", "#8a8f98"]].map(([l, c]) => (
            <span key={l} className="u-RetirementPrint-21">
              <span className="u-RetirementPrint-22" style={{ background: c }} />{l}
            </span>
          ))}
          <span style={{ color: P_SUB }}>Account balances by {hh === 2 ? "the first person’s age" : "age"} ({hero.label === "savings today" ? "already retired" : hero.label === "savings at plan end" ? "working through the plan" : `retirement at ${hero.retAge}`}).</span>
        </div>
        <ComposedChart width={700} height={hh === 2 ? 84 : 104} data={chart} margin={{ top: 10, right: 14, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="#e4ded2" vertical={false} />
          <XAxis dataKey="age" type="number" domain={["dataMin", "dataMax"]} tick={{ fontSize: 10, fill: P_SUB }} tickLine={false} axisLine={{ stroke: P_SUB }} />
          <YAxis domain={[0, tickTop]} ticks={ticks} tickFormatter={short} tick={{ fontSize: 10, fill: P_SUB }} tickLine={false} axisLine={false} width={46} />
          <Area type="monotone" dataKey="P" stackId="a" stroke={P_COLORS[3]} fill={P_COLORS[3]} fillOpacity={0.35} isAnimationActive={false} dot={false} />
          <Area type="monotone" dataKey="R" stackId="a" stroke={P_COLORS[1]} fill={P_COLORS[1]} fillOpacity={0.35} isAnimationActive={false} dot={false} />
          <Area type="monotone" dataKey="X" stackId="a" stroke="#8a8f98" fill="#8a8f98" fillOpacity={0.3} isAnimationActive={false} dot={false} />
        </ComposedChart>
      </div>

      <div className="u-RetirementPrint-23">
        <div className="u-RetirementPrint-24" style={{ fontFamily: serif }}>Key years</div>
        <table className="u-RetirementPrint-25">
          <thead>
            <tr>
              <th style={{ ...th, textAlign: "left" }}>Age{hh === 2 ? "s" : ""}</th><th style={th}>Year</th><th style={th}>Balance</th><th style={th}>Social Sec.</th>
              <th style={th}>Pension</th><th style={th}>From savings</th><th style={th}>Taxes</th><th style={th}>Lifestyle + health</th>
            </tr>
          </thead>
          <tbody>
            {years.map((y) => (
              <tr key={y.year}>
                <td style={{ ...td, textAlign: "left", fontFamily: sans, fontWeight: 600 }}>{y.ages}{y.tag ? <span className="u-RetirementPrint-26" style={{ color: P_SUB }}> · {y.tag}</span> : null}</td>
                <td style={td}>{y.year}</td><td style={{ ...td, fontWeight: 700 }}>{money(y.balance)}</td>
                <td style={td}>{y.ss ? money(y.ss) : "—"}</td><td style={td}>{y.pension ? money(y.pension) : "—"}</td>
                <td style={td}>{y.withdrawal ? money(y.withdrawal) : "—"}</td><td style={td}>{y.tax ? money(y.tax) : "—"}</td><td style={td}>{y.need ? money(y.need) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="u-RetirementPrint-27" style={{ color: P_SUB }}>Balances are at the start of each year, and the other columns are that year’s totals. {real ? "All amounts are in today’s dollars." : "All amounts are future (nominal) dollars."}</div>
      </div>

      <div className="u-RetirementPrint-28" style={{ gridTemplateColumns: `repeat(${hh + 1}, 1fr)` }}>
        {people.map((p, i) => (
          <div key={i}>
            <div className="u-RetirementPrint-29" style={{ fontFamily: serif }}>{hh === 2 ? p.name : "You"}</div>
            {p.rows.map(([k, v]) => <Row key={k} k={k} v={v} />)}
          </div>
        ))}
        <div>
          <div className="u-RetirementPrint-30" style={{ fontFamily: serif }}>Assumptions</div>
          {assume.map(([k, v]) => <Row key={k} k={k} v={v} />)}
        </div>
      </div>
      <div className="u-RetirementPrint-31" style={{ color: P_SUB }}>{notes}</div>

      <div className="u-RetirementPrint-32" style={{ borderTop: `1px solid ${P_RULE}` }}>
        {qr && (
          <svg viewBox={`-2 -2 ${qr.n + 4} ${qr.n + 4}`} width={qr.n > 70 ? 84 : 76} height={qr.n > 70 ? 84 : 76} shapeRendering="crispEdges" className="u-RetirementPrint-33">
            <path d={qr.d} fill="#000" />
          </svg>
        )}
        <div className="u-RetirementPrint-34" style={{ color: P_SUB }}>
          {qr && <div className="u-RetirementPrint-35" style={{ color: P_INK }}>Scan to open this exact plan and adjust it.</div>}
          This is a planning estimate using 2027 federal tax and Social Security rules and 2027 state tax rules, indexed for inflation. It assumes a steady return and a simplified state tax estimate, includes Medicare IRMAA and the net investment income tax, and leaves out long-term care. State retirement rules are simplified. Both spouses are assumed to live to the plan age unless a surviving-spouse test is listed. It’s an educational tool, not financial or tax advice.
          <div className="u-RetirementPrint-36">Made with Fundly · fundlysavings.com</div>
        </div>
      </div>
    </div>
  );
});
