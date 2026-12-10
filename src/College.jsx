import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  ComposedChart, LineChart, Line, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, ReferenceDot, LabelList,
} from "recharts";
import {
  C, F, LIGHT, fmt, fmtK, niceTicks, numIn, P_INK, P_SUB, P_RULE, P_GOLD, P_TINT, P_COLORS, P_DASH,
  Field, CurrencyInput, LockRow, MenuItem, menuKeys, Chevron, BasisToggle, arrowNav, BarStat, Step, SectionLabel, Legend, Row,
  TopNav, useQr, StaleNote,
} from "./ui.jsx";
import { COLLEGE_DATA_YEAR, collegeStale } from "./dataFreshness.js";

import {
  MAX_KIDS, NAME_MAX, TAX_RATE_MAX, realRate, fourYrFuture as fourYr, project, solveMonthly, clampTaxRate, stateTaxSaving, goalCrossAge,
  chartPeak, childDefaults, encodeState, parseHash as parseHashStr, csvCell,
} from "./collegeMath.js";
const isState = (code) => Object.prototype.hasOwnProperty.call(STATE_TAX, code);
const parseHash = () => (typeof location !== "undefined" ? parseHashStr(location.hash, isState) : null);

// All-in cost of attendance per year, 2026-27 (College Board Trends in College Pricing 2026:
// average full-time undergraduate budget — tuition, fees, housing, food, books & transportation).
export const COLLEGE = { "In-state public": 32030, "Out-of-state public": 52470, "Private": 67610 };
export const COLLEGE_INFL = 0.05; // ~5%/yr, the long-run conservative planning assumption

// ─────────────────────────────────────────────────────────────────────────────
// State 529 income-tax benefits. ESTIMATES for planning only — rules, caps and
// rates change; verify for your situation. Sources: savingforcollege.com,
// Tax Foundation (2026). Maintained via the annual refresh task.
//   type:       "deduction" | "credit" | "none"
//   capS/capJ:  annual contribution deductible, single / married-filing-jointly.
//               Per-beneficiary unless perReturn:true. BIG = effectively uncapped.
//   rate:       representative state marginal income-tax rate used to value a
//               deduction (the user can override to their own bracket).
//   pct/maxS/maxJ (credit states): credit = min(contributions × pct, max), per return.
//   parity:     deduction applies to any state's plan (else in-state plan only).
//   note:       extra condition surfaced in the UI.
// ─────────────────────────────────────────────────────────────────────────────
const sentence = (t) => (t ? ` ${t.charAt(0).toUpperCase()}${t.slice(1).replace(/[.;\s]+$/, "")}.` : ""); // a data note as a sentence
export const BIG = 1e9;
// perReturn:true => one household cap regardless of number of children (per-taxpayer);
// otherwise the cap is per beneficiary (each child has its own). Caps are MFJ/single
// annual contribution deductible. rate = representative marginal rate for a middle/
// upper-middle household (~$150k); flat-tax states are exact; the user can edit it.
// Verified Nov 2026 against Tax Foundation (2026 rates) and savingforcollege.com
// (benefit type, caps, per-taxpayer-vs-beneficiary). Still estimates — maintained yearly.
export const STATE_TAX = {
  AL: { name: "Alabama", type: "deduction", capS: 5000, capJ: 10000, rate: 0.05, perReturn: true },
  AK: { name: "Alaska", type: "none", note: "no state income tax" },
  AZ: { name: "Arizona", type: "deduction", capS: 2000, capJ: 4000, rate: 0.025, parity: true, perReturn: true },
  AR: { name: "Arkansas", type: "deduction", capS: 5000, capJ: 10000, rate: 0.039, parity: true, perReturn: true },
  CA: { name: "California", type: "none", note: "no 529 contribution deduction" },
  CO: { name: "Colorado", type: "deduction", capS: 26200, capJ: 39200, rate: 0.044 },
  CT: { name: "Connecticut", type: "deduction", capS: 5000, capJ: 10000, rate: 0.055, perReturn: true, note: "5-year carryforward" },
  DE: { name: "Delaware", type: "deduction", capS: 1000, capJ: 2000, rate: 0.066, perReturn: true, note: "AGI limits apply ($100k/$200k)" },
  DC: { name: "District of Columbia", type: "deduction", capS: 4000, capJ: 8000, rate: 0.085, perReturn: true },
  FL: { name: "Florida", type: "none", note: "no state income tax" },
  GA: { name: "Georgia", type: "deduction", capS: 4000, capJ: 8000, rate: 0.0519 },
  HI: { name: "Hawaii", type: "none", note: "no 529 contribution deduction" },
  ID: { name: "Idaho", type: "deduction", capS: 6000, capJ: 12000, rate: 0.053 },
  IL: { name: "Illinois", type: "deduction", capS: 10000, capJ: 20000, rate: 0.0495, perReturn: true },
  IN: { name: "Indiana", type: "credit", pct: 0.20, maxS: 1500, maxJ: 1500, rate: 0.0295 },
  IA: { name: "Iowa", type: "deduction", capS: 6100, capJ: 12200, rate: 0.038 },
  KS: { name: "Kansas", type: "deduction", capS: 3000, capJ: 6000, rate: 0.0558, parity: true },
  KY: { name: "Kentucky", type: "none", note: "no 529 contribution deduction" },
  LA: { name: "Louisiana", type: "deduction", capS: 2400, capJ: 4800, rate: 0.03, note: "unlimited carryforward" },
  ME: { name: "Maine", type: "deduction", capS: 1000, capJ: 1000, rate: 0.0715, parity: true, note: "AGI limits apply" },
  MD: { name: "Maryland", type: "deduction", capS: 2500, capJ: 5000, rate: 0.05, note: "state rate only; local tax adds; 10-yr carryforward" },
  MA: { name: "Massachusetts", type: "deduction", capS: 1000, capJ: 2000, rate: 0.05, perReturn: true },
  MI: { name: "Michigan", type: "deduction", capS: 5000, capJ: 10000, rate: 0.0425, perReturn: true },
  MN: { name: "Minnesota", type: "deduction", capS: 1500, capJ: 3000, rate: 0.068, parity: true, perReturn: true, note: "or a credit up to $500 (income-based)" },
  MS: { name: "Mississippi", type: "deduction", capS: 10000, capJ: 20000, rate: 0.04, perReturn: true },
  MO: { name: "Missouri", type: "deduction", capS: 8000, capJ: 16000, rate: 0.047, parity: true, perReturn: true },
  MT: { name: "Montana", type: "deduction", capS: 4600, capJ: 9200, rate: 0.0565, parity: true, perReturn: true },
  NE: { name: "Nebraska", type: "deduction", capS: 10000, capJ: 10000, rate: 0.0455, perReturn: true },
  NV: { name: "Nevada", type: "none", note: "no state income tax" },
  NH: { name: "New Hampshire", type: "none", note: "no tax on earned income" },
  NJ: { name: "New Jersey", type: "deduction", capS: 10000, capJ: 10000, rate: 0.0637, perReturn: true, note: "gross income ≤ $200k" },
  NM: { name: "New Mexico", type: "deduction", capS: BIG, capJ: BIG, rate: 0.049 },
  NY: { name: "New York", type: "deduction", capS: 5000, capJ: 10000, rate: 0.0685, perReturn: true },
  NC: { name: "North Carolina", type: "none", note: "no 529 contribution deduction" },
  ND: { name: "North Dakota", type: "deduction", capS: 5000, capJ: 10000, rate: 0.0195, perReturn: true },
  OH: { name: "Ohio", type: "deduction", capS: 4000, capJ: 4000, rate: 0.0275, parity: true, note: "per beneficiary; unlimited carryforward" },
  OK: { name: "Oklahoma", type: "deduction", capS: 10000, capJ: 20000, rate: 0.045, note: "5-year carryforward" },
  OR: { name: "Oregon", type: "credit", pct: 0.05, maxS: 180, maxJ: 360, rate: 0.099, note: "refundable credit, income-dependent" },
  PA: { name: "Pennsylvania", type: "deduction", capS: 19000, capJ: 38000, rate: 0.0307, parity: true },
  RI: { name: "Rhode Island", type: "deduction", capS: 500, capJ: 1000, rate: 0.0475, perReturn: true, note: "unlimited carryforward" },
  SC: { name: "South Carolina", type: "deduction", capS: BIG, capJ: BIG, rate: 0.062 },
  SD: { name: "South Dakota", type: "none", note: "no state income tax" },
  TN: { name: "Tennessee", type: "none", note: "no state income tax" },
  TX: { name: "Texas", type: "none", note: "no state income tax" },
  UT: { name: "Utah", type: "credit", pct: 0.0445, maxS: 113.92, maxJ: 227.84, rate: 0.045, perReturn: false },
  VT: { name: "Vermont", type: "credit", pct: 0.10, maxS: 250, maxJ: 500, rate: 0.066, perReturn: false },
  VA: { name: "Virginia", type: "deduction", capS: 4000, capJ: 4000, rate: 0.0575, note: "per account; unlimited carryforward" },
  WA: { name: "Washington", type: "none", note: "no state income tax" },
  WV: { name: "West Virginia", type: "deduction", capS: BIG, capJ: BIG, rate: 0.0482, note: "5-year carryforward" },
  WI: { name: "Wisconsin", type: "deduction", capS: 5280, capJ: 5280, rate: 0.053, note: "unlimited carryforward" },
  WY: { name: "Wyoming", type: "none", note: "no state income tax" },
};



