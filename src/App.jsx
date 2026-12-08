import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  ComposedChart, LineChart, Line, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, ReferenceDot, LabelList,
} from "recharts";

// Two themes. Series palettes are each validated colorblind-safe for their surface
// (dark on #161B22, light on #FFFFFF): normal-vision ΔE≥16, CVD ΔE≥8, contrast ≥3:1.
const DARK = {
  bg: "#0E1116", panel: "#161B22", panelEdge: "#222A35",
  ink: "#F4F1EA", sub: "#9AA3B3",
  gold: "#E5B567", jade: "#4FC2A3", steel: "#7C8698", rose: "#D98C96",
  goldInk: "#E5B567", jadeInk: "#4FC2A3", steelInk: "#7C8698", roseInk: "#D98C96",
  tipBg: "#0B0E12", barBg: "rgba(14,17,22,.82)",
  palette: ["#E5B567", "#4FC2A3", "#E0735F", "#7E82E8"],
  palInk: ["#E5B567", "#4FC2A3", "#E0735F", "#7E82E8"],
  glow: "radial-gradient(1200px 500px at 80% -10%, rgba(229,181,103,.08), transparent 60%), radial-gradient(900px 400px at -10% 110%, rgba(95,180,156,.07), transparent 60%)",
};
const LIGHT = {
  bg: "#F6F4EF", panel: "#FFFFFF", panelEdge: "#E7E2D7",
  ink: "#1C1E24", sub: "#5F6672",
  gold: "#B5801A", jade: "#17876B", steel: "#6B7483", rose: "#C65F6E",
  // Text-safe (WCAG AA, 4.5:1 on the page bg) twins of the accents; fills/lines keep the brighter tokens.
  goldInk: "#906615", jadeInk: "#157D63", steelInk: "#666F7D", roseInk: "#B53F51",
  tipBg: "#FFFFFF", barBg: "rgba(246,244,239,.85)",
  palette: ["#C0871E", "#1F9C7D", "#D14E3A", "#6A5AE0"],
  palInk: ["#906617", "#197C63", "#C3412E", "#6A5AE0"],
  glow: "radial-gradient(1200px 500px at 80% -10%, rgba(197,139,46,.07), transparent 60%), radial-gradient(900px 400px at -10% 110%, rgba(31,156,125,.06), transparent 60%)",
};
// Reassigned at the top of <App> render from theme state; module-level so the
// shared leaf components below read the active theme without prop/context plumbing.
let C = DARK;
// Self-hosted via Fontsource (imported in main.jsx) — no third-party font request.
const F = {
  serif: "'Fraunces Variable', 'Fraunces', serif",
  sans: "'Geist Variable', system-ui, sans-serif",
  mono: "'IBM Plex Mono', monospace",
};

const MAX_KIDS = 4;