// Encoding of the default scenario — when state matches this, keep the URL clean.
const DEFAULT_ENCODED = encodeState({
  c: [childDefaults(0), childDefaults(1)], s: "In-state public", r: 7, i: 2.5, d: false, a: 0,
});


function PrintReport({ goalPct, computed, merged, qr, planUrl, totalWealth, totalPrincipal, totalInterest, rate, inflation, rr,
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
            : <><b style={{ fontFamily: mono }}>{money(-totalInterest)}</b> market loss</>}</div>
          {goalPct != null && (
            <div style={{ marginTop: 7 }}>
              <div style={{ display: "flex", justifyContent: "space-between", color: P_SUB, marginBottom: 3 }}>
                <span>{Math.round(goalPct)}% of the {money(totalGoal)} combined college goal{aidPct > 0 ? ` (net of ~${aidPct}% aid)` : " (full sticker price)"}</span>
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
              <th style={{ ...th, textAlign: "left" }}>Child</th><th style={th}>Age</th><th style={th}>College</th><th style={th}>Per month</th>
              <th style={th}>Start</th><th style={th}>Invested</th><th style={th}>Growth</th><th style={th}>At 18</th><th style={th}>Goal</th><th style={th}>% of goal</th>
            </tr>
          </thead>
          <tbody>
            {computed.map((c) => (
              <tr key={c.i}>
                <td style={{ ...td, textAlign: "left", fontFamily: sans, fontWeight: 600 }}>
                  <svg width="18" height="6" style={{ marginRight: 5 }}><line x1="0" y1="3" x2="18" y2="3" stroke={P_COLORS[c.i]} strokeWidth="2.4" strokeDasharray={P_DASH[c.i]} /></svg>{c.displayName}
                </td>
                <td style={td}>{c.age}</td><td style={td}>{c.classYear}</td><td style={td}>{money(c.effMonthly)}</td>
                <td style={td}>{money(c.start)}</td><td style={td}>{money(c.end.principal)}</td><td style={td}>{money(c.end.interest)}</td>
                <td style={{ ...td, fontWeight: 700 }}>{money(c.end.balance)}</td><td style={td}>{money(c.goal)}</td>
                <td style={td}>{c.goal > 0 ? Math.round((c.end.balance / c.goal) * 100) + "%" : "—"}</td>
              </tr>
            ))}
            {computed.length > 1 && (
              <tr style={{ fontWeight: 700 }}>
                <td style={{ ...td, textAlign: "left", fontFamily: sans, borderBottom: `1.5px solid ${P_INK}` }}>Total</td>
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }} /><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }} />
                <td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalMonthly)}</td><td style={{ ...td, borderBottom: `1.5px solid ${P_INK}` }}>{money(totalStart)}</td>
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
          <Row k="Inflation" v={`${inflation}% (real return ${rr.toFixed(2)}%)`} />
          <Row k="Dollar basis" v={realDollars ? "Today’s dollars" : "Future dollars"} />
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
          <div style={{ fontSize: "7.5pt", color: P_SUB, marginTop: 5 }}>Contributions are monthly; growth compounds monthly at a constant rate. Goals are 4-year costs starting at age 18.</div>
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
          This is a long-run estimate. It doesn’t model investment fees, market ups and downs, or financial aid beyond the percentage shown. It is an educational tool, not financial advice.
          <div style={{ marginTop: 3 }}>Made with Fundly · fundlysavings.com</div>
        </div>
      </div>
    </div>
  );
}