// All-in cost of attendance per year, 2026-27 (College Board Trends in College Pricing 2026:
// average full-time undergraduate budget — tuition, fees, housing, food, books & transportation).
const COLLEGE = { "In-state public": 32030, "Out-of-state public": 52470, "Private": 67610 };
const COLLEGE_INFL = 0.05; // ~5%/yr, the long-run conservative planning assumption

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
const BIG = 1e9;
// perReturn:true => one household cap regardless of number of children (per-taxpayer);
// otherwise the cap is per beneficiary (each child has its own). Caps are MFJ/single
// annual contribution deductible. rate = representative marginal rate for a middle/
// upper-middle household (~$150k); flat-tax states are exact; the user can edit it.
// Verified Nov 2026 against Tax Foundation (2026 rates) and savingforcollege.com
// (benefit type, caps, per-taxpayer-vs-beneficiary). Still estimates — maintained yearly.
const STATE_TAX = {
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

// Estimated annual state tax saving from the household's 529 contributions.
// childrenAnnual = each child's yearly contribution. Caps apply per return when
// perReturn is set, otherwise per beneficiary — for both deductions and credits.
function stateTaxSaving(info, childrenAnnual, joint, rateOverride) {
  const total = childrenAnnual.reduce((a, b) => a + b, 0);
  if (!info || info.type === "none" || total <= 0) return 0;
  if (info.type === "credit") {
    const max = joint ? info.maxJ : info.maxS;
    return info.perReturn === false
      ? childrenAnnual.reduce((s, a) => s + Math.min(a * info.pct, max), 0)
      : Math.min(total * info.pct, max);
  }
  const cap = joint ? info.capJ : info.capS;
  const rate = rateOverride != null ? rateOverride : info.rate;
  const deductible = info.perReturn
    ? Math.min(total, cap)
    : childrenAnnual.reduce((s, a) => s + Math.min(a, cap), 0);
  return deductible * rate;
}

const fmt = (n) => "$" + Math.round(n).toLocaleString("en-US");
// Axis/compact money: millions get an M with one decimal only when needed ($2.2M, $1M),
// thousands get a k, below that the bare dollars — so axes never read "$2200k".
const fmtK = (n) => {
  const a = Math.abs(n);
  if (a >= 1e6) {
    const m = n / 1e6;
    return "$" + (Math.round(m * 10) % 10 === 0 ? Math.round(m) : (Math.round(m * 10) / 10)) + "M";
  }
  if (a >= 1000) return "$" + Math.round(n / 1000) + "k";
  return "$" + Math.round(n);
};

// Round "nice" axis ticks (1 / 2 / 2.5 / 5 × 10ⁿ) from 0 to a rounded-up max,
// so gridlines land on readable values instead of the auto-scaler's odd steps.
function niceTicks(max, count = 4) {
  if (!(max > 0)) return [0];
  const rough = max / count;
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  const top = Math.ceil(max / step) * step;
  const out = [];
  for (let v = 0; v <= top + step / 2; v += step) out.push(Math.round(v));
  return out;
}

// Age at which a balance series first reaches a goal (linear-interpolated between
// yearly points); null if it never does or already starts at/above the goal.
function goalCrossAge(series, goal) {
  if (!(goal > 0) || series.length < 2 || series[0].balance >= goal) return null;
  for (let i = 1; i < series.length; i++) {
    if (series[i].balance >= goal && series[i - 1].balance < goal) {
      const { age: a0, balance: b0 } = series[i - 1];
      const { age: a1, balance: b1 } = series[i];
      return b1 === b0 ? a1 : a0 + ((goal - b0) / (b1 - b0)) * (a1 - a0);
    }
  }
  return null;
}

function realRate(nominalPct, inflationPct) {
  return ((1 + nominalPct / 100) / (1 + inflationPct / 100) - 1) * 100;
}

function project(currentAge, startBalance, monthly, ratePct) {
  const months = Math.max(0, (18 - currentAge) * 12);
  const r = ratePct / 100 / 12;
  const out = [];
  let bal = startBalance, principal = startBalance;
  for (let m = 0; m <= months; m++) {
    if (m > 0) { bal = bal * (1 + r) + monthly; principal += monthly; }
    if (m % 12 === 0) {
      out.push({ age: currentAge + m / 12, balance: bal, principal, interest: bal - principal });
    }
  }
  return out;
}

function finalBalance(currentAge, startBalance, monthly, ratePct) {
  const months = Math.max(0, (18 - currentAge) * 12);
  const r = ratePct / 100 / 12;
  let bal = startBalance;
  for (let m = 1; m <= months; m++) bal = bal * (1 + r) + monthly;
  return bal;
}

function solveMonthly(currentAge, startBalance, ratePct, goal) {
  const months = Math.max(0, (18 - currentAge) * 12);
  if (months === 0) return null;
  const base = finalBalance(currentAge, startBalance, 0, ratePct);
  const perDollar = finalBalance(currentAge, startBalance, 1, ratePct) - base;
  if (perDollar <= 0) return null;
  return Math.max(0, (goal - base) / perDollar);
}

const DEFAULT_AGES = [4, 9, 6, 12];
const DEFAULT_START = [2000, 5000, 1000, 3000];
const DEFAULT_MONTHLY = [450, 400, 350, 350];
const childDefaults = (i) => ({
  name: "", age: DEFAULT_AGES[i] ?? 8, start: DEFAULT_START[i] ?? 1000,
  monthly: DEFAULT_MONTHLY[i] ?? 300, lock: false, goalOverride: null,
});

// Share a scenario via the URL hash (static-host friendly; no backend).
function encodeState(s) {
  try {
    const j = JSON.stringify(s);
    // Plain printable-ASCII JSON without "%" round-trips through the existing decoder
    // (decodeURIComponent is the identity on it) and is ~3x shorter than the URI-escaped form.
    if (/^[\x20-\x7e]*$/.test(j) && !j.includes("%")) return btoa(j);
    return btoa(encodeURIComponent(j));
  } catch { return ""; }
}
// Shared/hand-edited links are untrusted: coerce every field into its valid range.
const NAME_MAX = 24;
const numIn = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
function sanitizeBoot(o) {
  return {
    ...o,
    c: o.c.map((c, i) => {
      const d = childDefaults(i), k = c && typeof c === "object" ? c : {};
      const go = k.goalOverride == null ? null : numIn(k.goalOverride, 0, 1e10, null);
      return {
        name: typeof k.name === "string" ? k.name.slice(0, NAME_MAX) : "",
        age: Math.round(numIn(k.age, 0, 17, d.age)),
        start: Math.round(numIn(k.start, 0, 1e9, d.start)),
        monthly: Math.round(numIn(k.monthly, 0, 1e9, d.monthly)),
        lock: !!k.lock,
        goalOverride: go != null && go > 0 ? Math.round(go) : null,
      };
    }),
    a: numIn(o.a, 0, 80, 0),
  };
}
function parseHash() {
  try {
    if (typeof location !== "undefined" && location.hash.startsWith("#p=")) {
      const o = JSON.parse(decodeURIComponent(atob(location.hash.slice(3))));
      if (o && Array.isArray(o.c) && o.c.length >= 1 && o.c.length <= MAX_KIDS) return sanitizeBoot(o);
    }
  } catch { /* ignore malformed links */ }
  return null;
}
// Encoding of the default scenario — when state matches this, keep the URL clean.
const DEFAULT_ENCODED = encodeState({
  c: [childDefaults(0), childDefaults(1)], s: "In-state public", r: 8, i: 2.5, d: false, a: 0,
});

// ── Print / PDF report ──────────────────────────────────
// A dedicated, theme-independent layout (the screen UI is hidden when printing).
const P_INK = "#14110d", P_SUB = "#5d584f", P_RULE = "#d9d3c7", P_GOLD = "#a8741a", P_TINT = "#f6f2ea";
const P_COLORS = LIGHT.palette;
const P_DASH = [undefined, "7 3", "2 3", "11 3 2 3"];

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
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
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
          <div><b style={{ fontFamily: mono }}>{money(totalPrincipal)}</b> invested · <b style={{ fontFamily: mono, color: P_GOLD }}>{money(totalInterest)}</b> compound growth ({totalWealth ? Math.round((totalInterest / totalWealth) * 100) : 0}%)</div>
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

// ── UI atoms ────────────────────────────────────────────
function Field({ who, label, suffix, value, onChange, min, max, step, accent = C.gold, disabled, limits, warn }) {
  // With `limits`, the value is directly editable and may go beyond the slider's range
  // (the thumb simply pins at its end); the typed number is the source of truth.
  const [draft, setDraft] = useState(null);
  const commit = (raw) => {
    const n = parseFloat(raw);
    if (!Number.isFinite(n)) return;
    const c = Math.min(limits[1], Math.max(limits[0], Math.round(n * 100) / 100));
    onChange(c);
    return c !== n ? String(c) : null; // typed past a limit -> show the value actually used
  };
  const note = warn ? warn(value) : null;
  return (
    <div style={{ marginBottom: 20, opacity: disabled ? 0.55 : 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
        <span style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>{label}</span>
        {limits ? (
          <span style={{ fontFamily: F.mono, fontSize: 15, color: C.ink, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
            <input className="num-edit" type="text" inputMode="decimal" disabled={disabled}
              aria-label={`${who ? who + " — " : ""}${label} (type a value)`}
              value={draft ?? String(value)}
              onFocus={(e) => e.target.select()}
              onChange={(e) => { const v = e.target.value; if (/^-?\d{0,3}(\.\d{0,2})?$/.test(v)) { const snap = commit(v); setDraft(snap ?? v); } }}
              onBlur={() => setDraft(null)}
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
              style={{ width: `${Math.max(2, (draft ?? String(value)).length + 0.5)}ch` }} />{suffix}
          </span>
        ) : (
          <span style={{ fontFamily: F.mono, fontSize: 15, color: C.ink, fontVariantNumeric: "tabular-nums" }}>
            {suffix === "$" ? "$" + value.toLocaleString() : value + (suffix || "")}
          </span>
        )}
      </div>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled}
        aria-label={who ? `${who} — ${label}` : label}
        onChange={(e) => { setDraft(null); onChange(Number(e.target.value)); }}
        style={{ width: "100%", accentColor: accent, cursor: disabled ? "not-allowed" : "pointer", "--thumb": accent }} />
      {note && <div role="status" style={{ fontSize: 11.5, color: C.goldInk, fontFamily: F.sans, marginTop: 6, lineHeight: 1.45 }}>{note}</div>}
    </div>
  );
}

function CurrencyInput({ who, label, hint, value, onChange, accent = C.gold, base, step, disabled }) {
  const sliderMax = Math.max(base, Math.ceil((value || 1) / base) * base);
  const ref = useRef(null);
  const [draft, setDraft] = useState(null); // what the user is typing (keeps a trailing "." and cents)
  // Accepts "1,200", "$99.50", "  12 " — whole dollars only count, cents are rounded; commas are
  // re-inserted live, and the caret is preserved across the reformat (fixes the mobile cursor jump).
  const handleType = (e) => {
    const el = e.target;
    const prevCaret = el.selectionStart ?? el.value.length;
    const prevLen = el.value.length;
    const raw = el.value.replace(/[^0-9.]/g, "");
    const dot = raw.indexOf(".");
    const intDigits = (dot === -1 ? raw : raw.slice(0, dot)).replace(/^0+(?=\d)/, "");
    if (intDigits.length > 10) return; // cap at $9,999,999,999
    const dec = dot === -1 ? "" : raw.slice(dot + 1).replace(/\./g, "").slice(0, 2);
    const shown = (intDigits ? Number(intDigits).toLocaleString("en-US") : "") + (dot === -1 ? "" : "." + dec);
    setDraft(shown);
    onChange(Math.round(parseFloat((intDigits || "0") + (dec ? "." + dec : "")) || 0));
    requestAnimationFrame(() => {
      const node = ref.current;
      if (!node) return;
      const delta = node.value.length - prevLen;
      const pos = Math.max(0, prevCaret + delta);
      try { node.setSelectionRange(pos, pos); } catch {}
    });
  };
  return (
    <div style={{ marginBottom: 20, opacity: disabled ? 0.55 : 1 }}>
      <div style={{ marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <span style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>{label}</span>
        {hint && <span style={{ fontSize: 11, color: C.sub, fontFamily: F.sans, fontStyle: "italic" }}>{hint}</span>}
      </div>
      <div style={{ display: "flex", alignItems: "center", background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 10, padding: "9px 12px" }}>
        <span style={{ color: C.sub, fontFamily: F.mono, fontSize: 15, marginRight: 4 }}>$</span>
        <input
          ref={ref} type="text" inputMode="decimal" disabled={disabled}
          aria-label={who ? `${who} — ${label}` : label}
          value={draft ?? (value ? value.toLocaleString("en-US") : "")} placeholder="0"
          onChange={handleType} onBlur={() => setDraft(null)}
          style={{ flex: 1, minWidth: 0, background: "transparent", border: "none", outline: "none",
            color: C.ink, fontFamily: F.mono, fontSize: 15, fontVariantNumeric: "tabular-nums" }}
        />
      </div>
      <input type="range" min={0} max={sliderMax} step={step} value={Math.min(value, sliderMax)} disabled={disabled}
        aria-label={`${who ? who + " — " : ""}${label} (slider)`}
        onChange={(e) => { setDraft(null); onChange(Number(e.target.value)); }}
        style={{ width: "100%", marginTop: 10, accentColor: accent, cursor: disabled ? "not-allowed" : "pointer", "--thumb": accent }} />
    </div>
  );
}

function LockRow({ on, color, need, onClick, disabled }) {
  const label = disabled
    ? "no saving years left"
    : on
      ? `✓ locked — ${fmt(need)}/mo hits this goal`
      : `lock to hit goal · needs ${fmt(need)}/mo`;
  return (
    <button onClick={onClick} disabled={disabled} style={{
      marginTop: -4, marginBottom: 4, width: "100%", display: "flex", alignItems: "center", gap: 8,
      background: "transparent", border: "none", cursor: disabled ? "not-allowed" : "pointer",
      color: disabled ? C.sub : (on ? color : C.sub), fontFamily: F.sans, fontSize: 12.5,
      padding: "2px 0", opacity: disabled ? 0.5 : 1, textAlign: "left",
    }}>
      <span style={{ width: 30, height: 16, borderRadius: 99, background: on ? color : C.panelEdge, position: "relative", transition: ".2s", flexShrink: 0 }}>
        <span style={{ position: "absolute", top: 2, left: on ? 16 : 2, width: 12, height: 12, borderRadius: "50%", background: C.ink, transition: ".2s" }} />
      </span>
      {label}
    </button>
  );
}

function Metric({ label, value, accent, sub }) {
  return (
    <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "20px 22px", flex: "1 1 200px", minWidth: 200 }}>
      <div style={{ fontSize: 12, color: C.sub, marginBottom: 10, fontFamily: F.sans }}>{label}</div>
      <div style={{ fontFamily: F.mono, fontWeight: 600, fontSize: "clamp(20px,5.4vw,25px)", color: accent, fontVariantNumeric: "tabular-nums", lineHeight: 1.05, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: C.sub, marginTop: 8, fontFamily: F.sans }}>{sub}</div>}
    </div>
  );
}

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: C.tipBg, border: `1px solid ${C.panelEdge}`, borderRadius: 10, padding: "10px 14px", fontFamily: F.sans, fontSize: 13, boxShadow: "0 8px 24px rgba(0,0,0,.18)" }}>
      <div style={{ color: C.sub, marginBottom: 6 }}>Age {label}</div>
      {payload.filter((p) => p.value != null).map((p) => (
        <div key={p.dataKey} style={{ color: p.stroke, marginTop: 2, fontFamily: F.mono, fontVariantNumeric: "tabular-nums" }}>{p.name}: {fmt(p.value)}</div>
      ))}
    </div>
  );
}

function MenuItem({ children, onClick, accent }) {
  return (
    <button onClick={onClick} style={{
      width: "100%", textAlign: "left", background: "transparent", border: "none",
      color: accent || C.ink, cursor: "pointer", fontFamily: F.sans, fontSize: 13.5,
      padding: "10px 12px", borderRadius: 8, whiteSpace: "nowrap",
    }}
      onMouseEnter={(e) => (e.currentTarget.style.background = C.bg)}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >{children}</button>
  );
}

function BasisToggle({ real, onChange }) {
  const opt = (label, sub, active, onClick) => (
    <button className="basis-opt" onClick={onClick} style={{
      padding: "6px 14px", borderRadius: 8, border: "none", cursor: "pointer",
      background: active ? C.ink : "transparent", color: active ? C.bg : C.sub,
      fontFamily: F.sans, transition: ".15s", display: "flex", flexDirection: "column",
      alignItems: "center", gap: 1, lineHeight: 1.15,
    }}>
      <span style={{ fontSize: 13, fontWeight: active ? 600 : 500 }}>{label}</span>
      <span style={{ fontSize: 10, opacity: active ? 0.85 : 1, fontWeight: 400 }}>{sub}</span>
    </button>
  );
  return (
    <div className="basis-toggle" style={{ display: "inline-flex", gap: 2, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 10, padding: 3 }}>
      {opt("Future $", "at age 18", !real, () => onChange(false))}
      {opt("Today’s $", "in today’s money", real, () => onChange(true))}
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      const t = localStorage.getItem("fundly-theme");
      if (t === "light" || t === "dark") return t;
      return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    } catch { return "dark"; }
  });
  // Point the shared palette at the active theme for this render (read by all leaves).
  C = theme === "light" ? LIGHT : DARK;
  useEffect(() => {
    try { localStorage.setItem("fundly-theme", theme); } catch { /* ignore */ }
    try { document.querySelector('meta[name="theme-color"]')?.setAttribute("content", (theme === "light" ? LIGHT : DARK).bg); } catch { /* ignore */ }
  }, [theme]);

  const boot = useMemo(parseHash, []);
  const [children, setChildren] = useState(() =>
    boot?.c?.map((c, i) => ({ ...childDefaults(i), ...c })) ?? [childDefaults(0), childDefaults(1)]);
  const [schoolType, setSchoolType] = useState(() => COLLEGE[boot?.s] ? boot.s : "In-state public");
  const [rate, setRate] = useState(() => (typeof boot?.r === "number" && isFinite(boot.r) ? Math.min(30, Math.max(-5, boot.r)) : 8));
  const [inflation, setInflation] = useState(() => (typeof boot?.i === "number" && isFinite(boot.i) ? Math.min(20, Math.max(0, boot.i)) : 2.5));
  const [realDollars, setRealDollars] = useState(() => !!boot?.d);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [aidPct, setAidPct] = useState(() => (typeof boot?.a === "number" ? boot.a : 0)); // expected aid, % of cost
  const [taxOpen, setTaxOpen] = useState(false);
  const [qr, setQr] = useState(null);
  const [taxState, setTaxState] = useState("");  // state code, "" = not chosen
  const [taxJoint, setTaxJoint] = useState(true); // married filing jointly
  const [taxRate, setTaxRate] = useState(null);   // user override of marginal rate (%)
  const [showBar, setShowBar] = useState(false);
  const [editGoal, setEditGoal] = useState({});
  const [openKids, setOpenKids] = useState({}); // per-child expand override; default collapses extras at 3+
  const [installPrompt, setInstallPrompt] = useState(null);
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrub, setScrub] = useState(null); // age the user is scrubbing to, or null (= project to 18)
  const [focus, setFocus] = useState(null); // child index to focus, or null = all/combined

  // Close the export menu on outside click / Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e) => { if (!e.target.closest("[data-menu]")) setMenuOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);

  const resetAll = () => {
    setChildren([childDefaults(0), childDefaults(1)]);
    setSchoolType("In-state public");
    setRate(8); setInflation(2.5); setRealDollars(false); setAidPct(0);
    setEditGoal({}); setOpenKids({});
    // URL is cleaned automatically by the sync effect once state matches defaults.
  };

  // Keep the URL hash in sync so the current scenario is always shareable.
  useEffect(() => {
    const enc = encodeState({ c: children, s: schoolType, r: rate, i: inflation, d: realDollars, a: aidPct });
    // Keep the URL clean for the default scenario; only add a hash once customized.
    try {
      if (!enc || enc === DEFAULT_ENCODED) history.replaceState(null, "", location.pathname + location.search);
      else history.replaceState(null, "", `#p=${enc}`);
    } catch { /* ignore */ }
  }, [children, schoolType, rate, inflation, realDollars, aidPct]);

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
    const enc = encodeState({ c: children, s: schoolType, r: rate, i: inflation, d: realDollars, a: aidPct });
    const base = typeof window !== "undefined" ? window.location.origin + "/" : "https://fundlysavings.com/";
    return !enc || enc === DEFAULT_ENCODED ? base : `${base}#p=${enc}`;
  }, [children, schoolType, rate, inflation, realDollars, aidPct]);
  useEffect(() => {
    let dead = false;
    const t = setTimeout(() => {
      import("qrcode-generator").then((m) => {
        const q = (m.default || m)(0, "L"); q.addData(planUrl); q.make();
        const n = q.getModuleCount(); let d = "";
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c},${r}h1v1h-1z`;
        if (!dead) setQr({ d, n });
      }).catch(() => {});
    }, 500);
    return () => { dead = true; clearTimeout(t); };
  }, [planUrl]);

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
  const fourYrFuture = (yrs) => annualToday * Math.pow(1 + g, yrs) * (Math.pow(1 + g, 4) - 1) / g;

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
  // Y domain top + round scale labels from the largest shown balance, so a focused
  // curve fills the frame and the faint y-scale reads in round numbers.
  const yTickVals = niceTicks(Math.max(1, ...shown.map((c) => c.end.balance)));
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
  const heroGoal = shown.reduce((s, c) => s + (c.goal || 0), 0);
  // Funding % is computed on nominal amounts so it is identical in Future $ and Today's $
  // (summing per-child deflated figures would drift, since each child deflates by a different factor).
  const scrubAge = scrub == null ? 18 : scrub;
  const toNom = (c) => (realDollars ? Math.pow(1 + infl, scrubAge - c.age) : 1);
  const heroNomBal = heroRows.reduce((s, r) => s + r.balance * toNom(r.c), 0);
  const heroGoalNom = shown.reduce((s, c) => s + (c.goalNom || 0), 0);
  const heroGoalPct = heroGoalNom > 0 ? (heroNomBal / heroGoalNom) * 100 : null;
  const heroGoalMet = heroGoalNom > 0 && heroNomBal >= heroGoalNom - Math.max(1, heroGoalNom * 0.001);
  const combinedLabel = singleView ? "projected at age 18" : "combined, each at age 18";
  const heroContext = scrub == null ? combinedLabel : `when ${singleView ? "age" : "each is"} ${Math.round(scrub)}`;
  // Plain-language summary for assistive tech (the chart itself is now visual-first).
  const chartSummary = `Projected college fund growth to age 18. ${shown.map((c) => `${c.displayName}: ${fmt(c.end.principal)} contributed growing to ${fmt(c.end.balance)}${c.goal > 0 ? ` against a ${fmt(c.goal)} goal` : ""}`).join("; ")}.${!singleView ? ` Combined ${fmt(totalWealth)}, of which ${fmt(totalInterest)} is compound growth.` : ""}`;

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
  // "an 8% / an 11% ..." — numbers spoken with a leading vowel sound take "an".
  const rateStr = String(rate);
  const rateArticle = (rateStr.startsWith("8") || rateStr.startsWith("11") || rateStr.startsWith("18")) ? "an" : "a";

  // "Aha" insight — the time-beats-amount lesson, drawn from the live numbers.
  const insight = useMemo(() => {
    const funded = computed.filter((c) => c.end.principal > 0 && c.yrs > 0);
    if (funded.length === 0) return null;
    const byYears = [...funded].sort((a, b) => b.yrs - a.yrs);
    const young = byYears[0], old = byYears[byYears.length - 1];
    if (funded.length >= 2 && young.yrs !== old.yrs) {
      return { type: "compare", young, old,
        ym: young.end.balance / young.end.principal,
        om: old.end.balance / old.end.principal };
    }
    const c = byYears[0];
    const share = c.end.balance ? (c.end.interest / c.end.balance) * 100 : 0;
    return { type: "single", c, mult: c.end.balance / c.end.principal, share };
  }, [computed]);

  function exportCSV() {
    // Excel/Sheets run text starting with = + - @ as a formula; neutralize user-typed names.
    const cell = (v) => {
      let t = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
      return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
    };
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
    <div className="app-root" style={{
      minHeight: "100vh", background: C.bg, color: C.ink, fontFamily: F.sans,
      padding: "clamp(20px,4vw,52px)", backgroundImage: C.glow,
      transition: "background-color .25s ease, color .25s ease",
    }}>
      <style>{`
        html { scroll-behavior: smooth; }
        nav a { transition: color .15s; }
        nav a:hover { color: ${C.ink} !important; }
        a[href="#controls"]:hover { color: ${C.ink} !important; border-color: ${C.gold} !important; }
        a[href^="mailto"]:hover { text-decoration: underline !important; }
        input[type=range]{ -webkit-appearance:none; height:4px; background:${C.panelEdge}; border-radius:99px; }
        input[type=range]::-webkit-slider-thumb{ -webkit-appearance:none; width:18px; height:18px; border-radius:50%; background:var(--thumb,${C.gold}); border:3px solid ${C.bg}; box-shadow:0 0 0 1px var(--thumb,${C.gold}); cursor:pointer; }
        .chart-wrap { height: 468px; }
        @media (pointer: coarse) { .tap { display: inline-flex; align-items: center; min-height: 44px; padding-left: 8px; padding-right: 8px; box-sizing: border-box; } nav.tapnav { gap: 0 !important; } nav.tapnav .tap { padding-left: 6px; padding-right: 6px; } }
        .num-edit{ font: inherit; color: inherit; background: transparent; border: none; border-bottom: 1px dashed transparent; padding: 0 1px; margin: 0; text-align: right; outline: none; border-radius: 0; }
        .num-edit:hover:not(:disabled){ border-bottom-color: currentColor; }
        .num-edit:focus{ border-bottom: 1px solid #b07a1e; }
        @media (max-width: 880px){ .grid{ grid-template-columns: 1fr !important; } .grid aside{ position: static !important; order: 2; } .grid main{ order: 1; } .chart-wrap { height: 340px; } .basis-toggle{ display: flex !important; width: 100%; } .basis-opt{ flex: 1; padding: 10px 8px !important; } .basis-lead{ width: 100%; } }
        @media print {
          @page { size: letter; margin: 0; } /* 0 margin hides the browser's own date/URL header+footer; spacing comes from .print-report padding */
          html, body { background: #fff !important; }
          .screen-view, .no-print { display: none !important; }
          .app-root { background: #fff !important; background-image: none !important; padding: 0 !important; min-height: 0 !important; }
          .print-report { display: block !important; padding: 12mm; box-sizing: border-box; }
        }
        .print-report { display: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .mobile-only { display: none; }
        @media (max-width: 880px){ .mobile-only { display: flex; } }
        @keyframes bob { 0%,100%{ transform: translateY(0); } 50%{ transform: translateY(4px); } }
        .bob-arrow { animation: bob 1.3s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce){ .bob-arrow { animation: none; } .app-root *{ scroll-behavior: auto; } }
        :focus-visible { outline: 2px solid ${C.gold}; outline-offset: 2px; border-radius: 6px; }
        input[type=range]:focus-visible { outline-offset: 6px; }
      `}</style>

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

        <nav className="no-print tapnav" style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 30, fontFamily: F.sans, fontSize: 13, flexWrap: "wrap" }}>
          <a className="tap" href="/" aria-label="Fundly home" style={{ color: C.goldInk, fontWeight: 600, fontFamily: F.mono, textDecoration: "none" }}>◆ FUNDLY</a>
          <a className="tap" href="#calculator" style={{ color: C.sub, textDecoration: "none" }}>Calculator</a>
          <a className="tap" href="#how" style={{ color: C.sub, textDecoration: "none" }}>How it works</a>
          <a className="tap" href="#about" style={{ color: C.sub, textDecoration: "none" }}>About</a>
          <button onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
            onMouseEnter={(e) => { e.currentTarget.style.background = C.bg; e.currentTarget.style.borderColor = C.gold; e.currentTarget.style.color = C.gold; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = C.panel; e.currentTarget.style.borderColor = C.panelEdge; e.currentTarget.style.color = C.ink; }}
            style={{ marginLeft: "auto", display: "flex", alignItems: "center", justifyContent: "center", width: 38, height: 38, borderRadius: 10, border: `1px solid ${C.panelEdge}`, background: C.panel, color: C.ink, cursor: "pointer", flexShrink: 0, boxShadow: "0 1px 2px rgba(0,0,0,.05)", transition: "background .15s, border-color .15s, color .15s" }}>
            {theme === "light" ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4.2" /><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" /></svg>
            )}
          </button>
        </nav>

        <header id="calculator" style={{ marginBottom: 34, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, scrollMarginTop: 20 }}>
          <div>
            <div style={{ fontFamily: F.sans, fontSize: 12, letterSpacing: ".18em", color: C.goldInk, textTransform: "uppercase", fontWeight: 600 }}>Long-Term Growth Projection</div>
            <h1 style={{ fontFamily: F.serif, fontWeight: 600, fontSize: "clamp(32px,5vw,52px)", margin: "8px 0 0", lineHeight: 1.05, letterSpacing: "-.02em" }}>
              The College Fund, <span style={{ fontStyle: "italic", color: C.goldInk }}>compounding</span>.
            </h1>
            <p style={{ color: C.sub, marginTop: 12, maxWidth: 580, fontSize: 15, lineHeight: 1.55 }}>
              Each child’s fund growing until they turn 18 — pick a college plan to set each child’s
              own goal, see how much of the balance is compound growth, and switch between future and today’s dollars.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }} className="no-print">
            {/* Primary action: sharing is the one worth surfacing */}
            <button onClick={shareScenario} style={{ background: copied ? C.jadeInk : C.goldInk, border: `1px solid ${copied ? C.jadeInk : C.goldInk}`, color: C.bg, borderRadius: 10, padding: "11px 18px", cursor: "pointer", fontWeight: 600, fontFamily: F.sans, fontSize: 13, whiteSpace: "nowrap", transition: ".15s" }}>{copied ? "✓ Link copied" : "↗ Share plan"}</button>
            {/* Everything else folds into one menu */}
            <div data-menu style={{ position: "relative" }}>
              <button onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-haspopup="true" style={{ background: "transparent", border: `1px solid ${C.panelEdge}`, color: C.ink, borderRadius: 10, padding: "11px 16px", cursor: "pointer", fontFamily: F.sans, fontSize: 13, whiteSpace: "nowrap" }}>Export ▾</button>
              {menuOpen && (
                <div style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 12, padding: 6, minWidth: 190, zIndex: 40, boxShadow: "0 12px 30px rgba(0,0,0,.4)" }}>
                  <MenuItem onClick={() => { setMenuOpen(false); window.print(); }}>⎙&nbsp;&nbsp;Print / Save PDF</MenuItem>
                  <MenuItem onClick={() => { setMenuOpen(false); exportCSV(); }}>↓&nbsp;&nbsp;Download CSV</MenuItem>
                  {installPrompt && <MenuItem onClick={() => { setMenuOpen(false); handleInstall(); }} accent={C.jade}>⬇&nbsp;&nbsp;Install app</MenuItem>}
                </div>
              )}
            </div>
            <div style={{ width: "100%", display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: 2 }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={C.sub} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              Your numbers never leave your browser. Share links include any names you enter.
            </div>
          </div>
        </header>

        <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 24, alignItems: "start" }} className="grid">
          <aside id="controls" className="no-print" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 18, padding: 26, position: "sticky", top: 20, scrollMarginTop: 16 }}>
            {/* Setup */}
            <SectionLabel color={C.goldInk}>Setup</SectionLabel>
            <div style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, marginBottom: 10 }}>How many children?</div>
            <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
              {[1, 2, 3, 4].map((n) => {
                const active = children.length === n;
                return (
                  <button key={n} onClick={() => setCount(n)} style={{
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
            <div style={{ display: "flex", gap: 6 }}>
              {Object.keys(COLLEGE).map((type) => {
                const active = schoolType === type;
                const short = type.replace(" public", "");
                return (
                  <button key={type} onClick={() => setSchoolType(type)} style={{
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
                    {collapsible && <span className="kid-collapse-meta" style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, flexShrink: 0, marginLeft: expanded ? "auto" : 10, transition: ".2s", transform: expanded ? "rotate(90deg)" : "none" }}>▸</span>}
                  </HeaderTag>
                  <div className="kid-body" style={{ display: expanded ? "block" : "none" }}>
                  <input type="text" value={c.name} maxLength={NAME_MAX} aria-label={`Child ${c.i + 1} name`} placeholder={`Child ${c.i + 1}’s name (optional)`}
                    onChange={(e) => updateChild(c.i, { name: e.target.value })}
                    style={{ width: "100%", boxSizing: "border-box", background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 10, padding: "10px 12px", color: C.ink, fontFamily: F.sans, fontSize: 14, marginBottom: 18, outline: "none" }} />
                  <Field who={c.displayName || `Child ${c.i + 1}`} label="Current age" value={c.age} onChange={(v) => updateChild(c.i, { age: v })} min={0} max={17} step={1} suffix=" yrs" accent={c.color} />
                  <CurrencyInput who={c.displayName || `Child ${c.i + 1}`} label="Starting balance" hint="one-time, saved already" value={c.start} onChange={(v) => updateChild(c.i, { start: v })} base={50000} step={500} accent={c.color} />
                  <CurrencyInput who={c.displayName || `Child ${c.i + 1}`} label="Monthly contribution" hint="every month" value={c.lock && c.need != null ? Math.round(c.effMonthly) : c.monthly} onChange={(v) => updateChild(c.i, { monthly: v })} base={2000} step={25} accent={c.color} disabled={c.lock} />
                  {c.need != null && <LockRow on={c.lock} color={c.textColor} need={c.need} onClick={() => updateChild(c.i, { lock: !c.lock })} disabled={false} />}
                  {c.need == null && <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginBottom: 4 }}>Already 18 — no saving years left.</div>}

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
            <a href="#controls" className="mobile-only no-print" style={{
              textDecoration: "none", marginBottom: 18, padding: "14px 16px", borderRadius: 12,
              border: `1.5px solid ${C.gold}`, background: "rgba(229,181,103,.12)",
              alignItems: "center", justifyContent: "space-between", gap: 12,
            }}>
              <span style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ color: C.ink, fontFamily: F.sans, fontSize: 15, fontWeight: 600 }}>Enter your own numbers</span>
                <span style={{ color: C.sub, fontFamily: F.sans, fontSize: 12.5 }}>These are just example figures</span>
              </span>
              <span className="bob-arrow" style={{ color: C.goldInk, fontSize: 24, fontWeight: 700, flexShrink: 0 }}>↓</span>
            </a>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
              <span className="basis-lead" style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, fontWeight: 500 }}>Show amounts in</span>
              <BasisToggle real={realDollars} onChange={setRealDollars} />
              <span style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.4, flex: "1 1 240px", minWidth: 0 }}>
                {realDollars
                  ? `The same plan in today’s money — balances and goals divided back by ${inflation}% inflation. Your deposit and funding % don’t change; only the amounts shrink to what they’re worth now.`
                  : `The dollar amount the account will actually show in each child’s college years. Switch to Today’s $ for what that’s worth now.`}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10, flexWrap: "wrap", fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>
              <span>Assuming</span>
              <strong style={{ color: C.ink, fontWeight: 600 }}>{rate}% return</strong><span>·</span>
              <strong style={{ color: C.ink, fontWeight: 600 }}>{inflation}% inflation</strong><span>·</span>
              <strong style={{ color: C.ink, fontWeight: 600 }}>{schoolType} plan</strong>
              <button onClick={openAssumptions} className="no-print tap" style={{ background: "transparent", border: "none", color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12.5, textDecoration: "underline", padding: 0, marginLeft: 2 }}>Edit</button>
            </div>
            <div className="no-print" style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 20, flexWrap: "wrap", fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>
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
                  <span style={{ color: C.steelInk, fontWeight: 600, fontFamily: F.mono }}>{fmt(heroTotal - heroInterest)}</span> contributed · <span style={{ color: C.goldInk, fontWeight: 600, fontFamily: F.mono }}>{fmt(heroInterest)}</span> compound growth ({heroShare.toFixed(0)}%)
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
              <div className="chart-wrap" role="img" aria-label={chartSummary}><ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={merged} margin={{ top: 10, right: 74, left: 0, bottom: 6 }}
                  onMouseMove={(s) => { if (s && s.activeLabel != null) setScrub(Number(s.activeLabel)); }}
                  onMouseLeave={() => setScrub(null)}
                  onTouchMove={(s) => { if (s && s.activeLabel != null) setScrub(Number(s.activeLabel)); }}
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
                  {singleView ? (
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
                  ) : shown.map((c) => (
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
                  ))}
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
                  <div role="tablist" aria-label="Chart view" style={{ display: "inline-flex", alignItems: "center", gap: 3, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 999, padding: 3 }}>
                    {[{ i: null, label: "Combined", color: null }, ...computed.map((c) => ({ i: c.i, label: c.displayName, color: c.color }))].map((opt) => {
                      const active = focus === opt.i;
                      return (
                        <button key={opt.i == null ? "all" : opt.i} onClick={() => setFocus(opt.i)}
                          role="tab" aria-selected={active}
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
                  {anyGoalVisible && <Legend color={C.sub} label="goal" dashed />}
                </div>
              ) : (
                <div style={{ display: "flex", gap: 18, padding: "12px 10px 0", fontSize: 13, fontFamily: F.sans, flexWrap: "wrap" }}>
                  <Legend color={C.steel} label="contributed" />
                  <Legend color={computed[0]?.color || C.gold} label="compound growth" />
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
              <button id="assumptions" onClick={() => setShowAdvanced((v) => !v)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "transparent", border: "none", cursor: "pointer", padding: 0, scrollMarginTop: 16 }}>
                <span style={{ fontFamily: F.serif, fontSize: 16, color: C.ink }}>Assumptions</span>
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {!showAdvanced && <span style={{ fontFamily: F.sans, fontSize: 12.5, color: C.sub }}>{rate}% return · {inflation}% inflation</span>}
                  <span style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, transition: ".2s", transform: showAdvanced ? "rotate(90deg)" : "none" }}>▸</span>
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
              <button onClick={() => setTaxOpen((v) => !v)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "transparent", border: "none", cursor: "pointer", padding: 0 }}>
                <span style={{ fontFamily: F.serif, fontSize: 16, color: C.ink, whiteSpace: "nowrap", textAlign: "left" }}>State tax benefit</span>
                <span style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "right", minWidth: 0 }}>
                  {!taxOpen && <span style={{ fontFamily: F.sans, fontSize: 12.5, color: taxState && taxSavingYr > 0 ? C.jade : C.sub, fontWeight: taxState && taxSavingYr > 0 ? 600 : 400 }}>
                    {taxState && taxSavingYr > 0 ? `≈ ${fmt(taxSavingYr)}/yr` : "estimate your state deduction"}
                  </span>}
                  <span style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, transition: ".2s", transform: taxOpen ? "rotate(90deg)" : "none" }}>▸</span>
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
                      <div style={{ display: "inline-flex", gap: 3, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 9, padding: 3 }}>
                        {[{ j: false, l: "Single" }, { j: true, l: "Married" }].map((o) => (
                          <button key={o.l} onClick={() => setTaxJoint(o.j)}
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
                            <input type="number" min={0} max={13} step={0.1} aria-label="State marginal tax rate (percent)"
                              value={taxRate != null ? taxRate : +(taxInfo.rate * 100).toFixed(2)}
                              onChange={(e) => setTaxRate(e.target.value === "" ? null : Number(e.target.value))}
                              style={{ width: 62, fontFamily: F.mono, fontSize: 13, color: C.ink, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 7, padding: "5px 8px", textAlign: "right" }} />
                            <span>% state marginal rate — edit to your bracket.</span>
                          </div>
                        )}
                        <div style={{ marginTop: 10, fontSize: 11.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.45 }}>
                          {taxInfo.type === "credit"
                            ? <>{taxInfo.name} gives a credit{taxInfo.note ? ` (${taxInfo.note})` : ""}.</>
                            : <>Deduction cap: {taxInfo.capS >= BIG ? "no cap" : `${fmt(taxJoint ? taxInfo.capJ : taxInfo.capS)}/yr${taxInfo.perReturn ? " per return" : " per child"}`}.{taxInfo.parity ? " Any state's plan qualifies." : " Requires the in-state plan."}{taxInfo.note ? ` ${taxInfo.note}.` : ""}</>}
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
              starting balance), and how much you’ll add every month. Funds grow until age 18.
            </Step>
            <Step n="2" color={C.rose} title="Choose a college plan">
              Pick a school type once. Each child gets their <em>own</em> goal — their projected 4-year cost at the
              year they actually start college, so a 4-year-old’s target is higher than a 12-year-old’s. Fine-tune any
              child’s goal individually, then flip on the lock to solve — live — for the monthly amount that hits it.
            </Step>
            <Step n="3" color={C.jade} title="Read it in your dollars">
              Switch between <em>Future $</em> (what the balance will say in 18 years) and <em>Today’s $</em>{" "}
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
                <strong style={{ fontWeight: 600 }}>Private by design.</strong> <span style={{ color: C.sub }}>Your numbers stay in your browser — never sent anywhere, stored, or seen by anyone, not even us. We use privacy-friendly, cookieless analytics to count visits, which never sees anything you enter.</span>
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
    </div>
  );
}

function BarStat({ color, ink = color, label, value, strong }) {
  return (
    <span style={{ display: "flex", alignItems: "baseline", gap: 7, minWidth: 0 }}>
      <span style={{ width: 8, height: 8, borderRadius: 2, background: color, flexShrink: 0, alignSelf: "center" }} />
      <span style={{ color: C.sub, fontSize: 12, fontFamily: F.sans }}>{label}</span>
      <span style={{ color: strong ? C.ink : ink, fontWeight: strong ? 600 : 500, fontFamily: F.mono, fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </span>
  );
}

function Step({ n, color, title, children }) {
  return (
    <div className="panel-card" style={{ flex: 1, minWidth: 240, background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "24px 24px 26px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
        <span style={{ width: 32, height: 32, borderRadius: "50%", border: `1.5px solid ${color}`, color, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.mono, fontSize: 14, fontWeight: 600, flexShrink: 0 }}>{n}</span>
        <span style={{ fontFamily: F.serif, fontSize: 18, color: C.ink }}>{title}</span>
      </div>
      <p style={{ margin: 0, fontSize: 14, color: C.sub, lineHeight: 1.6 }}>{children}</p>
    </div>
  );
}

function SectionLabel({ children, color }) {
  return <div style={{ fontFamily: F.serif, fontSize: 16, color, marginBottom: 16 }}>{children}</div>;
}

function Legend({ color, label, dashed }) {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 8, color: C.sub }}>
      <span style={{ width: 14, height: 3, background: dashed ? "transparent" : color, borderTop: dashed ? `2px dashed ${color}` : "none", borderRadius: 2 }} />
      {label}
    </span>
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
      <Row label="Compounded gains" value={`${fmt(end.interest)} · ${share.toFixed(0)}%`} color={textColor} />
      {goal > 0 && (
        <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${C.panelEdge}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontFamily: F.sans, marginBottom: 8 }}>
            <span style={{ color: C.sub }}>Goal progress</span>
            <span style={{ color: metGoal ? C.jadeInk : textColor, fontFamily: F.mono, fontWeight: 600 }}>
              {metGoal ? "✓ goal reached" : `${goalPct.toFixed(0)}% there`}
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

function Row({ label, value, color, bold }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: `1px solid ${C.panelEdge}` }}>
      <span style={{ fontSize: 13, color: C.sub, fontFamily: F.sans }}>{label}</span>
      <span style={{ fontFamily: F.mono, fontSize: 14, color, fontWeight: bold ? 600 : 400, fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
  );
}