function ChildCard({ name, color, textColor = color, age, end, goal }) {
  const years = 18 - age;
  const share = end.balance ? (end.interest / end.balance) * 100 : 0;
  const goalPct = goal > 0 ? Math.min(100, (end.balance / goal) * 100) : 0;
  // Small tolerance so a fund locked/tuned to its goal reads as reached despite rounding.
  const metGoal = goal > 0 && end.balance >= goal - Math.max(1, goal * 0.001);
  const gap = Math.max(0, goal - end.balance);
  return (
    <div className="panel-card" style={{ flex: 1, minWidth: 240, background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: 22, borderTop: `3px solid ${color}` }}>
      <div style={{ fontFamily: F.serif, fontSize: 18, color: textColor, marginBottom: 4 }}>{name}</div>
      <div style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, marginBottom: 16 }}>
        {years > 0 ? `${years} year${years === 1 ? "" : "s"} of growth left` : "already 18"}
      </div>
      <Row label="Balance at 18" value={fmt(end.balance)} bold color={C.ink} />
      <Row label="You invested" value={fmt(end.principal)} color={C.sub} />
      {end.interest >= 0
        ? <Row label="Compounded gains" value={`${fmt(end.interest)} · ${share.toFixed(0)}%`} color={textColor} />
        : <Row label="Market loss" value={fmt(-end.interest)} color={C.roseInk} />}
      {goal > 0 && (
        <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${C.panelEdge}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontFamily: F.sans, marginBottom: 8 }}>
            <span style={{ color: C.sub }}>Goal progress</span>
            <span style={{ color: metGoal ? C.jadeInk : textColor, fontFamily: F.mono, fontWeight: 600 }}>
              {metGoal ? "✓ goal reached" : `${Math.min(99, Math.floor(goalPct))}% there`}
            </span>
          </div>
          <div style={{ height: 6, background: C.bg, borderRadius: 99, overflow: "hidden" }}>
            <div style={{ width: `${goalPct}%`, height: "100%", background: metGoal ? C.jade : color, transition: "width .3s" }} />
          </div>
          {!metGoal && (
            <div style={{ fontSize: 11, color: C.sub, fontFamily: F.sans, marginTop: 6 }}>
              {fmt(gap)} to go toward the {fmt(goal)} goal
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CollegePlanner({ theme, setTheme, goalPicker, onPlanHash }) {
  const boot = useMemo(parseHash, []);
  const [children, setChildren] = useState(() =>
    boot?.c?.map((c, i) => ({ ...childDefaults(i), ...c })) ?? [childDefaults(0), childDefaults(1)]);
  const [schoolType, setSchoolType] = useState(() => boot?.s && Object.prototype.hasOwnProperty.call(COLLEGE, boot.s) ? boot.s : "In-state public");
  const [rate, setRate] = useState(() => (typeof boot?.r === "number" && isFinite(boot.r) ? Math.min(30, Math.max(-5, boot.r)) : 7));
  const [inflation, setInflation] = useState(() => (typeof boot?.i === "number" && isFinite(boot.i) ? Math.min(20, Math.max(0, boot.i)) : 2.5));
  const [realDollars, setRealDollars] = useState(() => !!boot?.d);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [aidPct, setAidPct] = useState(() => (typeof boot?.a === "number" ? boot.a : 0)); // expected aid, % of cost
  const [taxOpen, setTaxOpen] = useState(() => !!boot?.ts); // a shared link with a state opens the panel
  const [taxState, setTaxState] = useState(() => boot?.ts || "");  // state code, "" = not chosen
  const [taxJoint, setTaxJoint] = useState(() => boot?.tj ?? true); // married filing jointly
  const [taxDraft, setTaxDraft] = useState(null); // what's being typed in the rate box, so it can be cleared and retyped
  const [taxRate, setTaxRate] = useState(() => boot?.tr ?? null);   // user override of marginal rate (%), 0…TAX_RATE_MAX
  const [showBar, setShowBar] = useState(false);
  const [editGoal, setEditGoal] = useState({});
  const [openKids, setOpenKids] = useState({}); // per-child expand override; default collapses extras at 3+
  const [installPrompt, setInstallPrompt] = useState(null);
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtnRef = useRef(null);
  const [scrub, setScrub] = useState(null); // age the user is scrubbing to, or null (= project to 18)
  const [focus, setFocus] = useState(null); // child index to focus, or null = all/combined

  // Close the export menu on outside click / Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e) => { if (!e.target.closest("[data-menu]")) setMenuOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") { setMenuOpen(false); menuBtnRef.current?.focus(); } };
    // Keyboard users land on the first item.
    requestAnimationFrame(() => document.querySelector('[data-menu] [role="menuitem"]')?.focus());
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);

  const resetAll = () => {
    setChildren([childDefaults(0), childDefaults(1)]);
    setSchoolType("In-state public");
    setRate(7); setInflation(2.5); setRealDollars(false); setAidPct(0);
    setEditGoal({}); setOpenKids({});
    setFocus(null); setScrub(null); setShowAdvanced(false);
    setTaxOpen(false); setTaxState(""); setTaxJoint(true); setTaxRate(null);
    // URL is cleaned automatically by the sync effect once state matches defaults.
  };

  // Keep the URL hash in sync so the current scenario is always shareable.
  useEffect(() => {
    const enc = encodeState({ c: children, s: schoolType, r: rate, i: inflation, d: realDollars, a: aidPct, ts: taxState, tj: taxJoint, tr: taxRate });
    // Keep the URL clean for the default scenario; only add a hash once customized.
    try {
      if (!enc || enc === DEFAULT_ENCODED) history.replaceState(null, "", location.pathname + location.search);
      else history.replaceState(null, "", `#p=${enc}`);
    } catch { /* ignore */ }
    onPlanHash?.(!enc || enc === DEFAULT_ENCODED ? "" : `#p=${enc}`); // the shell restores it after a goal switch
  }, [children, schoolType, rate, inflation, realDollars, aidPct, taxState, taxJoint, taxRate]); // eslint-disable-line react-hooks/exhaustive-deps

  // Name the saved PDF sensibly ("Save as PDF" uses the page title), then restore it.
  useEffect(() => {
    let prev = document.title;
    const before = () => {
      prev = document.title;
      const d = new Date();
      document.title = `Fundly College Plan ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const after = () => { document.title = prev; };
    window.addEventListener("beforeprint", before); window.addEventListener("afterprint", after);
    return () => { window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
  }, []);

  // QR code for the printed report: points at this exact plan. Library loads lazily (not in the main bundle).
  const planUrl = useMemo(() => {
    const enc = encodeState({ c: children, s: schoolType, r: rate, i: inflation, d: realDollars, a: aidPct, ts: taxState, tj: taxJoint, tr: taxRate });
    const base = typeof window !== "undefined" ? window.location.origin + "/" : "https://fundlysavings.com/";
    return !enc || enc === DEFAULT_ENCODED ? base : `${base}#p=${enc}`;
  }, [children, schoolType, rate, inflation, realDollars, aidPct, taxState, taxJoint, taxRate]);
  const qr = useQr(planUrl);

  async function shareScenario() {
    const url = window.location.href;
    try {
      if (navigator.share) { await navigator.share({ title: "My Fundly college plan", url }); return; }
    } catch { /* user cancelled — fall through to copy */ }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard blocked */ }
  }

  useEffect(() => {
    const onScroll = () => setShowBar(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Suppress the browser’s automatic install popup; offer install on our own
  // terms via a button instead. (Fires on Chrome/Edge/Android; not on iOS Safari.)
  useEffect(() => {
    const onBIP = (e) => { e.preventDefault(); setInstallPrompt(e); };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", onBIP);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBIP);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  // Open the (collapsed) Assumptions controls and scroll to them.
  const openAssumptions = () => {
    setShowAdvanced(true);
    requestAnimationFrame(() =>
      document.getElementById("assumptions")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };

  const setCount = (n) => setChildren((prev) => {
    if (n === prev.length) return prev;
    if (n < prev.length) return prev.slice(0, n);
    const next = [...prev];
    for (let i = prev.length; i < n; i++) next.push(childDefaults(i));
    return next;
  });
  const updateChild = (i, patch) =>
    setChildren((prev) => prev.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  const rr = realRate(rate, inflation);
  const infl = inflation / 100;

  // One high-level choice (school tier) drives each child’s own goal.
  const g = COLLEGE_INFL;
  const currentYear = new Date().getFullYear();
  const annualToday = COLLEGE[schoolType];
  const fourYrFuture = (yrs) => fourYr(annualToday, yrs, g);

  // One canonical plan, always in nominal (future) dollars: the full inflated 4-year
  // sticker cost, nominal growth, and a flat nominal monthly deposit. "Today's $" is a
  // pure display lens over this plan — it deflates the balances and the goal to present
  // buying power but never changes the plan itself, so the monthly deposit needed and
  // the funding % stay identical across the toggle (only the magnitudes shrink).
  const computed = useMemo(() => children.map((c, i) => {
    const yrs = Math.max(0, 18 - c.age);
    // Nominal sticker 4-year cost, net of expected aid (the auto goal targets net cost).
    const grossGoalNom = Math.round(fourYrFuture(yrs));
    const autoGoalNom = Math.round(grossGoalNom * (1 - aidPct / 100));
    // A custom goal is stored in nominal (future) dollars; the plan targets it directly.
    const goalNom = c.goalOverride != null ? c.goalOverride : autoGoalNom;
    const need = goalNom > 0 ? solveMonthly(c.age, c.start, rate, goalNom) : null;
    const effMonthly = c.lock && need != null ? need : c.monthly;
    const seriesNom = project(c.age, c.start, effMonthly, rate);
    // Display deflator: a point at age `a` is (a - c.age) years out from today.
    const defl = (a) => (realDollars ? Math.pow(1 + infl, a - c.age) : 1);
    const series = seriesNom.map((p) => {
      const f = defl(p.age);
      const balance = p.balance / f, principal = p.principal / f;
      return { age: p.age, balance, principal, interest: balance - principal };
    });
    const end = series[series.length - 1] || { balance: 0, principal: 0, interest: 0 };
    const toDisp = (v) => (realDollars ? v / Math.pow(1 + infl, yrs) : v);
    return { ...c, i, color: C.palette[i], textColor: C.palInk[i], yrs, classYear: currentYear + yrs,
      grossGoal: Math.round(toDisp(grossGoalNom)), autoGoal: Math.round(toDisp(autoGoalNom)),
      goal: Math.round(toDisp(goalNom)), goalNom, need, effMonthly, series, end,
      displayName: c.name.trim() || `Child ${i + 1}` };
  }), [children, realDollars, infl, rate, schoolType, annualToday, theme, aidPct]);
  const merged = useMemo(() => {
    const ages = new Set([0, 18]);
    computed.forEach((c) => c.series.forEach((p) => ages.add(p.age)));
    // Per child: balance (c), contributions/principal (p) and growth/interest (int),
    // so a focused child can be drawn as stacked contributions + growth (the gold = growth).
    const maps = computed.map((c) => Object.fromEntries(c.series.map((p) => [p.age, p])));
    return [...ages].sort((a, b) => a - b).map((age) => {
      const row = { age };
      maps.forEach((m, i) => {
        const pt = m[age];
        row[`c${i}`] = pt ? pt.balance : undefined;
        row[`p${i}`] = pt ? pt.principal : undefined;
        row[`int${i}`] = pt ? pt.interest : undefined;
      });
      return row;
    });
  }, [computed]);

  // Child cards collapse by default once there are 3+ (keeps the panel short); the first
  // stays open, and any card can be toggled. Overrides are keyed by child index.
  const kidOpen = (i) => (children.length <= 2 ? true : openKids[i] !== undefined ? openKids[i] : i === 0);
  const toggleKid = (i) => setOpenKids((o) => ({ ...o, [i]: !kidOpen(i) }));

  const totalPrincipal = computed.reduce((s, c) => s + c.end.principal, 0);
  const totalInterest = computed.reduce((s, c) => s + c.end.interest, 0);
  const totalWealth = totalPrincipal + totalInterest;
  const interestShare = totalWealth ? (totalInterest / totalWealth) * 100 : 0;
  const multi = computed.length > 1;
  // Focus: null = all/combined; otherwise a single child's index. (Falls back to all
  // if the focused child was removed.) Drives the hero, the chart, and the y-scale.
  const focusedC = focus != null ? computed.find((c) => c.i === focus) : null;
  const shown = focusedC ? [focusedC] : computed;
  const singleView = shown.length === 1;
  // A negative return can leave the balance under what was put in: no growth band to stack.
  const lossView = singleView && shown[0].series.some((p) => p.interest < -0.5);
  // Y domain top + round scale labels from the largest shown balance, so a focused
  // curve fills the frame and the faint y-scale reads in round numbers.
  const yTickVals = niceTicks(chartPeak(shown.map((c) => c.series), shown.length === 1));
  const yTop = yTickVals.slice(-1)[0];
  const anyGoalVisible = shown.some((c) => c.goal > 0 && c.goal <= yTop);
  // Where each shown child's curve crosses its own goal line — the "you hit it here" moment.
  const goalCrossings = shown.map((c) => {
    const age = goalCrossAge(c.series, c.goal);
    return age == null ? null : { i: c.i, color: c.color, age, goal: c.goal };
  }).filter(Boolean);
  // Robinhood-style scrub: look up every child's balance/principal at any age, so the
  // hero number can track the user's finger along the curve.
  const ageLookup = useMemo(() => {
    const m = {};
    computed.forEach((c) => c.series.forEach((p) => {
      (m[p.age] ||= {})[c.i] = { balance: p.balance, principal: p.principal, interest: p.interest };
    }));
    return m;
  }, [computed]);
  const heroRows = shown.map((c) => {
    if (scrub == null) return { c, balance: c.end.balance, principal: c.end.principal, interest: c.end.interest, defined: true };
    const pt = ageLookup[scrub]?.[c.i];
    return { c, balance: pt?.balance, principal: pt?.principal, interest: pt?.interest, defined: pt != null };
  }).filter((r) => r.defined && r.balance != null);
  const heroTotal = heroRows.reduce((s, r) => s + r.balance, 0);
  const heroInterest = heroRows.reduce((s, r) => s + r.interest, 0);
  const heroShare = heroTotal ? (heroInterest / heroTotal) * 100 : 0;
  // Progress toward the goal (the dotted baseline on the chart) — tracks the scrub.
  // Only children who have a point at the scrubbed age count (an older child has none before today), so balance and goal compare like with like.
  const heroGoal = heroRows.reduce((s, r) => s + (r.c.goal || 0), 0);
  // Funding % is computed on nominal amounts so it is identical in Future $ and Today's $
  // (summing per-child deflated figures would drift, since each child deflates by a different factor).
  const scrubAge = scrub == null ? 18 : scrub;
  const toNom = (c) => (realDollars ? Math.pow(1 + infl, scrubAge - c.age) : 1);
  const heroNomBal = heroRows.reduce((s, r) => s + r.balance * toNom(r.c), 0);
  const heroGoalNom = heroRows.reduce((s, r) => s + (r.c.goalNom || 0), 0);
  const heroGoalPct = heroGoalNom > 0 ? (heroNomBal / heroGoalNom) * 100 : null;
  const heroGoalMet = heroGoalNom > 0 && heroNomBal >= heroGoalNom - Math.max(1, heroGoalNom * 0.001);
  const combinedLabel = singleView ? "projected at age 18" : "combined, each at age 18";
  const heroContext = scrub == null ? combinedLabel : `when ${singleView ? "age" : "each is"} ${Math.round(scrub)}`;
  // Keyboard scrub over the chart (ages are whole years from the youngest shown child to 18).
  const minShownAge = Math.min(...shown.map((c) => c.age));
  const chartKeys = (e) => {
    const cur = scrub ?? 18;
    const next = { ArrowLeft: cur - 1, ArrowDown: cur - 1, ArrowRight: cur + 1, ArrowUp: cur + 1, Home: minShownAge, End: 18, Escape: 18 }[e.key];
    if (next == null) return;
    e.preventDefault();
    const a = Math.min(18, Math.max(minShownAge, next));
    setScrub(a === 18 ? null : a);
  };
  // Plain-language summary for assistive tech (the chart itself is now visual-first).
  const chartSummary = `Projected college fund growth to age 18. ${shown.map((c) => `${c.displayName}: ${fmt(c.end.principal)} contributed growing to ${fmt(c.end.balance)}${c.goal > 0 ? ` against a ${fmt(c.goal)} goal` : ""}`).join("; ")}.${!singleView ? ` Combined ${fmt(totalWealth)}, of which ${fmt(totalInterest)} is compound growth.` : ""}`;
  // Announce plan changes (not scrubbing) to screen readers, once inputs settle.
  const endTotal = shown.reduce((s, c) => s + c.end.balance, 0);
  const endPct = heroGoalNom > 0 ? shown.reduce((s, c) => s + c.end.balance * (realDollars ? Math.pow(1 + infl, c.yrs) : 1), 0) / heroGoalNom * 100 : null;
  const liveSummary = `${singleView ? "Projected" : "Combined projected"} at 18: ${fmt(endTotal)}${endPct != null ? `, ${Math.round(endPct)}% of ${singleView ? "the" : "the combined"} goal` : ""}.`;
  const [liveText, setLiveText] = useState("");
  const liveLast = useRef(liveSummary); // announce changes only (also safe under StrictMode's double effects)
  useEffect(() => {
    if (liveSummary === liveLast.current) return;
    liveLast.current = liveSummary;
    const t = setTimeout(() => setLiveText(liveSummary), 900);
    return () => clearTimeout(t);
  }, [liveSummary]);

  // State 529 tax benefit (estimate). Deductions valued at the chosen marginal rate.
  const taxInfo = taxState ? STATE_TAX[taxState] : null;
  const rateOv = taxRate != null ? taxRate / 100 : undefined;
  // Tax deductions are on actual (nominal) dollars contributed. effMonthly is already a
  // nominal deposit in both the Future-$ and Today's-$ views, so it is used directly.
  const nominalAnnual = computed.map((c) => c.effMonthly * 12);
  const taxContribTotal = nominalAnnual.reduce((a, b) => a + b, 0);
  const taxSavingYr = taxInfo ? stateTaxSaving(taxInfo, nominalAnnual, taxJoint, rateOv) : 0;
  // Lifetime: sum each year's saving while kids still contribute, so per-return caps
  // (credits, aggregate deductions) apply correctly in years children overlap.
  let taxSavingLife = 0;
  if (taxInfo) {
    const maxYr = Math.max(0, ...computed.map((c) => c.yrs));
    for (let t = 0; t < maxYr; t++) {
      taxSavingLife += stateTaxSaving(taxInfo, computed.map((c, i) => (c.yrs > t ? nominalAnnual[i] : null)).filter((x) => x != null), taxJoint, rateOv);
    }
  }

  const printGoalNom = computed.reduce((a, c) => a + (c.goalNom || 0), 0);
  const printGoalPct = printGoalNom > 0
    ? (computed.reduce((a, c) => a + c.end.balance * (realDollars ? Math.pow(1 + infl, c.yrs) : 1), 0) / printGoalNom) * 100 : null;
  const basisWord = realDollars ? "today’s" : "future";

  // "Aha" insight — the time-beats-amount lesson, drawn from the live numbers.
  const insight = useMemo(() => {
    const funded = computed.filter((c) => c.end.principal > 0 && c.yrs > 0);
    if (funded.length === 0) return null;
    const byYears = [...funded].sort((a, b) => b.yrs - a.yrs);
    const young = byYears[0], old = byYears[byYears.length - 1];
    if (rate <= 0) return null; // "the earlier you start, the more each dollar compounds" is only true with a positive return
    const ratio = (c) => c.end.balance / c.end.principal;
    // Compare only when the lesson holds in these numbers (a lump sum in the shorter plan can beat monthly deposits in the longer one).
    if (funded.length >= 2 && young.yrs !== old.yrs && ratio(young) > ratio(old)) {
      return { type: "compare", young, old,
        ym: young.end.balance / young.end.principal,
        om: old.end.balance / old.end.principal };
    }
    const c = byYears[0];
    const share = c.end.balance ? (c.end.interest / c.end.balance) * 100 : 0;
    return { type: "single", c, mult: c.end.balance / c.end.principal, share };
  }, [computed, rate]);

  function exportCSV() {
    // Excel/Sheets run text starting with = + - @ as a formula; neutralize user-typed names.
    const cell = csvCell;
    const money = (n) => Math.round(n);
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`; // local date
    const meta = [
      "Fundly college fund projection",
      `Generated,${today}`,
      `Dollar basis,${realDollars ? "Today's dollars (inflation removed)" : "Future dollars (nominal, at the time)"}`,
      `Expected annual return %,${rate}`,
      `Inflation %,${inflation}`,
      `College plan,${schoolType}`,
      `Expected financial aid %,${aidPct}`,
      ...(taxInfo ? [`State tax benefit,${taxInfo.name} ${taxJoint ? "joint" : "single"}: about ${Math.round(taxSavingYr)}/yr`] : []),
      "Note,Long-run estimate: constant return; no fees or market volatility. Educational use only.",
    ].map((l) => "# " + l.split(",").map(cell).join(","));
    const perChild = computed.map((c) =>
      "# " + [c.displayName, `age ${c.age}`, `start ${money(c.start)}`, `monthly ${money(c.effMonthly)}`,
        `college starts ${c.classYear}`, `4-yr goal ${money(c.goal)}`].map(cell).join(","));
    const year0 = new Date().getFullYear();
    const header = ["child", "age", "calendar_year", "balance", "total_contributed", "compound_growth", "monthly_contribution", "college_goal"];
    const rows = [header];
    computed.forEach((c) => c.series.forEach((p) =>
      rows.push([c.displayName, p.age, year0 + (p.age - c.age), money(p.balance), money(p.principal), money(p.interest), money(c.effMonthly), money(c.goal)])));
    const csv = "\uFEFF" + [...meta, ...perChild, "", ...rows.map((r) => r.map(cell).join(","))].join("\r\n") + "\r\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `fundly-plan-${realDollars ? "todays-dollars" : "future-dollars"}-${today}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <div className="no-print" style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 50,
        transform: showBar ? "translateY(0)" : "translateY(-100%)",
        transition: "transform .28s cubic-bezier(.4,0,.2,1)",
        background: C.barBg, backdropFilter: "blur(14px)", borderBottom: `1px solid ${C.panelEdge}`,
      }}>
        <div style={{ maxWidth: 1180, margin: "0 auto", padding: "11px clamp(16px,4vw,52px)", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", fontFamily: F.sans, fontSize: 13 }}>
          <span style={{ color: C.goldInk, fontWeight: 600 }}>◆</span>
          {computed.map((c) => (
            <BarStat key={c.i} color={c.color} ink={c.textColor} label={c.displayName} value={`${fmt(c.effMonthly)}/mo`} />
          ))}
          <span style={{ width: 1, height: 20, background: C.panelEdge }} />
          <BarStat color={C.ink} label="Combined at 18" value={fmt(totalWealth)} strong />
          <a className="tap" href="#controls" style={{ marginLeft: "auto", color: C.sub, textDecoration: "none", border: `1px solid ${C.panelEdge}`, borderRadius: 8, padding: "5px 12px", fontSize: 12, whiteSpace: "nowrap" }}>Adjust</a>
        </div>
      </div>

      <div className="screen-view" style={{ maxWidth: 1180, margin: "0 auto" }}>

        <TopNav theme={theme} setTheme={setTheme} />
        {goalPicker}
        <StaleNote stale={collegeStale()} what="college costs and state 529 rules" year={`${COLLEGE_DATA_YEAR}–${String(COLLEGE_DATA_YEAR + 1).slice(2)}`} />

        <header id="calculator" className="m-head" style={{ marginBottom: 34, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, scrollMarginTop: 20 }}>
          <div>
            <div className="hide-narrow" style={{ fontFamily: F.sans, fontSize: 12, letterSpacing: ".18em", color: C.goldInk, textTransform: "uppercase", fontWeight: 600 }}>Long-Term Growth Projection</div>
            <h1 className="m-title" style={{ fontFamily: F.serif, fontWeight: 600, fontSize: "clamp(32px,5vw,52px)", margin: "8px 0 0", lineHeight: 1.05, letterSpacing: "-.02em" }}>
              The College Fund, <span style={{ fontStyle: "italic", color: C.goldInk }}>compounding</span>.
            </h1>
            <p className="hide-narrow" style={{ color: C.sub, marginTop: 12, maxWidth: 580, fontSize: 15, lineHeight: 1.55 }}>
              Each child’s fund growing until they turn 18 — pick a college plan to set each child’s
              own goal, see how much of the balance is compound growth, and switch between future and today’s dollars.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }} className="no-print">
            {/* Primary action: sharing is the one worth surfacing */}
            <button onClick={shareScenario} style={{ background: copied ? C.jadeInk : C.goldInk, border: `1px solid ${copied ? C.jadeInk : C.goldInk}`, color: C.bg, borderRadius: 10, padding: "11px 18px", cursor: "pointer", fontWeight: 600, fontFamily: F.sans, fontSize: 13, whiteSpace: "nowrap", transition: ".15s" }}>{copied ? "✓ Link copied" : "↗ Share plan"}</button>
            {/* Everything else folds into one menu */}
            <div data-menu style={{ position: "relative" }}>
              <button ref={menuBtnRef} onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-haspopup="menu" style={{ background: "transparent", border: `1px solid ${C.panelEdge}`, color: C.ink, borderRadius: 10, padding: "11px 16px", cursor: "pointer", fontFamily: F.sans, fontSize: 13, whiteSpace: "nowrap" }}>Export ▾</button>
              {menuOpen && (
                <div role="menu" aria-label="Export" onKeyDown={(e) => menuKeys(e, () => setMenuOpen(false))} style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 12, padding: 6, minWidth: 190, zIndex: 40, boxShadow: "0 12px 30px rgba(0,0,0,.4)" }}>
                  <MenuItem onClick={() => { setMenuOpen(false); window.print(); }}>⎙&nbsp;&nbsp;Print / Save PDF</MenuItem>
                  <MenuItem onClick={() => { setMenuOpen(false); exportCSV(); }}>↓&nbsp;&nbsp;Download CSV</MenuItem>
                  {installPrompt && <MenuItem onClick={() => { setMenuOpen(false); handleInstall(); }} accent={C.jade}>⬇&nbsp;&nbsp;Install app</MenuItem>}
                </div>
              )}
            </div>
            <div style={{ width: "100%", display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: 2 }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={C.sub} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              <span className="hide-narrow">Your numbers stay in your browser — nothing is stored on a server. A share link carries your whole plan (numbers and any names) inside the link itself.</span>
              <span className="show-narrow">Nothing is stored on a server.</span>
            </div>
          </div>
        </header>

        <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 24, alignItems: "start" }} className="grid">
          <aside id="controls" className="no-print" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 18, padding: 26, position: "sticky", top: showBar ? 72 : 20, "--aside-top": showBar ? "72px" : "20px", transition: "top .28s cubic-bezier(.4,0,.2,1)", scrollMarginTop: 16 }}>
            {/* Setup */}
            <SectionLabel color={C.goldInk}>Setup</SectionLabel>
            <div style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, marginBottom: 10 }}>How many children?</div>
            <div role="group" aria-label="How many children?" style={{ display: "flex", gap: 8, marginBottom: 6 }}>
              {[1, 2, 3, 4].map((n) => {
                const active = children.length === n;
                return (
                  <button key={n} onClick={() => setCount(n)} aria-pressed={active} aria-label={`${n} ${n === 1 ? "child" : "children"}`} style={{
                    flex: 1, padding: "10px 0", borderRadius: 10,
                    border: `1px solid ${active ? C.gold : C.panelEdge}`,
                    background: active ? "rgba(229,181,103,.12)" : "transparent",
                    color: active ? C.gold : C.sub, fontFamily: F.mono, fontSize: 14,
                    fontWeight: active ? 600 : 400, cursor: "pointer", transition: ".15s",
                  }}>{n}</button>
                );
              })}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans }}>Up to {MAX_KIDS} — keeps the chart readable.</span>
              <button className="tap" onClick={resetAll} style={{ background: "transparent", border: "none", color: C.sub, cursor: "pointer", fontFamily: F.sans, fontSize: 11.5, textDecoration: "underline", padding: 0, whiteSpace: "nowrap" }}>↺ Reset</button>
            </div>

            {/* College plan — the single high-level choice that sets every child’s goal */}
            <div style={{ height: 1, background: C.panelEdge, margin: "22px 0" }} />
            <SectionLabel color={C.roseInk}>College plan</SectionLabel>
            <div style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, marginBottom: 10 }}>What are you planning for?</div>
            <div role="group" aria-label="College plan" style={{ display: "flex", gap: 6 }}>
              {Object.keys(COLLEGE).map((type) => {
                const active = schoolType === type;
                const short = type.replace(" public", "");
                return (
                  <button key={type} onClick={() => setSchoolType(type)} aria-pressed={active} aria-label={type} style={{
                    flex: 1, padding: "9px 4px", borderRadius: 9, cursor: "pointer", transition: ".15s",
                    border: `1px solid ${active ? C.rose : C.panelEdge}`,
                    background: active ? "rgba(217,140,150,.14)" : "transparent",
                    color: active ? C.roseInk : C.sub, fontFamily: F.sans, fontSize: 12.5,
                    fontWeight: active ? 600 : 400, lineHeight: 1.25,
                  }}>{short}</button>
                );
              })}
            </div>
            <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: 10, lineHeight: 1.5 }}>
              {realDollars
                ? <>Sets each child’s goal to <span style={{ color: C.ink }}>their own</span> projected 4-year cost, shown in today’s money — the future bill ({fmt(annualToday)}/yr today, grown ~{Math.round(COLLEGE_INFL * 100)}%/yr) divided back down by inflation.</>
                : <>Sets each child’s goal to <span style={{ color: C.ink }}>their own</span> projected 4-year cost — {fmt(annualToday)}/yr today, grown ~{Math.round(COLLEGE_INFL * 100)}%/yr to their college years.</>}
              {" "}Covers tuition, fees, housing, food &amp; books{aidPct > 0
                ? <> — sticker cost <strong style={{ color: C.ink }}>net of ~{aidPct}% aid</strong></>
                : " — sticker price before aid"}. Adjust any child below.
            </div>
            <div style={{ fontSize: 10.5, color: C.sub, fontFamily: F.sans, marginTop: 6 }}>
              Source: College Board, Trends in College Pricing 2026.
            </div>

            {/* Expected aid (optional) — nets grants/scholarships off the sticker goal. */}
            <div id="aid" style={{ marginTop: 16, scrollMarginTop: 80 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, marginBottom: 7 }}>
                <label style={{ fontSize: 13, color: C.ink, fontFamily: F.sans }}>Expected aid <span style={{ color: C.sub, fontSize: 11.5 }}>· optional</span></label>
                <span style={{ fontFamily: F.mono, fontSize: 13, color: aidPct > 0 ? C.jade : C.sub, fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0 }}>{aidPct}%</span>
              </div>
              <input type="range" min={0} max={80} step={5} value={aidPct} onChange={(e) => setAidPct(Number(e.target.value))} aria-label="Expected aid as percent of cost" style={{ width: "100%" }} />
              <div style={{ fontSize: 11, color: C.sub, fontFamily: F.sans, marginTop: 5, lineHeight: 1.45 }}>
                {aidPct > 0
                  ? <>Goals are <strong style={{ color: C.ink }}>net of aid</strong> — sticker cost minus ~{aidPct}%. Grants &amp; scholarships vary widely by school and income; treat this as a rough planning estimate.</>
                  : "Drag to target net cost after grants & scholarships, instead of full sticker price."}
              </div>
            </div>

            {/* Per-child controls — each child grouped in its own color-accented card,
                mirroring the result cards so the panel reads as composed, not a long form */}
            {computed.map((c) => {
              const open = !!editGoal[c.i];
              const custom = c.goalOverride != null;
              const collapsible = children.length > 2;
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
                    style={{ width: "100%", boxSizing: "border-box", background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 10, padding: "10px 12px", color: C.ink, fontFamily: F.sans, fontSize: 14, marginBottom: 18, outline: "none" }} />
                  <Field who={c.displayName || `Child ${c.i + 1}`} label="Current age" value={c.age} onChange={(v) => updateChild(c.i, { age: v })} min={0} max={17} step={1} suffix=" yrs" accent={c.color} />
                  <CurrencyInput who={c.displayName || `Child ${c.i + 1}`} label="Starting balance" hint="one-time, saved already" value={c.start} onChange={(v) => updateChild(c.i, { start: v })} base={50000} step={500} accent={c.color} />
                  <CurrencyInput who={c.displayName || `Child ${c.i + 1}`} label="Monthly contribution" hint="every month" value={c.lock && c.need != null ? Math.round(c.effMonthly) : c.monthly} onChange={(v) => updateChild(c.i, { monthly: v })} base={2000} step={25} accent={c.color} disabled={c.lock} />
                  {c.need != null && <LockRow on={c.lock} color={c.textColor} need={c.need} onClick={() => updateChild(c.i, { lock: !c.lock })} disabled={false} />}

                  {/* Per-child goal: auto from the plan, overridable */}
                  <div style={{ marginTop: 10, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 10, padding: "11px 13px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                      <span style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>Goal at 18</span>
                      <span style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                        <span style={{ fontFamily: F.mono, fontSize: 15, fontWeight: 600, color: c.textColor, fontVariantNumeric: "tabular-nums" }}>{fmt(c.goal)}</span>
                        <button className="tap" onClick={() => setEditGoal((e) => ({ ...e, [c.i]: !e[c.i] }))} style={{ background: "transparent", border: "none", color: C.sub, cursor: "pointer", fontFamily: F.sans, fontSize: 12, textDecoration: "underline", padding: 0 }}>{open ? "done" : "edit"}</button>
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: C.sub, fontFamily: F.sans, marginTop: 4 }}>
                      {custom ? "custom goal" : `${schoolType} · class of ${c.classYear}`}
                    </div>
                    {open && (
                      <div style={{ marginTop: 12 }}>
                        <CurrencyInput who={c.displayName || `Child ${c.i + 1}`} label="Set a custom goal" hint={`${basisWord} dollars`} value={c.goal} onChange={(v) => updateChild(c.i, { goalOverride: realDollars ? Math.round(v * Math.pow(1 + infl, c.yrs)) : v })} base={800000} step={5000} accent={c.color} />
                        {custom && (
                          <button onClick={() => updateChild(c.i, { goalOverride: null })} style={{ background: "transparent", border: "none", color: c.color, cursor: "pointer", fontFamily: F.sans, fontSize: 12, padding: 0, marginTop: -8 }}>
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

          <main style={{ minWidth: 0 }}>
            <a href="#controls" className="mobile-only no-print m-banner" style={{
              textDecoration: "none", marginBottom: 18, padding: "14px 16px", borderRadius: 12,
              border: `1.5px solid ${C.gold}`, background: "rgba(229,181,103,.12)",
              alignItems: "center", justifyContent: "space-between", gap: 12,
            }}>
              <span style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ color: C.ink, fontFamily: F.sans, fontSize: 15, fontWeight: 600 }}>Enter your own numbers</span>
                <span className="hide-narrow" style={{ color: C.sub, fontFamily: F.sans, fontSize: 12.5 }}>These are just example figures</span>
              </span>
              <span className="bob-arrow" style={{ color: C.goldInk, fontSize: 24, fontWeight: 700, flexShrink: 0 }}>↓</span>
            </a>
            <div className="m-basis" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
              <span className="basis-lead" style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, fontWeight: 500 }}>Show amounts in</span>
              <BasisToggle real={realDollars} onChange={setRealDollars} />
              <span className="hide-narrow" style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.4, flex: "1 1 240px", minWidth: 0 }}>
                {realDollars
                  ? `The same plan in today’s money — balances and goals divided back by ${inflation}% inflation. Your deposit and funding % don’t change; only the amounts shrink to what they’re worth now.`
                  : `The dollar amount the account will actually show in each child’s college years. Switch to Today’s $ for what that’s worth now.`}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10, flexWrap: "wrap", fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>
              <span>Assuming</span>
              <strong style={{ color: C.ink, fontWeight: 600 }}>{rate}% return</strong><span>·</span>
              <strong style={{ color: C.ink, fontWeight: 600 }}>{inflation}% inflation</strong><span className="hide-narrow">·</span>
              <strong className="hide-narrow" style={{ color: C.ink, fontWeight: 600 }}>{schoolType} plan</strong>
              <button onClick={openAssumptions} className="no-print tap" style={{ background: "transparent", border: "none", color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12.5, textDecoration: "underline", padding: 0, marginLeft: 2 }}>Edit</button>
            </div>
            <div className="no-print hide-narrow" style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 20, flexWrap: "wrap", fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>
              <span>Plan your real cost:</span>
              <button onClick={() => { const el = document.getElementById("aid"); if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); const r = el.querySelector("input[type=range]"); if (r) setTimeout(() => r.focus(), 450); } }}
                style={{ background: "transparent", border: "none", color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12.5, textDecoration: "underline", padding: 0 }}>Expected aid →</button>
              <span style={{ opacity: .45 }}>·</span>
              <button onClick={() => { setTaxOpen(true); requestAnimationFrame(() => document.getElementById("tax")?.scrollIntoView({ behavior: "smooth", block: "start" })); }}
                style={{ background: "transparent", border: "none", color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12.5, textDecoration: "underline", padding: 0 }}>State tax benefit →</button>
            </div>

            {/* One teaching insight — the headline figures now live in the chart's hero, so
                this callout keeps only the lesson the number alone doesn't tell. */}
            {insight && (
              <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "14px 20px", marginBottom: 20, display: "flex", gap: 12, alignItems: "flex-start" }}>
                <span style={{ color: C.goldInk, fontSize: 11, lineHeight: 1.9, flexShrink: 0 }}>◆</span>
                <p style={{ margin: 0, fontSize: 14.5, color: C.ink, lineHeight: 1.6 }}>
                  {insight.type === "compare" ? (
                    <>Every <strong>$1</strong> you save for <strong style={{ color: insight.young.textColor }}>{insight.young.displayName}</strong> grows to{" "}
                    <strong style={{ color: insight.young.textColor }}>${insight.ym.toFixed(2)}</strong> by age 18 — versus{" "}
                    <strong style={{ color: insight.old.textColor }}>${insight.om.toFixed(2)}</strong> for <strong style={{ color: insight.old.textColor }}>{insight.old.displayName}</strong>.{" "}
                    <span style={{ color: C.sub }}>{insight.young.yrs - insight.old.yrs} more year{insight.young.yrs - insight.old.yrs === 1 ? "" : "s"} to compound, so time matters more than amount.</span></>
                  ) : (
                    <>Every <strong>$1</strong> you save for <strong style={{ color: insight.c.textColor }}>{insight.c.displayName}</strong> grows to{" "}
                    <strong style={{ color: insight.c.textColor }}>${insight.mult.toFixed(2)}</strong> by age 18.{" "}
                    <span style={{ color: C.sub }}>The earlier you start, the more each dollar compounds.</span></>
                  )}
                </p>
              </div>
            )}

            <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 18, padding: "22px 10px 14px" }}>
              {/* HERO — the projected number is the headline and tracks the scrub (Robinhood-style). */}
              <div style={{ padding: "0 10px 14px" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
                  <span style={{ fontFamily: F.mono, fontSize: "clamp(32px, 7vw, 50px)", fontWeight: 600, color: C.ink, letterSpacing: "-.02em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{fmt(heroTotal)}</span>
                  <span style={{ fontFamily: F.sans, fontSize: 12.5, color: C.sub, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 999, padding: "3px 11px", whiteSpace: "nowrap" }}>{heroContext}</span>
                </div>
                <div style={{ marginTop: 9, fontFamily: F.sans, fontSize: 14, color: C.sub }}>
                  <span style={{ color: C.steelInk, fontWeight: 600, fontFamily: F.mono }}>{fmt(heroTotal - heroInterest)}</span> contributed · {heroInterest >= 0
                    ? <><span style={{ color: C.goldInk, fontWeight: 600, fontFamily: F.mono }}>{fmt(heroInterest)}</span> compound growth ({heroShare.toFixed(0)}%)</>
                    : <><span style={{ color: C.roseInk, fontWeight: 600, fontFamily: F.mono }}>{fmt(Math.abs(heroInterest))}</span> market loss</>}
                </div>
                {heroGoalPct != null && (
                  <div style={{ marginTop: 12, maxWidth: 440 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontFamily: F.sans, fontSize: 12.5, color: C.sub, marginBottom: 6 }}>
                      <span>{heroGoalMet
                        ? <span style={{ color: C.jadeInk, fontWeight: 600 }}>✓ {singleView ? "goal reached" : "all goals reached"}</span>
                        : <>{Math.round(heroGoalPct)}% of your {singleView ? "" : "combined "}goal</>}</span>
                      <span style={{ fontFamily: F.mono }}>{fmt(heroGoal)}</span>
                    </div>
                    <div style={{ height: 6, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 999, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${Math.min(100, heroGoalPct)}%`, background: heroGoalMet ? C.jade : C.gold, borderRadius: 999, transition: "width .2s ease" }} />
                    </div>
                    {!singleView && realDollars && (
                      <div style={{ marginTop: 6, fontSize: 11.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.45 }}>
                        Same % as Future $ — each child is measured against their own goal, so the totals here don’t divide exactly.
                      </div>
                    )}
                    {!heroGoalMet && (
                      <div style={{ marginTop: 8, fontSize: 11.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.5 }}>
                        {aidPct > 0
                          ? <>Goal is already net of ~{aidPct}% aid — you’re {Math.round(heroGoalPct)}% of the way, and small monthly increases compound fast.</>
                          : <>That goal is the <strong style={{ color: C.ink }}>full sticker price</strong>; most families pay less.{" "}
                            <button onClick={() => { const el = document.getElementById("aid"); if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); const r = el.querySelector("input[type=range]"); if (r) setTimeout(() => r.focus(), 450); } }}
                              style={{ background: "transparent", border: "none", color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 11.5, textDecoration: "underline", padding: 0 }}>Set expected aid</button>{" "}to plan your net cost.</>}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <p id="college-chart-summary" className="sr-only">{chartSummary}</p>
              <div className="sr-only" aria-live="polite">{liveText}</div>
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
                    label={{ value: "child’s age", position: "insideBottom", offset: -2, fill: C.sub, fontSize: 11 }} />
                  {/* A whisper-quiet y-scale — labels only, no axis line or gridlines — so the
                      magnitude is legible without the chart feeling like a spreadsheet. */}
                  <YAxis domain={[0, yTop]} ticks={yTickVals} tickFormatter={fmtK} axisLine={false} tickLine={false}
                    tick={{ fill: C.sub, fontSize: 11, fontFamily: F.mono, opacity: 0.65 }} width={46} />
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
                          return <text x={p.x + 9} y={p.y} dy={4} fill={shown[0].color} fontSize={12.5} fontWeight={600} fontFamily={F.sans}>{shown[0].displayName}</text>;
                        }} />
                      </Area>,
                    ]
                  ) : [lossView ? (
                    // Losing money: contributions sit above the balance, so they can't be a stacked base —
                    // draw them as a dashed line over the balance curve instead.
                    <Area key="lossp" type="monotone" dataKey={`p${shown[0].i}`} connectNulls stroke={C.steel} strokeWidth={1.5}
                      strokeDasharray="5 4" fill="none" isAnimationActive={false} dot={false} activeDot={false} />
                  ) : null, ...shown.map((c) => (
                    <Area key={c.i} type="monotone" dataKey={`c${c.i}`} name={c.displayName} stroke={c.color} strokeWidth={2.5} fill={`url(#g${c.i})`} connectNulls
                      dot={(p) => (p.index === merged.length - 1 && p.value != null)
                        ? <circle key={`end${c.i}`} cx={p.cx} cy={p.cy} r={4} fill={c.color} stroke={C.panel} strokeWidth={2} />
                        : null}
                      activeDot={{ r: 5, fill: c.color, stroke: C.panel, strokeWidth: 2 }}>
                      <LabelList dataKey={`c${c.i}`} content={(p) => {
                        if (p.index !== merged.length - 1 || p.value == null) return null;
                        return (
                          <text x={p.x + 9} y={p.y} dy={4} fill={c.color} fontSize={12.5} fontWeight={600} fontFamily={F.sans}>{c.displayName}</text>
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
                              fill={x.color} fontSize={10.5} fontWeight={600} fontFamily={F.sans}>
                              ✓ age {x.age < 1 ? "<1" : Math.round(x.age)}
                            </text>
                          );
                        }} />
                    ) : null
                  ))}
                </ComposedChart>
              </ResponsiveContainer></div>
              {/* Below the chart: a segmented control (enclosed track + raised active segment)
                  so it reads unmistakably as a tappable switch, not a legend — tap to isolate
                  a child and see its contributions-vs-growth split. A "View" label reinforces
                  it. Single child needs no switch, so just a legend. */}
              {multi ? (
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 6px 2px", flexWrap: "wrap" }}>
                  <span style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, textTransform: "uppercase", letterSpacing: ".06em" }}>View</span>
                  <div role="tablist" aria-label="Chart view" onKeyDown={arrowNav} style={{ display: "inline-flex", alignItems: "center", gap: 3, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 999, padding: 3 }}>
                    {[{ i: null, label: "Combined", color: null }, ...computed.map((c) => ({ i: c.i, label: c.displayName, color: c.color }))].map((opt) => {
                      const active = focus === opt.i;
                      return (
                        <button key={opt.i == null ? "all" : opt.i} onClick={() => setFocus(opt.i)}
                          role="tab" aria-selected={active} tabIndex={active ? 0 : -1}
                          onMouseEnter={(e) => { if (!active) e.currentTarget.style.color = C.ink; }}
                          onMouseLeave={(e) => { if (!active) e.currentTarget.style.color = C.sub; }}
                          style={{ display: "inline-flex", alignItems: "center", gap: 7, fontFamily: F.sans, fontSize: 13, fontWeight: active ? 600 : 500,
                            color: active ? C.ink : C.sub, background: active ? C.panel : "transparent",
                            border: `1px solid ${active ? C.panelEdge : "transparent"}`, boxShadow: active ? "0 1px 2px rgba(0,0,0,.07)" : "none",
                            borderRadius: 999, padding: "6px 13px", cursor: "pointer", transition: "background .15s, color .15s, box-shadow .15s" }}>
                          {opt.color && <span style={{ width: 8, height: 8, borderRadius: "50%", background: opt.color, flexShrink: 0 }} />}
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {lossView && <Legend color={C.steel} label="contributed" dashed />}
                  {anyGoalVisible && <Legend color={C.sub} label="goal" dashed />}
                </div>
              ) : (
                <div style={{ display: "flex", gap: 18, padding: "12px 10px 0", fontSize: 13, fontFamily: F.sans, flexWrap: "wrap" }}>
                  <Legend color={C.steel} label="contributed" dashed={lossView} />
                  <Legend color={computed[0]?.color || C.gold} label={lossView ? "balance" : "compound growth"} />
                  {anyGoalVisible && <Legend color={C.sub} label="goal" dashed />}
                </div>
              )}
            </div>
            {multi && !realDollars && focus == null && (
              <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginTop: 10, lineHeight: 1.45, padding: "0 4px" }}>
                The combined figure adds each child’s balance from the year <em>they</em> turn 18, so it mixes dollars from different years. Switch to <strong style={{ color: C.ink }}>Today’s $</strong> to compare them in the same purchasing power.
              </div>
            )}

            <div style={{ display: "flex", gap: 16, marginTop: 20, flexWrap: "wrap" }}>
              {computed.map((c) => (
                <ChildCard key={c.i} name={c.displayName} color={c.color} textColor={c.textColor} age={c.age} end={c.end} goal={c.goal} />
              ))}
            </div>

            <div style={{ marginTop: 14, fontSize: 11.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.5, padding: "0 2px" }}>
              A long-run estimate — it doesn’t model investment fees, market ups and downs, or financial aid beyond the % you set. Educational, not financial advice. <a href="#about" className="no-print" style={{ color: C.goldInk, textDecoration: "none" }}>More in About →</a>
            </div>

            {/* Assumptions (return + inflation) — the plan-wide knobs, placed under the
                results they drive. Collapsed by default; opens inline here. */}
            <div className="panel-card no-print" style={{ marginTop: 16, background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: showAdvanced ? "18px 22px 20px" : "16px 22px" }}>
              <button id="assumptions" onClick={() => setShowAdvanced((v) => !v)} aria-expanded={showAdvanced} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "transparent", border: "none", cursor: "pointer", padding: 0, scrollMarginTop: 16 }}>
                <span style={{ fontFamily: F.serif, fontSize: 16, color: C.ink }}>Assumptions</span>
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {!showAdvanced && <span style={{ fontFamily: F.sans, fontSize: 12.5, color: C.sub }}>{rate}% return · {inflation}% inflation</span>}
                  <Chevron open={showAdvanced} />
                </span>
              </button>
              {showAdvanced && (
                <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0 32px" }}>
                  <div>
                    <Field label="Expected annual return" value={rate} onChange={setRate} min={1} max={15} step={0.5} suffix="%" accent={C.gold} limits={[-5, 30]}
                      warn={(v) => v > 12 ? "Above long-run market history — treat as a what-if." : v < 0 ? "Negative: the account loses value each year." : null} />
                    <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: -10, lineHeight: 1.5 }}>
                      ~6–7% is a common long-run stock/bond blend; 8–10% is more aggressive (all stocks). Markets vary year to year.
                    </div>
                  </div>
                  <div>
                    <Field label="Inflation rate" value={inflation} onChange={setInflation} min={0} max={8} step={0.5} suffix="%" accent={C.steel} limits={[0, 20]}
                      warn={(v) => v > 8 ? "Well above recent history — treat as a what-if." : null} />
                    <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: -10, lineHeight: 1.5 }}>
                      Inflation is used only for the “Today’s $” view (real return {rr.toFixed(2)}%).
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* State tax benefit (optional) — estimated state income-tax saving from
                529 contributions. Collapsed by default to keep the core UI clean. */}
            <div id="tax" className="panel-card no-print" style={{ marginTop: 16, scrollMarginTop: 80, background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: taxOpen ? "18px 22px 20px" : "16px 22px" }}>
              <button onClick={() => setTaxOpen((v) => !v)} aria-expanded={taxOpen} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "transparent", border: "none", cursor: "pointer", padding: 0 }}>
                <span style={{ fontFamily: F.serif, fontSize: 16, color: C.ink, whiteSpace: "nowrap", textAlign: "left" }}>State tax benefit</span>
                <span style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "right", minWidth: 0 }}>
                  {!taxOpen && <span style={{ fontFamily: F.sans, fontSize: 12.5, color: taxState && taxSavingYr > 0 ? C.jade : C.sub, fontWeight: taxState && taxSavingYr > 0 ? 600 : 400 }}>
                    {taxState && taxSavingYr > 0 ? `≈ ${fmt(taxSavingYr)}/yr` : "estimate your state deduction"}
                  </span>}
                  <Chevron open={taxOpen} />
                </span>
              </button>
              {taxOpen && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-end" }}>
                    <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>
                      Your state
                      <select value={taxState} onChange={(e) => { setTaxState(e.target.value); setTaxRate(null); }}
                        style={{ fontFamily: F.sans, fontSize: 14, color: C.ink, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 9, padding: "9px 11px", minWidth: 180, cursor: "pointer" }}>
                        <option value="">Select your state…</option>
                        {Object.entries(STATE_TAX).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([code, info]) => (
                          <option key={code} value={code}>{info.name}</option>
                        ))}
                      </select>
                    </label>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>
                      Filing
                      <div role="group" aria-label="Filing status" style={{ display: "inline-flex", gap: 3, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 9, padding: 3 }}>
                        {[{ j: false, l: "Single" }, { j: true, l: "Married" }].map((o) => (
                          <button key={o.l} onClick={() => setTaxJoint(o.j)} aria-pressed={taxJoint === o.j}
                            style={{ fontFamily: F.sans, fontSize: 13, fontWeight: taxJoint === o.j ? 600 : 500, color: taxJoint === o.j ? C.ink : C.sub,
                              background: taxJoint === o.j ? C.panel : "transparent", border: `1px solid ${taxJoint === o.j ? C.panelEdge : "transparent"}`,
                              borderRadius: 7, padding: "7px 13px", cursor: "pointer" }}>{o.l}</button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {taxInfo && (
                    taxInfo.type === "none" ? (
                      <div style={{ marginTop: 16, fontSize: 13.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.5 }}>
                        {taxInfo.name} offers <strong style={{ color: C.ink }}>no state income-tax benefit</strong> for 529 contributions{taxInfo.note ? ` (${taxInfo.note})` : ""}. Your earnings still grow federal-tax-free.
                      </div>
                    ) : (
                      <div style={{ marginTop: 16 }}>
                        <div style={{ fontSize: 14.5, color: C.ink, fontFamily: F.sans, lineHeight: 1.55 }}>
                          In {taxInfo.name}, contributing <strong style={{ fontFamily: F.mono }}>{fmt(taxContribTotal)}/yr</strong> could save about{" "}
                          <strong style={{ color: C.jadeInk, fontFamily: F.mono }}>{fmt(taxSavingYr)}/yr</strong> in state income tax
                          {taxSavingLife > taxSavingYr ? <> — roughly <strong style={{ color: C.jadeInk, fontFamily: F.mono }}>{fmt(taxSavingLife)}</strong> over the life of your contributions</> : null}.
                        </div>
                        {taxInfo.type === "deduction" && (
                          <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: C.sub, fontFamily: F.sans, flexWrap: "wrap" }}>
                            <span>Assuming a</span>
                            <input type="number" min={0} max={TAX_RATE_MAX} step={0.1} aria-label="State marginal tax rate (percent)"
                              value={taxDraft != null ? taxDraft : taxRate != null ? taxRate : +(taxInfo.rate * 100).toFixed(2)}
                              onChange={(e) => { setTaxDraft(e.target.value); if (e.target.value !== "") setTaxRate(clampTaxRate(e.target.value)); }}
                              onBlur={() => { if (taxDraft === "") setTaxRate(null); setTaxDraft(null); }}
                              style={{ width: 62, fontFamily: F.mono, fontSize: 13, color: C.ink, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 7, padding: "5px 8px", textAlign: "right" }} />
                            <span>% state marginal rate — edit to your bracket.</span>
                          </div>
                        )}
                        <div style={{ marginTop: 10, fontSize: 11.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.45 }}>
                          {taxInfo.type === "credit"
                            ? <>{taxInfo.name} gives a credit of {+(taxInfo.pct * 100).toFixed(2)}% of contributions, up to {fmt(taxJoint ? taxInfo.maxJ : taxInfo.maxS)}/yr{taxInfo.perReturn === false ? " per child" : " per return"}.{sentence(taxInfo.note)}</>
                            : <>Deduction cap: {taxInfo.capS >= BIG ? "no cap" : `${fmt(taxJoint ? taxInfo.capJ : taxInfo.capS)}/yr${taxInfo.perReturn ? " per return" : " per child"}`}.{taxInfo.parity ? " Any state’s plan qualifies." : " Requires the in-state plan."}{sentence(taxInfo.note)}</>}
                          {" "}Estimate only — verify current rules for your situation.
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          </main>
        </div>

        <section id="how" style={{ marginTop: 64, scrollMarginTop: 20 }}>
          <SectionLabel color={C.goldInk}>How it works</SectionLabel>
          <h2 style={{ fontFamily: F.serif, fontWeight: 600, fontSize: "clamp(24px,3.5vw,34px)", margin: "4px 0 28px", letterSpacing: "-.01em" }}>One plan, a goal for each child.</h2>
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            <Step n="1" color={C.gold} title="Set each child up">
              Pick how many children, name them, and enter each one’s age, what’s saved already (a one-time
              starting balance), and how much you’ll add every month. Funds grow until age 18; the goal is the full four-year cost saved by then (growth during the college years isn’t counted, so it errs on the safe side).
            </Step>
            <Step n="2" color={C.rose} title="Choose a college plan">
              Pick a school type once. Each child gets their <em>own</em> goal — their projected 4-year cost at the
              year they actually start college, so a 4-year-old’s target is higher than a 12-year-old’s. Fine-tune any
              child’s goal individually, then flip on the lock to solve — live — for the monthly amount that hits it.
            </Step>
            <Step n="3" color={C.jade} title="Read it in your dollars">
              Switch between <em>Future $</em> (what each balance will say when the child turns 18) and <em>Today’s $</em>{" "}
              (what it’s worth in purchasing power now). The gap above your contributions is growth you never paid in.
            </Step>
          </div>
          <div className="panel-card" style={{ marginTop: 18, background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "20px 24px" }}>
            <p style={{ margin: 0, fontSize: 14, color: C.sub, lineHeight: 1.6 }}>
              <strong style={{ color: C.ink }}>Future vs. today’s dollars.</strong> A $200k balance in 18 years
              buys far less than $200k today. “Today’s $” is just a lens over the same plan: it divides each future
              balance and goal back down by inflation over the years until college, so the numbers reflect real
              purchasing power. Your monthly deposit and the funding % don’t change — only the magnitudes shrink.
            </p>
          </div>
        </section>

        <section id="about" style={{ marginTop: 56, scrollMarginTop: 20, paddingBottom: 20 }}>
          <SectionLabel color={C.jadeInk}>About</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 22 }} className="grid">
            <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "24px 26px" }}>
              <p style={{ margin: "0 0 14px", fontSize: 15, color: C.ink, lineHeight: 1.65 }}>
                Fundly is a planning visualizer for parents saving toward college — built to make compound
                growth, the most powerful force in long-term investing, something you can actually see.
              </p>
              <p style={{ margin: "0 0 16px", fontSize: 14, color: C.sub, lineHeight: 1.65 }}>
                It models a 529 plan or index-fund account with monthly contributions and monthly compounding.
                A 529’s growth is tax-free when used for education — a real edge over a taxable account that
                a flat return rate here doesn’t capture. Up to four children are shown side by side.
              </p>
              <p style={{ margin: 0, fontSize: 14, color: C.sub, lineHeight: 1.65, paddingTop: 16, borderTop: `1px solid ${C.panelEdge}` }}>
                Questions or feedback? Reach us at{" "}
                <a href="mailto:fundlysavings@gmail.com" style={{ color: C.goldInk, textDecoration: "none", fontWeight: 500 }}>fundlysavings@gmail.com</a>.
              </p>
            </div>
            <div className="panel-card no-print" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "24px 26px" }}>
              <div style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, marginBottom: 14, fontWeight: 600 }}>Good to know</div>
              <p style={{ margin: "0 0 12px", fontSize: 13.5, color: C.sub, lineHeight: 1.6 }}>
                Projections assume one steady return every year. Real markets don’t move in straight lines, and
                many 529s shift toward bonds as the child nears college — so treat this as a long-run guide, not a guarantee.
              </p>
              <p style={{ margin: "0 0 12px", fontSize: 13.5, color: C.sub, lineHeight: 1.6 }}>
                Cost estimates are rough national ballparks. This is an educational tool, not financial advice.
              </p>
              <p style={{ margin: 0, fontSize: 13.5, color: C.ink, lineHeight: 1.6 }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-1px", marginRight: 5 }}><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                <strong style={{ fontWeight: 600 }}>Private by design.</strong> <span style={{ color: C.sub }}>Your numbers stay in your browser — never sent to a server or seen by anyone, not even us. Your plan lives in the page link, which is also how sharing works. We use privacy-friendly, cookieless analytics to count visits, which never sees anything you enter.</span>
              </p>
            </div>
          </div>
          <p className="no-print" style={{ margin: "28px 0 0", textAlign: "center", fontSize: 12, color: C.sub, fontFamily: F.sans, opacity: 0.85 }}>
            Cost data: College Board, Trends in College Pricing 2026 · State tax rules as of 2026 · Fundly is an educational tool, not financial advice.
          </p>
        </section>
      </div>

      <PrintReport
        goalPct={printGoalPct} computed={computed} merged={merged} qr={qr} planUrl={planUrl}
        totalWealth={totalWealth} totalPrincipal={totalPrincipal} totalInterest={totalInterest}
        rate={rate} inflation={inflation} rr={rr} realDollars={realDollars} schoolType={schoolType} aidPct={aidPct}
        taxInfo={taxInfo} taxState={taxState} taxJoint={taxJoint} taxSavingYr={taxSavingYr} taxSavingLife={taxSavingLife}
      />
    </>
  );
}
