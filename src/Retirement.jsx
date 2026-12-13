import React, { useState, useMemo, useEffect, useDeferredValue } from "react";
import {
  ComposedChart, Area, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceDot,
} from "recharts";
import {
  C, F, fmt, fmtK, niceTicks, Field, CurrencyInput, LockRow, MenuItem, ShareMenu, menuKeys, Chevron, arrowNav, BasisToggle, BarStat, Step,
  SectionLabel, Legend, TopNav, useQr, preloadQr, encodeB64, decodeB64, StaleNote,
} from "./ui.jsx";
import { RETIREMENT_DATA_YEAR, retirementStale } from "./dataFreshness.js";
import { routePreset } from "./seoRoutes.js";
import { RETIREMENT_STATES, retirementStateInfo } from "./stateTax.js";
import {
  LIMITS, SS, personDefaults, planDefaults, sanitizePlan, stripRetirementAnon, stripRetirementTemplate, simulate, sustainableSpend, claimFactor, isRetiredNow, ODDS_BAR, NAME_MAX, ownMonthly, withSaving,
} from "./retireEngine.js";
import { computeOdds } from "./oddsWorker.js";
import { csvCell, csvCommentRow } from "./collegeMath.js";
import RetirementPrint from "./RetirementPrint.jsx";

const BAR_PCT = Math.round(ODDS_BAR * 100);
// Three odds tiers, shown to the user: 85%+ on track · 70–84% borderline · under 70% at risk.
const RISK_BAR = 0.70;
const TIERS_TXT = `On track: ${BAR_PCT}%+ · borderline: ${Math.round(RISK_BAR * 100)}% to ${BAR_PCT - 1}% · at risk: under ${Math.round(RISK_BAR * 100)}%.`;

function stateSummaryNote(info, isCouple, currentRate) {
  if (!info) return null;
  const custom = Math.abs(currentRate - info.ratePct) > 0.005;
  const bits = [];
  if (custom) {
    bits.push(`Using your custom ${currentRate}% rate for wages, retirement income, and realized gains in ${info.name}.`);
  } else if (info.noIncomeTax) {
    bits.push("No state income tax.");
  } else if (info.retExempt) {
    bits.push(info.retExemptAge
      ? `The model assumes the 0% retirement-income exclusion applies once all household members reach age ${info.retExemptAge}; it applies the ${info.wageRatePct}% general rate before then. Disability, survivor, and plan-specific exceptions are not modeled.`
      : `Qualifying retirement withdrawals are modeled tax-free; a ${info.wageRatePct}% general rate applies to wages and realized gains.`);
  } else {
    bits.push(`2026 planning rate (${info.ratePct}%), editable in Assumptions for your bracket.`);
  }
  if (info.taxesSS) bits.push("Taxes some Social Security above state thresholds, which this flat rate doesn’t add.");
  if (isCouple && info.communityProp) bits.push("Community-property state (100% basis step-up on death).");
  return bits.join(" ");
}
// Odds + solvers run in a worker; a stale run is cancelled by replacing the worker.
function makeWorker() {
  try { return new Worker(new URL("./oddsWorker.js", import.meta.url), { type: "module" }); } catch { return null; }
}

// ── URL state: #r=<base64 JSON {p: plan, d: 1 for Today's $}> ──────────────────────────────────
const encodePlan = (plan, real) => encodeB64({ p: { ...plan, people: plan.people.slice(0, plan.hh) }, d: real ? 1 : 0 });
const DEFAULT_ENCODED = encodePlan(planDefaults(), true);
function parseHash() {
  try {
    if (typeof location !== "undefined" && location.hash.startsWith("#r=")) {
      const o = decodeB64(location.hash.slice(3));
      if (o && o.p && typeof o.p === "object") return { plan: sanitizePlan(o.p), real: o.d !== 0 };
    }
  } catch { /* ignore malformed links */ }
  return null;
}

const ORDERS = [
  {
    id: "conv",
    name: "Conventional",
    steps: [["Taxable", "X"], ["Pre-tax", "P"], ["Roth", "R"]],
    desc: "Spend brokerage savings first, then pre-tax accounts, saving tax-free Roth for last.",
  },
  {
    id: "smart",
    name: "Pre-tax first (to 22%)",
    steps: [["Pre-tax ≤22%", "P"], ["Taxable", "X"], ["Roth", "R"]],
    desc: "Fill up to the 22% bracket with pre-tax withdrawals before RMDs rise, then draw taxable and Roth.",
  },
  {
    id: "prop",
    name: "Proportional",
    steps: null,
    desc: "Draw proportionally from taxable, pre-tax, and Roth each year to keep taxes steady.",
  },
];
const SPEND_PRESETS = [
  { id: "lean", label: "Lean", pct: 50 },
  { id: "typical", label: "Typical", pct: 65 },
  { id: "comfortable", label: "Comfortable", pct: 80 },
];
// Fidelity's age-based savings guideline (multiples of salary): 1× at 30, 3× at 40, 6× at 50, 8× at 60, 10× at 67.
const GUIDE = [[30, 1], [40, 3], [50, 6], [60, 8], [67, 10]];
const guideMultiple = (age) => {
  if (age >= 67) return 10;
  if (age < 30) return Math.max(0, (age - 22) / 8);
  for (let i = 0; i < GUIDE.length - 1; i++) {
    const [a0, m0] = GUIDE[i], [a1, m1] = GUIDE[i + 1];
    if (age >= a0 && age <= a1) return m0 + ((m1 - m0) * (age - a0)) / (a1 - a0);
  }
  return 10;
};

// Plain text of a React node (for the print report, which can't show JSX built for the screen).
function nodeText(n) {
  if (n == null || typeof n === "boolean") return "";
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(nodeText).join("");
  if (typeof n.props?.className === "string" && /\bno-print\b/.test(n.props.className)) return "";
  return nodeText(n.props?.children);
}

function Stat({ label, value, sub, color, title }) {
  return (
    <div title={title} style={{ padding: "10px 13px", minWidth: 0 }}>
      <div className="stat-label" style={{ fontFamily: F.sans, fontSize: 10.5, letterSpacing: ".07em", textTransform: "uppercase", color: C.sub, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</div>
      <div className="stat-val" style={{ fontFamily: F.mono, fontSize: 16.5, fontWeight: 600, color, marginTop: 3, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{value}</div>
      {sub && <div className="stat-sub" style={{ fontFamily: F.sans, fontSize: 11.5, color: C.sub, marginTop: 2, lineHeight: 1.35 }}>{sub}</div>}
    </div>
  );
}

function PanelGroup({ label, children }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <div className="no-print" style={{ marginTop: 26 }}>
      <div className="group-label" style={{ marginBottom: 8, paddingLeft: 2, fontFamily: F.sans, fontSize: 11, letterSpacing: ".1em", textTransform: "uppercase", color: C.sub, fontWeight: 600 }}>{label}</div>
      <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, overflow: "hidden" }}>
        {items.map((child, idx) => (
          <div key={child.props.id || idx} style={idx > 0 ? { borderTop: `1px solid ${C.panelEdge}` } : undefined}>
            {React.cloneElement(child, { grouped: true })}
          </div>
        ))}
      </div>
    </div>
  );
}

function Panel({ id, title, summary, summaryColor, open, onToggle, grouped, children }) {
  return (
    <div id={id} className={grouped ? undefined : "panel-card no-print"} style={grouped
      ? { scrollMarginTop: 80, padding: open ? "17px 22px 20px" : "15px 22px" }
      : { marginTop: 16, scrollMarginTop: 80, background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: open ? "18px 22px 20px" : "16px 22px" }}>
      <button onClick={onToggle} aria-expanded={open} className="panel-head" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "transparent", border: "none", cursor: "pointer", padding: 0 }}>
        <span style={{ fontFamily: F.serif, fontSize: 16, color: C.ink, textAlign: "left" }}>{title}</span>
        <span className="panel-sum" style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "right", minWidth: 0 }}>
          {!open && summary && <span style={{ fontFamily: F.sans, fontSize: 12.5, color: summaryColor || C.sub }}>{summary}</span>}
          <Chevron open={open} />
        </span>
      </button>
      {open && <div style={{ marginTop: 16 }}>{children}</div>}
    </div>
  );
}

function Seg({ options, value, onChange, label, accent = C.gold, ink = C.goldInk, tint = C.goldTint }) {
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={arrowNav} style={{ display: "flex", gap: 6 }}>
      {options.map((o) => {
        const active = value === o.v;
        return (
          <button key={String(o.v)} role="radio" aria-checked={active} tabIndex={active ? 0 : -1} onClick={() => onChange(o.v)} className="seg-btn tap-ctrl"
            style={{ flex: 1, padding: "9px 6px", borderRadius: 8, cursor: "pointer", transition: ".15s", lineHeight: 1.25, justifyContent: "center", textAlign: "center",
              border: `1px solid ${active ? accent : C.controlEdge}`, background: active ? tint : "transparent",
              color: active ? ink : C.sub, fontFamily: F.sans, fontSize: 12.5, fontWeight: active ? 600 : 400 }}>{o.l}</button>
        );
      })}
    </div>
  );
}

function RTip({ active, payload, label, total }) {
  if (!active || !payload?.length) return null;
  const items = payload.filter((p) => p.value != null && p.name && !String(p.name).startsWith("_") && Math.abs(p.value) > 0.5);
  const sum = total ? items.reduce((a, p) => a + (p.dataKey === "gap" ? 0 : p.value), 0) : null; // an unfunded gap is not income
  return (
    <div style={{ background: C.tipBg, border: `1px solid ${C.panelEdge}`, borderRadius: 10, padding: "10px 14px", fontFamily: F.sans, fontSize: 13, boxShadow: "0 8px 24px rgba(0,0,0,.18)" }}>
      <div style={{ color: C.sub, marginBottom: 6 }}>Age {label}</div>
      {[...items].reverse().map((p) => (
        <div key={p.dataKey} style={{ marginTop: 2, fontFamily: F.mono, fontVariantNumeric: "tabular-nums", color: C.ink, display: "flex", gap: 8, alignItems: "baseline" }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: p.color || p.stroke, flexShrink: 0, alignSelf: "center" }} />
          <span style={{ color: C.sub, fontFamily: F.sans }}>{p.name}</span><span style={{ marginLeft: "auto", paddingLeft: 12 }}>{fmt(p.value)}</span>
        </div>
      ))}
      {total && sum != null && <div style={{ marginTop: 6, paddingTop: 6, borderTop: `1px solid ${C.panelEdge}`, fontFamily: F.mono, color: C.ink, display: "flex", justifyContent: "space-between" }}><span style={{ fontFamily: F.sans, color: C.sub }}>{total}</span><span>{fmt(sum)}</span></div>}
    </div>
  );
}

function MTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const rows = [["Strong markets (top 10%)", d.base + d.lo + d.hi], ["Typical (middle)", d.p50], ["Weak markets (bottom 10%)", d.base]];
  return (
    <div style={{ background: C.tipBg, border: `1px solid ${C.panelEdge}`, borderRadius: 10, padding: "10px 14px", fontFamily: F.sans, fontSize: 13, boxShadow: "0 8px 24px rgba(0,0,0,.18)" }}>
      <div style={{ color: C.sub, marginBottom: 6 }}>Age {d.age}</div>
      {rows.map(([k, v]) => <div key={k} style={{ marginTop: 2, display: "flex", gap: 14, justifyContent: "space-between", fontFamily: F.mono, color: C.ink }}><span style={{ fontFamily: F.sans, color: C.sub }}>{k}</span><span>{fmt(v)}</span></div>)}
    </div>
  );
}

function WhatRow({ label, value, note, pending, onApply, applyLabel }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 14, padding: "10px 0", borderTop: `1px solid ${C.panelEdge}`, fontFamily: F.sans, flexWrap: "wrap" }}>
      <span style={{ fontSize: 13.5, color: C.ink }}>{label}</span>
      <span style={{ display: "flex", alignItems: "baseline", gap: 10, marginLeft: "auto", textAlign: "right" }}>
        <span style={{ fontSize: 12, color: C.sub }}>{pending ? "checking…" : note}</span>
        <span style={{ fontFamily: F.mono, fontSize: 14, fontWeight: 600, color: C.ink, minWidth: 92 }}>{pending ? "…" : value}</span>
        {/* One click turns the answer into the plan (the odds then re-check). */}
        <span style={{ minWidth: 58, display: "inline-flex", justifyContent: "flex-end" }}>
          {!pending && onApply && <button className="tap" onClick={onApply} aria-label={applyLabel}
            style={{ background: "transparent", border: `1px solid ${C.goldInk}`, color: C.goldInk, borderRadius: 8, padding: "3px 10px", cursor: "pointer", fontFamily: F.sans, fontSize: 12, fontWeight: 600 }}>Apply</button>}
        </span>
      </span>
    </div>
  );
}

function Check({ label, value, guide, status, detail }) {
  const col = status === "ok" ? C.jadeInk : status === "warn" ? C.warnInk : C.roseInk;
  const mark = status === "ok" ? "✓" : status === "warn" ? "≈" : "!";
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "12px 0", borderTop: `1px solid ${C.panelEdge}` }}>
      <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: "50%", border: `1.5px solid ${col}`, color: col, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>{mark}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
          <span style={{ fontFamily: F.sans, fontSize: 14, color: C.ink, fontWeight: 600 }}>{label}</span>
          <span style={{ fontFamily: F.mono, fontSize: 14, color: col, fontWeight: 600 }}>{value}</span>
        </div>
        <div style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, marginTop: 3, lineHeight: 1.5 }}>{guide}{detail ? <> {detail}</> : null}</div>
      </div>
    </div>
  );
}

export default function RetirementPlanner({ theme, setTheme, goalPicker, onPlanHash }) {
  const boot = useMemo(parseHash, []);
  const preset = useMemo(() => (boot ? null : routePreset()), [boot]);
  const [plan, setPlan] = useState(() => {
    if (boot?.plan) return boot.plan;
    const base = planDefaults();
    if (!preset || preset.goal !== "retirement") return base;
    const next = { ...base };
    if (preset.hh === 2) {
      next.hh = 2;
      next.jointTaxable = base.people[0].taxable + base.people[1].taxable;
      next.people = next.people.map((p, idx) => (idx < 2 ? { ...p, taxable: 0 } : p));
    }
    if (preset.retAge != null) next.people = next.people.map((p, idx) => (idx === 0 ? { ...p, retAge: preset.retAge, ssYears: Math.min(35, Math.max(10, preset.retAge - 22)) } : p));
    return next;
  });
  const [real, setReal] = useState(() => (boot ? boot.real : true));
  const [view, setView] = useState("balance");
  const [scrub, setScrub] = useState(null); // age under the pointer on the Savings chart (the hero follows it)
  const [open, setOpen] = useState(() => {
    const p = preset?.openPanel;
    return p && p !== "ss" ? { [p]: true } : {};
  });
  const [pin, setPin] = useState(null); // pinned baseline for "compare to before" deltas (this visit only)
  const [tableYears, setTableYears] = useState("ret"); // year-by-year table: retirement years first
  const [tableEnd, setTableEnd] = useState(false);
  // Re-check the "more below" fade whenever the table opens or its rows change (a short table needs none).
  const measureTable = (reset) => {
    const el = document.getElementById("yby");
    if (!el) return;
    if (reset) el.scrollTop = 0;
    setTableEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 4);
  };
  useEffect(() => measureTable(true), [tableYears, open.table]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ssOpen, setSsOpen] = useState(() => (preset?.openPanel === "ss" ? { on: true } : {}));
  const [indivTaxOpen, setIndivTaxOpen] = useState(() => !!(plan.hh === 2 && (plan.people[0].taxable > 0 || plan.people[1].taxable > 0)));
  const [menuOpen, setMenuOpen] = useState(false);
  const [qrRequested, setQrRequested] = useState(false);
  const menuBtnRef = React.useRef(null);
  const [showBar, setShowBar] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const tog = (k) => setOpen((o) => ({ ...o, [k]: !o[k] }));

  const hh = plan.hh;
  const setP = (i, patch) => setPlan((pl) => {
    const people = pl.people.map((p, j) => {
      if (j === i) {
        const np = { ...p, ...patch };
        if ("preTax" in patch && !("rule55" in patch)) np.rule55 = Math.min(np.rule55 || 0, np.preTax);
        if ("rule55" in patch) np.rule55 = Math.min(np.preTax, Math.max(0, np.rule55 || 0));
        const wasRetired = isRetiredNow(p);
        // Already collecting with a typed check: the check is the fact, so keep it fixed when the start age moves.
        if ("claimAge" in patch && !("ssPia" in patch) && p.ssMode === "manual" && p.claimAge <= p.age && np.claimAge <= np.age) {
          const cf = (a) => claimFactor(Math.min(70, Math.max(62, a)));
          np.ssPia = Math.min(12000, (p.ssPia * cf(p.claimAge)) / cf(np.claimAge)); // sanitizePlan's cap
        }
        if ("age" in patch && wasRetired && !("retAge" in patch)) np.retAge = np.age;
        else if (!("retAge" in patch && patch.retAge === np.age) && np.retAge <= np.age) np.retAge = Math.min(Math.max(np.age + 1, 40), Math.max(80, np.age + 1));
        const priorYearsGuess = Math.min(35, Math.max(10, p.retAge - 22));
        if (np.retAge !== p.retAge && p.ssYears === priorYearsGuess) np.ssYears = Math.min(35, Math.max(10, np.retAge - 22));
        if (isRetiredNow(np)) np.lock = false;
        return np;
      }
      // Only one "make it last" lock at a time.
      return patch.lock ? { ...p, lock: false } : p;
    });
    // The surviving-spouse test can't have someone die before their current age, and planTo stays past the youngest age.
    const stress = pl.stress && people[pl.stress.who] && pl.stress.age < people[pl.stress.who].age ? { ...pl.stress, age: people[pl.stress.who].age } : pl.stress;
    const minAge = Math.min(...people.slice(0, pl.hh).map((q) => q.age));
    const planTo = pl.planTo <= minAge ? Math.min(110, minAge + 1) : pl.planTo;
    return { ...pl, people, stress, planTo };
  });
  const setPl = (patch) => setPlan((pl) => ({ ...pl, ...patch }));
  const retStateInfo = retirementStateInfo(plan.retState);
  const applyRetState = (code) => {
    const info = retirementStateInfo(code);
    if (!info) {
      setPlan((pl) => ({ ...pl, retState: "", stateTax: planDefaults().stateTax, basisStepUp: "common" }));
      return;
    }
    setPlan((pl) => ({
      ...pl,
      retState: info.code,
      stateTax: info.ratePct,
      basisStepUp: info.communityProp ? "community" : "common",
    }));
  };
  // Names for the live (not deferred) plan, for controls that can render a render before the deferred plan catches up.
  const pn = (i) => plan.people[i]?.name.trim() || (i === 0 ? "You" : "Partner");
  const pdies = (i) => (i === 0 && !plan.people[0]?.name.trim() ? `${pn(i)} die` : `${pn(i)} dies`);
  const setCount = (nextN) => {
    if (nextN === plan.hh) return;
    const def0 = personDefaults(0).taxable, def1 = personDefaults(1).taxable;
    if (nextN === 2) {
      const isFreshDefault = (plan.jointTaxable || 0) === 0 && plan.people[0].taxable === def0 && plan.people[1].taxable === def1;
      setIndivTaxOpen(!isFreshDefault && (plan.people[0].taxable > 0 || plan.people[1].taxable > 0));
      setPlan((pl) => {
        if ((pl.jointTaxable || 0) === 0 && pl.people[0].taxable === def0 && pl.people[1].taxable === def1) {
          return {
            ...pl, hh: 2, jointTaxable: def0 + def1,
            people: pl.people.map((q, j) => (j < 2 ? { ...q, taxable: 0 } : q)),
          };
        }
        return { ...pl, hh: 2 };
      });
      return;
    }
    setIndivTaxOpen(false);
    setPlan((pl) => {
      if (pl.jointTaxable === def0 + def1 && pl.people[0].taxable === 0 && pl.people[1].taxable === 0) {
        return {
          ...pl, hh: 1, jointTaxable: 0,
          people: pl.people.map((q, j) => (j === 0 ? { ...q, taxable: def0 } : j === 1 ? { ...q, taxable: def1 } : q)),
        };
      }
      const carry = pl.people[0].taxable + (pl.jointTaxable || 0);
      return {
        ...pl, hh: 1, jointTaxable: 0,
        people: pl.people.map((q, j) => (j === 0 ? { ...q, taxable: carry } : q)),
      };
    });
  };
  const resetAll = () => { setPlan(planDefaults()); setReal(true); setOpen({}); setSsOpen({}); setIndivTaxOpen(false); setPin(null); setView("balance"); setScrub(null); };

  // ── URL sync, print title, install prompt, sticky bar ──────────────────────────
  useEffect(() => {
    const enc = encodePlan(plan, real);
    try {
      if (!enc || enc === DEFAULT_ENCODED) history.replaceState(null, "", location.pathname + location.search);
      else history.replaceState(null, "", `#r=${enc}`);
    } catch { /* ignore */ }
    onPlanHash?.(!enc || enc === DEFAULT_ENCODED ? "" : `#r=${enc}`); // the shell restores it after a goal switch
  }, [plan, real]); // eslint-disable-line react-hooks/exhaustive-deps
  const { planUrl, anonUrl, templateUrl, qrUrl, isDefaultPlan, isExampleNumbers } = useMemo(() => {
    const enc = encodePlan(plan, real);
    const encReal = encodePlan(plan, true);
    const aEnc = encodePlan(stripRetirementAnon(plan), real);
    const tEnc = encodePlan(stripRetirementTemplate(plan), real);
    const base = typeof window !== "undefined" ? window.location.origin + "/" : "https://fundlysavings.com/";
    const isDef = !enc || enc === DEFAULT_ENCODED;
    return {
      isDefaultPlan: isDef,
      isExampleNumbers: !encReal || encReal === DEFAULT_ENCODED,
      planUrl: isDef ? `${base}s/plan/#retirement` : `${base}s/plan/#r=${enc}`,
      anonUrl: !aEnc || aEnc === DEFAULT_ENCODED ? `${base}s/anon/#retirement` : `${base}s/anon/#r=${aEnc}`,
      templateUrl: !tEnc || tEnc === DEFAULT_ENCODED ? `${base}s/template/#retirement` : `${base}s/template/#r=${tEnc}`,
      qrUrl: isDef ? `${base}s/qr/#retirement` : `${base}s/qr/#r=${enc}`,
    };
  }, [plan, real]);
  const qr = useQr(qrUrl, menuOpen || qrRequested);
  useEffect(() => {
    let prev = document.title;
    const before = () => { setQrRequested(true); prev = document.title; const d = new Date(); document.title = `Fundly Retirement Plan ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const after = () => { document.title = prev; };
    window.addEventListener("beforeprint", before); window.addEventListener("afterprint", after);
    return () => { window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e) => { if (!e.target.closest("[data-menu]")) setMenuOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") { setMenuOpen(false); menuBtnRef.current?.focus(); } };
    // Keyboard users land on the first item.
    requestAnimationFrame(() => document.querySelector('[data-menu] [role="menuitem"]')?.focus());
    document.addEventListener("click", onClick); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);
  useEffect(() => {
    const onScroll = () => setShowBar(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const onBIP = (e) => { e.preventDefault(); setInstallPrompt(e); };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", onBIP); window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onBIP); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  async function handleInstall() { if (!installPrompt) return; installPrompt.prompt(); await installPrompt.userChoice; setInstallPrompt(null); }

  // ── The model. Heavy work runs on a deferred copy so sliders stay responsive. ──
  const dplan = useDeferredValue(plan);
  // Market odds and the 85%-odds solvers run in a worker once the inputs settle (350 ms), so sliders stay smooth.
  const [odds, setOdds] = useState({ for: null, mc: null, needs: [], earliest: undefined, partial: true });
  const workerRef = React.useRef(null);
  const busyRef = React.useRef(false);
  const reqRef = React.useRef(0);
  const noWorkerRef = React.useRef(false);
  useEffect(() => () => workerRef.current?.terminate(), []);
  useEffect(() => {
    const plan = dplan;
    const tid = setTimeout(() => {
      const id = ++reqRef.current;
      const onResult = (r) => { if (r.id !== id) return; if (!r.partial) busyRef.current = false; setOdds({ for: plan, mc: r.mc, needs: r.needs, earliest: r.earliest, spend85: r.spend, partial: r.partial }); };
      const inPlace = () => computeOdds(plan, (r) => onResult({ id, ...r })); // no usable Worker: compute here
      if (noWorkerRef.current) { inPlace(); return; }
      if (busyRef.current && workerRef.current) { workerRef.current.terminate(); workerRef.current = null; }
      if (!workerRef.current) workerRef.current = makeWorker();
      if (!workerRef.current) { noWorkerRef.current = true; inPlace(); return; }
      workerRef.current.onmessage = (e) => onResult(e.data);
      // A module worker that can't load fires "error" instead of throwing (e.g. Firefox before 114):
      // stop using workers for this visit and answer this request in place, so odds never hang on "Checking…".
      workerRef.current.onerror = (ev) => {
        ev?.preventDefault?.();
        try { workerRef.current?.terminate(); } catch { /* ignore */ }
        workerRef.current = null; busyRef.current = false; noWorkerRef.current = true;
        if (reqRef.current === id) inPlace();
      };
      busyRef.current = true;
      workerRef.current.postMessage({ id, plan });
    }, 350);
    return () => clearTimeout(tid);
  }, [dplan]);
  const fresh = odds.for === dplan;
  const needs = dplan.people.slice(0, dplan.hh).map((_, k) => odds.needs?.[k]); // latest known, even while updating; { monthly, annual, defPct, otherMo, pctPay } | null | undefined
  const needsKey = JSON.stringify(needs.map((x) => (x === undefined ? "…" : x))); // undefined (still solving) must differ from null (unreachable)
  // A lock whose answer can't be reached (e.g. spending raised sky-high) is cleared, so it can't silently re-engage later.
  useEffect(() => { needs.forEach((nd, k) => { if (nd === null && dplan.people[k]?.lock) setP(k, { lock: false }); }); }, [needsKey]); // eslint-disable-line
  const solversPending = !fresh || odds.partial;
  const earliestAll = fresh && !odds.partial ? (odds.earliest || []) : []; // per person; undefined while solving
  const earliest = earliestAll[0];
  const spend85 = fresh && !odds.partial ? odds.spend85 : undefined;
  const calc = useMemo(() => {
    const n = dplan.hh;
    const eff = {
      ...dplan,
      people: dplan.people.map((p, k) => (k < n && p.lock && needs[k] != null ? withSaving(p, needs[k]) : p)),
    };
    const res = simulate(eff);
    const sustain = sustainableSpend(eff);
    return { eff, res, sustain };
  }, [dplan, needsKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const { eff, res, sustain } = calc;
  // Lazy withdrawal-order comparison: only run the other 2 simulations when the Strategy panel is open.
  const orders = useMemo(() => {
    if (!open.strategy) return [];
    return ORDERS.map((o) => ({ ...o, r: o.id === eff.order ? res : simulate({ ...eff, order: o.id }) }));
  }, [open.strategy, eff, res]);
  const mc = odds.mc, mcStale = !fresh;
  const mcSims = mc?.sims ?? 500;
  const ssCompare = useMemo(() => {
    if (!ssOpen.on) return null;
    // First person still deciding, preferring one whose benefit can still start before 70 (same pick as the claim tip).
    const deciding = eff.people.slice(0, eff.hh).map((p, k) => p.claimAge > p.age ? k : -1).filter((k) => k >= 0);
    const q = deciding.find((k) => res.ssStart[k] < 70) ?? (deciding.length ? deciding[0] : -1);
    if (q < 0) return [];
    const out = [62, 65, 67, 70].filter((a) => a > eff.people[q].age || a === 70).map((a) => {
      const pl = { ...eff, people: eff.people.map((p, k) => (k < eff.hh && p.claimAge > p.age ? { ...p, claimAge: Math.max(a, Math.min(70, p.age + 1)) } : p)) };
      const r = simulate(pl, { keepRows: false });
      return { who: q, age: a, nom: Math.max(a, Math.min(70, eff.people[q].age + 1)), start: r.ssStart[q], starts: r.ssStart.slice(0, eff.hh),
        monthly: r.pia[q] * claimFactor(r.ssStart[q]), spend: sustainableSpend(pl), end: r.endTotal, ok: r.ok };
    });
    // Claiming before you stop working just starts the check at retirement: show each effective start once,
    // in order of start age. `delayed` = some claim age was pushed back to the retirement age (for the note).
    const starts = [...new Set(out.map((r) => r.start))].sort((x, y) => x - y);
    const matches = (r) => r.starts.every((s, k) => s === res.ssStart[k]); // the scenario the plan already has
    const rowsOut = starts.map((st) => out.find((r) => r.start === st && r.age === eff.people[q].claimAge && matches(r)) || out.find((r) => r.start === st && r.age === st && matches(r)) || out.find((r) => r.start === st && matches(r)) || out.find((r) => r.start === st && r.age === st) || out.find((r) => r.start === st));
    const pushed = Math.min(SS.fra, eff.people[q].retAge); // claims before 67 start at retirement or 67 (earnings test ends at FRA)
    rowsOut.delayed = out.some((r) => r.start > r.nom && r.start === pushed) ? pushed : null;
    return rowsOut;
  }, [ssOpen.on, eff, res]);

  // ── Derived display values ──
  const n = eff.hh;
  const people = eff.people.slice(0, n);
  const infl = eff.infl / 100;
  const dfl = (t) => (real ? Math.pow(1 + infl, -t) : 1);
  const rows = res.rows;
  const fr = res.firstRet ?? { t: res.T, total: res.endTotal, age: res.endAge, P: 0, R: 0, X: 0 };
  const retired = !!res.firstRet;
  const lensSpend = (x) => (real ? x : x * Math.pow(1 + infl, fr.t));
  const own = people[0].name.trim() ? `${people[0].name.trim()}’s` : "your";
  const nm = (i) => people[i]?.name.trim() || (i === 0 ? "You" : "Partner");
  const poss = (i) => (n === 1 || (i === 0 && !people[0].name.trim()) ? "your" : `${nm(i)}’s`); // "your" / "Sam’s" / "Partner’s"
  const youI = (i) => i === 0 && !people[0].name.trim(); // an unnamed first person reads as "You"
  const dies = (i) => (youI(i) ? `${nm(i)} die` : `${nm(i)} dies`);
  const cap1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const pcol = (i) => (i === 0 ? C.palette[0] : C.palette[2]);
  const pink = (i) => (i === 0 ? C.palInk[0] : C.palInk[2]);
  const bucket = { P: C.palette[3], R: C.palette[1], X: C.steel };
  // Earnings get their own near-ink neutral so they can't be confused with the grey of taxable savings.
  const mixHex = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, "0")).join("");
  const earnColor = mixHex(C.ink, C.bg, 0.8);
  const age0 = people[0].age;
  const heroValue = fr.total * dfl(fr.t);
  const totalIncome = people.reduce((a, p) => a + p.income, 0);
  const allRetiredNow = people.every((p) => isRetiredNow(p));
  const saveRow = rows[0];
  const savedYr = saveRow ? saveRow.contribPre + saveRow.contribRoth + saveRow.contribTaxable + saveRow.employer + saveRow.saverMatch : 0;
  const workingNow = !!saveRow && !allRetiredNow;
  const saveRate = workingNow && saveRow.wages > 0 ? (savedYr / saveRow.wages) * 100 : null;
  const matchRate = workingNow && saveRow.wages > 0 ? (saveRow.employer / saveRow.wages) * 100 : 0;
  const target = eff.spend;
  const fundedPct = target > 0 ? Math.min(999, (sustain / target) * 100) : 100;
  const depletedAge = res.depletedT != null ? age0 + res.depletedT : null;
  const succ = mc ? mc.success : null;
  const succPct = succ == null ? null
    : succ < RISK_BAR ? Math.min(Math.round(RISK_BAR * 100) - 1, Math.round(succ * 100))
    : succ < ODDS_BAR ? Math.min(BAR_PCT - 1, Math.round(succ * 100))
    : Math.round(succ * 100);
  const succLabel = succ == null ? "…" : succ > 0.995 ? ">99%" : succ < 0.005 ? "<1%" : `${succPct}%`;
  // The plan ends when the younger person reaches the plan age; say whose age that is.
  const yi = n === 2 && people[1].age < people[0].age ? 1 : 0;
  const gap2 = n === 2 ? Math.abs(people[1].age - people[0].age) : 0;
  const untilTxt = n === 2
    ? (gap2 === 0 ? `until you’re both ${eff.planTo}` : `until ${youI(yi) ? "you’re" : `${nm(yi)} is`} ${eff.planTo} (${youI(1 - yi) ? "you’ll be" : `${nm(1 - yi)} will be`} ${eff.planTo + gap2})`)
    : `to age ${eff.planTo}`;
  const untilDetail = eff.stress && n === 2 ? `through the plan (${dies(eff.stress.who)} at ${eff.stress.age})` : untilTxt;
  const verdict = !res.ok
    ? { kind: "short", color: C.roseInk, label: "Short of the goal", detail: `Savings run out around ${n === 2 ? `${own} age` : "age"} ${depletedAge}, at ${fmt(lensSpend(target))}/yr of lifestyle spending.` }
    : succ == null
      ? { kind: "ok", color: C.jadeInk, label: "Lasts at a steady return", detail: `Lasts ${untilDetail}. Checking how it holds up in bad markets…` }
      : succ >= ODDS_BAR
      ? { kind: "ok", color: C.jadeInk, label: "On track", detail: `Lasts ${untilDetail} at a steady return, and in ${succLabel} of 500 simulated markets.` }
      : succ >= RISK_BAR
      ? { kind: "warn", color: C.warnInk, label: "Borderline", detail: `Lasts ${untilDetail} at a steady return, and in ${succLabel} of 500 simulated markets.` }
      : { kind: "risk", color: C.roseInk, label: "At risk in bad markets", detail: `Lasts ${untilDetail} at a steady return, but only in ${succLabel} of 500 simulated markets.` };
  const verdictFill = verdict.kind === "ok" ? C.jade : verdict.kind === "warn" ? C.warn : C.rose;
  const verdictPlain = verdict.label;
  const p0Working = !isRetiredNow(people[0]);
  const atToday = fr.t === 0;

  // balance chart data
  const chartData = useMemo(() => rows.map((r) => {
    const d = dfl(r.t);
    return { age: r.age, year: r.year, P: r.P * d, R: r.R * d, X: r.X * d };
  }), [rows, real, infl]);
  const incomeData = useMemo(() => rows.filter((r) => r.t >= fr.t && r.need > 0).map((r) => {
    const d = dfl(r.t);
    return { age: r.age, ss: r.ss * d, pension: r.pension * d, earn: Math.max(0, r.netWork) * d, wP: r.wP * d, wR: r.wR * d, wX: r.wX * d, gap: r.shortfall * d, surplus: r.surplus || 0, line: (r.need + r.tax) * d, tax: r.tax * d, fed: r.fedTax * d, state: r.stateTax * d, pen: r.penalty * d };
  }), [rows, real, infl, fr.t]);
  const mcData = useMemo(() => (mc?.bands ?? []).map((b, t) => {
    const d = dfl(t);
    return { age: age0 + t, base: b.p10 * d, lo: (b.p50 - b.p10) * d, hi: (b.p90 - b.p50) * d, p50: b.p50 * d };
  }), [mc, real, infl, age0]);

  const scrubRow = view === "balance" && scrub != null ? chartData.find((d) => d.age === scrub) : null;
  const hasB = { P: chartData.some((d) => d.P > 0.5), R: chartData.some((d) => d.R > 0.5), X: chartData.some((d) => d.X > 0.5) };
  const hasI = Object.fromEntries(["ss", "pension", "earn", "wP", "wR", "wX", "gap", "fed", "state", "pen"].map((k) => [k, incomeData.some((d) => d[k] > 0.5)]));
  const yMaxOf = (arr) => Math.max(1, ...arr);
  const balTop = niceTicks(yMaxOf(chartData.map((d) => d.P + d.R + d.X)));
  const incTop = niceTicks(yMaxOf(incomeData.map((d) => Math.max(d.ss + d.pension + d.earn + d.wP + d.wR + d.wX + d.gap, d.line))));
  const taxTop = niceTicks(yMaxOf(incomeData.map((d) => d.fed + d.state + d.pen)));
  const mcTop = niceTicks(yMaxOf(mcData.map((d) => d.base + d.lo + d.hi)));
  const ticksFor = view === "balance" ? balTop : view === "income" ? incTop : view === "taxes" ? taxTop : mcTop;
  const yTop = ticksFor.length ? ticksFor[ticksFor.length - 1] : 1;
  // Direct labels for the Savings bands (college labels its lines too): placed mid-band at the balance peak,
  // kept away from the edges, and only where the band is tall enough to hold the text.
  const bandLabels = (() => {
    if (!chartData.length) return [];
    // Pick a point in the widest part of the chart that isn't on the dashed "retire" line or an edge:
    // the thickest total among ages 12–85% across, skipping a few years around retirement.
    const lo = age0 + res.T * 0.12, hi = age0 + res.T * 0.85, gapYrs = Math.max(3, Math.round(res.T * 0.08));
    const cands = chartData.filter((d) => d.age >= lo && d.age <= hi && !(retired && Math.abs(d.age - fr.age) < gapYrs));
    const pk = (cands.length ? cands : chartData).reduce((a, d) => (d.P + d.R + d.X > a.P + a.R + a.X ? d : a), (cands.length ? cands : chartData)[0]);
    const out = []; let base = 0;
    [["X", "Taxable", bucket.X], ["R", "Roth", bucket.R], ["P", "Pre-tax", bucket.P]].forEach(([k, l, c]) => {
      const v = pk[k];
      if (v > yTop * 0.075) out.push({ x: pk.age, y: base + v / 2, l, c });
      base += v;
    });
    return out;
  })();

  // first retirement year facts
  // First year in which every living partner has stopped working (excluding a partner who dies before retiring in the survivor test).
  const diesAt = (i) => (n === 2 && eff.stress && eff.stress.who === i ? eff.stress.age : Infinity);
  const retOffsets = people.map((p, i) => (p.retAge <= diesAt(i) ? Math.max(0, p.retAge - p.age) : null)).filter((x) => x != null);
  const rawFt = retOffsets.length ? Math.max(...retOffsets) : res.T;
  const ft = rawFt < res.T ? rawFt : fr.t;
  const fyRow = ft < res.T ? rows[ft] : null;
  const d0 = (t) => Math.pow(1 + infl, -t);
  const peakRow = rows[Math.max(0, fr.t - 1)];
  // Checkpoints use the first year every living partner is retired AND collecting Social Security, so bridge years
  // (retired, benefits not started yet) don't make every early retiree "fail".
  const ssOffsets = people.map((p, i) => (res.ssStart[i] <= diesAt(i) ? Math.max(0, res.ssStart[i] - p.age) : null)).filter((x) => x != null);
  const rawSsT = Math.max(rawFt, ...ssOffsets);
  const ssT = rawSsT < res.T ? rawSsT : null;
  const ckRow = ssT != null ? rows[ssT] : null;
  const ckGross = ckRow ? (ckRow.need || 0) + (ckRow.tax || 0) : 0;
  const ckSavings = ckRow ? (ckRow.wP || 0) + (ckRow.wR || 0) + (ckRow.wX || 0) : 0;
  const ckAge = ckRow ? ckRow.age : null;
  const replace = retired && peakRow?.wages > 0 && ckRow ? ((ckGross * d0(ssT)) / (peakRow.wages * d0(peakRow.t))) * 100 : null;
  // Fidelity's 45% guideline: savings (pensions count with them) replace ~45% of pre-tax, pre-retirement pay.
  const savingsReplace = retired && peakRow?.wages > 0 && ckRow ? (((ckSavings + (ckRow.pension || 0)) * d0(ssT)) / (peakRow.wages * d0(peakRow.t))) * 100 : null;
  const bridge = retired && ssT != null && ssT > ft ? { from: rows[ft]?.age, to: ckAge } : null;
  // Total outflow = lifestyle spending + healthcare + tax (the dashed line in the Income view).
  const outflow = fyRow ? ((fyRow.need || 0) + (fyRow.tax || 0)) * dfl(ft) : 0;
  const avgAge = Math.round(people.reduce((a, p) => a + p.age, 0) / n);
  const effStateInfo = retirementStateInfo(eff.retState);
  const totalBal = people.reduce((a, p) => a + p.preTax + p.roth + p.taxable, 0) + (n === 2 ? (eff.jointTaxable || 0) : 0);
  const multiple = totalIncome > 0 ? totalBal / totalIncome : null;
  const gMult = guideMultiple(avgAge);
  const overflowYr = saveRow ? saveRow.overflow : 0;
  const rmdAge = res.rmdAge;
  // Tax paid in retirement years only (working-year income tax doesn't depend on the withdrawal order), in the shown dollars.
  const lifeTax = (r) => r.rows.reduce((a, x) => a + (x.retired ? (x.tax || 0) * dfl(x.t) : 0), 0);
  // Typical tax over retirement (shown dollars): flagged in the hero when it is well above the first year,
  // e.g. once the taxable account runs out and pre-tax withdrawals (taxed as income) take over.
  // From the first year everyone is retired (ft), so a still-working partner's paycheck tax isn't counted.
  const allRetRows = rows.filter((x) => x.t >= ft && x.t < res.T && x.retired); // the last row is the end-of-plan balance, with no flows
  useEffect(() => measureTable(false), [rows.length, fr.t]); // rows can change after the deferred plan catches up
  const avgTax = allRetRows.length ? allRetRows.reduce((a, x) => a + (x.tax || 0) * dfl(x.t), 0) / allRetRows.length : 0;
  const fyTaxShown = (fyRow?.tax || 0) * dfl(ft);
  const taxLater = retired && avgTax > fyTaxShown * 1.25 && avgTax - fyTaxShown > 500;
  // The first big year-over-year jump in tax, and why, for a note on the Taxes chart.
  const taxJump = (() => {
    const rr = allRetRows;
    for (let i = 1; i < rr.length; i++) {
      const a = rr[i - 1], b = rr[i], ta = a.tax * dfl(a.t), tb = b.tax * dfl(b.t);
      if (!(tb > ta * 1.6 && tb - ta > 1500)) continue;
      const why = a.joint && !b.joint ? "filing status switches from married to single the year after a spouse’s death"
        : a.rmd < 1 && b.rmd >= 1 ? "required minimum distributions from pre-tax accounts start"
        : a.wP < 1 && b.wP >= 1
        ? (a.wX > 1 && b.wX < a.wX * 0.5 ? "the taxable account runs low, so withdrawals switch to pre-tax money, which is taxed as income" : "withdrawals from pre-tax accounts begin, and they are taxed as income")
        : a.ss < 1 && b.ss >= 1 ? "Social Security starts, and part of it is taxable"
        : a.year === 2028 && b.year === 2029 && (a.age >= 65 || (n === 2 && a.age2 >= 65)) ? "the temporary 2025 to 2028 senior deduction expires"
        : a.netWork > 1 && b.netWork < 1 ? "the last paycheck ends and withdrawals take over"
        : "withdrawals shift toward taxable sources";
      return { age: b.age, from: ta, to: tb, why };
    }
    return null;
  })();
  const retYear = rows[Math.min(fr.t, rows.length - 1)]?.year;
  const rr = replace != null ? Math.round(replace) : null;
  const checks = [
    multiple != null && { label: "Saved so far", value: `${multiple.toFixed(1)}× pay`, status: multiple >= gMult * 0.95 ? "ok" : multiple >= gMult * 0.6 ? "warn" : "bad",
      guide: `Guideline at age ${avgAge}: about ${gMult.toFixed(1)}× salary (10× by 67).` },
    workingNow && saveRate != null && { label: "Savings rate", value: `${saveRate.toFixed(1)}%`, status: saveRate >= 15 ? "ok" : saveRate >= 10 ? "warn" : "bad",
      guide: "Guideline: save about 15% of pay each year, counting your employer’s match." },
    rr != null && { label: "Income replaced", value: `${rr}%`, status: rr >= 55 && rr <= 80 ? "ok" : "warn",
      guide: `Guideline: roughly 55% to 80% of pre-retirement pay, measured at ${own} age ${ckAge} (first year everyone is retired and collecting Social Security).`,
      detail: rr > 80 ? "Yours is above that range: you plan to spend more than most retirees do." : rr < 55 ? "Yours is below that range, which is fine for a lean or early retirement if the spending target is realistic." : "" },
    savingsReplace != null && { label: "Covered by savings", value: `${Math.round(savingsReplace)}% of pay`, status: Math.round(savingsReplace) <= 55 ? "ok" : "warn",
      guide: "Guideline: savings (pensions included) cover about 45% of pre-retirement pay, and Social Security covers the rest.",
      detail: `Measured at ${own} age ${ckAge}.${Math.round(savingsReplace) > 55 ? " Yours leans on savings more than that, which takes a bigger nest egg and leaves the plan more exposed to market downturns." : ""}${bridge ? ` Before that (${bridge.to - 1 > bridge.from ? `ages ${bridge.from} to ${bridge.to - 1}` : `age ${bridge.from}`}), savings carry more of the load.` : ""}` },
  ].filter(Boolean);
  const checksSummary = `${checks.filter((c) => c.status === "ok").length} of ${checks.length} on track`;
  const whatIfSummary = (() => {
    const bits = [];
    if (p0Working && needs[0] != null) bits.push(`${fmt(needs[0].monthly)}/mo saving`);
    if (p0Working && earliest != null) bits.push(`retire at ${earliest}`);
    if (spend85 > 0) bits.push(`${fmt(lensSpend(spend85))}/yr`);
    return bits[0] || "see options";
  })();
  const chartSummary = view === "balance"
    ? `Savings by ${own} age: ${fmt(heroValue)} ${atToday ? "today" : `at retirement (age ${fr.age})`}, ${fmt(res.endTotal * dfl(res.T))} left at the end of the plan at a steady return. ${verdict.label}.`
    : view === "income"
      ? `Retirement income by source in the first full retired year: Social Security ${fmt((ckRow?.ss || 0) * dfl(ssT ?? ft))}, pension ${fmt((ckRow?.pension || 0) * dfl(ssT ?? ft))}, from savings ${fmt(ckSavings * dfl(ssT ?? ft))}, against a total outflow of ${fmt(ckGross * dfl(ssT ?? ft))}.`
      : view === "taxes"
        ? `Taxes in retirement: ${fmt((fyRow?.tax || 0) * dfl(ft))} in the first retired year, ${fmt(lifeTax(res))} over all retirement years.`
        : `Range of outcomes across ${mcSims} simulated markets: ${succLabel} last ${untilDetail}; the typical market leaves ${fmt((mc?.endMedian || 0) * dfl(res.T))}.`;

  // Insight line
  // One lesson, in priority order: a plan that runs out → the levers; a fragile plan → what reaches the odds bar;
  // only a robust plan gets "you could retire earlier" or the claim-timing tip. Solver results come from the worker.
  const insight = useMemo(() => {
    const join = (bits) => bits.map((b, i) => <React.Fragment key={i}>{i ? (i === bits.length - 1 ? (bits.length > 2 ? ", or " : " or ") : ", ") : null}{b}</React.Fragment>);
    const need0 = needs[0], cur0 = ownMonthly(people[0]);
    const levers = (withSpend) => {
      const bits = [];
      if (p0Working && need0 != null && need0.monthly > cur0 + 5) bits.push(<>save <strong>{fmt(need0.monthly)}/mo</strong> ({Math.round(need0.pctPay)}% of {poss(0)} pay{people[0].matchPct > 0 ? ", excl. match" : ""}) instead of {fmt(cur0)}</>);
      if (p0Working && earliest != null && earliest > people[0].retAge) bits.push(<>{n === 2 ? (youI(0) ? "you retire" : `${nm(0)} retires`) : "retire"} at <strong>{earliest}</strong></>);
      if (withSpend) bits.push(withSpend);
      return bits;
    };
    const spendBit = spend85 > 0 ? <>keep lifestyle spending to about <strong>{fmt(lensSpend(spend85))}</strong>/yr{real ? "" : " (first year)"}</> : spend85 === 0 ? null : <>spend less</>;
    if (!res.ok) {
      const bits = levers(spendBit);
      // The hero's verdict already says when savings run out; show the way out once the solvers answer.
      return solversPending ? null : bits.length ? <>To reach an {BAR_PCT}% chance: {join(bits)}.</> : <>Even much lower spending doesn’t reach an {BAR_PCT}% chance. Consider working longer or adding income.</>;
    }
    if (succ == null) {
      return null; // the hero already says it is checking the odds
    }
    if (succ < ODDS_BAR) {
      const bits = levers(spendBit);
      return solversPending ? null : bits.length ? <>To reach an <strong>{BAR_PCT}%</strong> chance: {join(bits)}.</> : null;
    }
    if (p0Working && earliest != null && earliest < people[0].retAge) {
      return <>You could stop work as early as <strong>{earliest}</strong> ({people[0].retAge - earliest} year{people[0].retAge - earliest === 1 ? "" : "s"} sooner) and keep at least an {BAR_PCT}% chance of lasting to {eff.planTo}. <span style={{ color: C.sub }}>Retiring earlier means fewer years of saving and more years to fund.</span></>;
    }
    const p = people.findIndex((q, k) => q.claimAge > q.age && res.ssStart[k] < 70);
    if (p >= 0) {
      const gain = (claimFactor(70) / claimFactor(res.ssStart[p]) - 1) * 100; // from when benefits actually start
      return <>Waiting from <strong>{res.ssStart[p]}</strong> to <strong>70</strong> to claim Social Security raises {n === 2 ? poss(p) : "the"} monthly check by about <strong>{Math.round(gain)}%</strong>, for life.<span className="no-print" style={{ color: C.sub }}> Open “Social Security timing” below to see what it does to your plan.</span></>;
    }
    return null; // nothing to add beyond the hero's verdict
  }, [res, sustain, earliest, spend85, needsKey, depletedAge, real, eff, fr.t, succ, solversPending]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Export: CSV ──
  function exportCSV() {
    const cell = csvCell;
    const m = (v, t) => Math.round(v * dfl(t));
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const allRet = allRetiredNow;
    const meta = [
      ["Fundly retirement projection"],
      ["Generated", today],
      ["Dollar basis", real ? "Today's dollars (inflation removed)" : "Future dollars (nominal, at the time)"],
      [allRet ? "Return %" : "Return before / after retirement %", allRet ? `${eff.rRet}` : `${eff.rAcc} / ${eff.rRet}`],
      ["Volatility %", eff.vol],
      ["Chance money lasts", succ != null ? `${succLabel} of ${mcSims} simulated markets` : "calculating"],
      ["Inflation %", eff.infl],
      ["Wage growth %", eff.wage],
      ["Lifestyle spending (today's $/yr)", eff.spend],
      ["Healthcare before / on Medicare (today's $/yr)", `${eff.healthPre} / ${eff.healthMed} (+${eff.healthPremium}% above inflation)`],
      ["Plan runs to age", eff.planTo],
      ["State tax rate %", effStateInfo ? `${eff.stateTax}% (${effStateInfo.name})` : eff.stateTax],
      ["Withdrawal order", ORDERS.find((o) => o.id === eff.order)?.name || eff.order],
      ...(n === 2 ? [["Joint brokerage & savings", eff.jointTaxable || 0]] : []),
      ...(eff.stress && n === 2 ? [["Surviving-spouse test", `${dies(eff.stress.who)} at ${eff.stress.age}, spending ${eff.survivorSpend}% of the couple's afterwards, ${eff.basisStepUp === "community" ? "community-property 100% basis step-up" : eff.basisStepUp === "none" ? "no basis step-up" : "common-law basis step-up"}${eff.pensionSurv > 0 ? `, ${eff.pensionSurv}% of a deceased spouse's pension continues` : ""}`]] : []),
      ["Note", "Planning estimate using 2027 tax and Social Security rules indexed for inflation, a steady return, Medicare IRMAA, and the net investment income tax. Both spouses are modeled to plan age unless a surviving-spouse test is listed. Educational use only, not financial, investment, tax, or legal advice."],
    ].map(csvCommentRow);
    const who = people.map((p, i) => csvCommentRow([
      nm(i), `age ${p.age}`, isRetiredNow(p) ? "retired" : `retires ${p.retAge}`,
      `salary ${p.income}`, ...(isRetiredNow(p) ? [] : [`401k ${p.defPct}%`, `${p.matchMode === "auto" ? "employer auto" : "match"} ${p.matchPct}%`, ...(p.otherMo > 0 ? [`other ${p.otherMo}/mo to ${({ roth: "Roth IRA", trad: "traditional IRA", taxable: "taxable" })[p.otherDest] || p.otherDest}`] : [])]),
      `claims SS ${res.ssStart[i]}`, ...(p.pension > 0 ? [`pension ${p.pension}/mo @ ${p.pensionAge}`] : []),
    ]));
    const header = ["calendar_year", people.length === 2 ? `age_${nm(0)}` : "age", ...(n === 2 ? [`age_${nm(1)}`] : []), "pretax_balance", "roth_balance", "taxable_balance", "total_balance",
      "wages", "saved_by_you", "employer_match", "federal_savers_match", "social_security", "pension", "withdrawal_pretax", "withdrawal_roth", "withdrawal_taxable", "required_min_distribution",
      "federal_tax", "state_tax", "early_withdrawal_penalty", "total_tax", "lifestyle_spending", "healthcare", "medicare_irmaa", "shortfall"].map(cell);
    const body = rows.map((r) => [r.year, r.age, ...(n === 2 ? [r.age2] : []), m(r.P, r.t), m(r.R, r.t), m(r.X, r.t), m(r.total, r.t),
      m(r.wages || 0, r.t), m((r.contribPre || 0) + (r.contribRoth || 0) + (r.contribTaxable || 0), r.t), m(r.employer || 0, r.t), m(r.saverMatch || 0, r.t), m(r.ss || 0, r.t), m(r.pension || 0, r.t),
      m(r.wP || 0, r.t), m(r.wR || 0, r.t), m(r.wX || 0, r.t), m(r.rmd || 0, r.t), m(r.fedTax || 0, r.t), m(r.stateTax || 0, r.t), m(r.penalty || 0, r.t), m(r.tax || 0, r.t),
      m(r.spendOnly || 0, r.t), m(Math.max(0, (r.health || 0) - (r.irmaa || 0)), r.t), m(r.irmaa || 0, r.t), m(r.shortfall || 0, r.t)]);
    const csv = "\uFEFF" + [...meta, ...who, "", header.join(","), ...body.map((r) => r.map(cell).join(","))].join("\r\n") + "\r\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `fundly-retirement-${real ? "todays-dollars" : "future-dollars"}-${today}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL?.(url), 1000);
  }

  // ── Print report model ──
  const rep = useMemo(() => {
    const yrs = [];
    const pick = new Set([0, Math.max(0, fr.t - 1), fr.t, fr.t + 5, fr.t + 10, fr.t + 15, fr.t + 20, res.T]);
    [...pick].filter((t) => t >= 0 && t <= res.T).sort((a, b) => a - b).forEach((t) => {
      const r = rows[t]; if (!r) return; const d = dfl(t);
      yrs.push({ year: r.year, ages: n === 2 ? `${r.age} / ${r.age2}` : `${r.age}`, tag: t === 0 ? "today" : t === fr.t && retired ? "retire" : t === res.T ? "plan end" : "",
        balance: r.total * d, ss: (r.ss || 0) * d, pension: (r.pension || 0) * d, withdrawal: ((r.wP || 0) + (r.wR || 0) + (r.wX || 0)) * d, tax: (r.tax || 0) * d, need: (r.need || 0) * d });
    });
    return {
      real, hh: n, qr,
      people: people.map((p, i) => ({ name: nm(i), rows: [
        ...(isRetiredNow(p)
          ? [["Age", `${p.age} · retired`]]
          : [["Age → retires", `${p.age} / ${p.retAge}`], ["Salary", fmt(p.income)]]),
        ...(n === 1
          ? [["Pre-tax · Roth · taxable", `${fmtK(p.preTax)} · ${fmtK(p.roth)} · ${fmtK(p.taxable)}`]]
          : [["Pre-tax · Roth", `${fmtK(p.preTax)} · ${fmtK(p.roth)}`], ...(p.taxable > 0 ? [["Individual taxable", fmtK(p.taxable)]] : [])]),
        ...(isRetiredNow(p) ? [] : [[p.otherMo > 0 ? `401(k) · ${p.matchMode === "auto" ? "auto" : "match"} · other` : `401(k) · ${p.matchMode === "auto" ? "auto" : "match"}`, `${p.defPct}% · ${p.matchPct}%${p.otherMo > 0 ? ` · ${fmt(p.otherMo)}/mo` : ""}`]]),
        ["Social Security", `${fmt(res.pia[i] * claimFactor(res.ssStart[i]))}/mo ${p.claimAge <= p.age ? "now" : `@ ${res.ssStart[i]}`}`],
        ...(p.pension > 0 ? [["Pension", `${fmt(p.pension)}/mo @ ${p.pensionAge}`]] : []),
      ] })),
      hero: { value: heroValue, retAge: fr.age, label: !retired ? "savings at plan end" : atToday ? "savings today" : "projected savings at retirement", context: retired ? `${n === 2 ? `${own} ` : ""}age ${fr.age} in ${retYear}` : "end of plan" },
      // Compact wording for the one-page print (the screen version names both partners' ages).
      verdict: { kind: verdict.kind, label: verdictPlain, detail: !res.ok ? `Savings run out around ${n === 2 ? `${own} age` : "age"} ${depletedAge}.` : succ == null ? `Lasts ${n === 2 ? "to the plan end" : `to age ${eff.planTo}`} at a steady return.` : `Lasts ${n === 2 ? "to the plan end" : `to age ${eff.planTo}`} at a steady return, and in ${succLabel} of 500 simulated markets.` },
      funded: { supports: lensSpend(sustain), target: lensSpend(target), pct: fundedPct, odds: succ, oddsLabel: succLabel, sims: mcSims, bar: ODDS_BAR, way: nodeText(insight) },
      chart: chartData, years: yrs,
      assume: [[allRetiredNow ? "Return" : "Return before/after", allRetiredNow ? `${eff.rRet}%` : `${eff.rAcc}% / ${eff.rRet}%`], ["Inflation · raises", `${eff.infl}% · ${eff.wage}%`],
        ...(n === 2 ? [["Joint brokerage", fmtK(eff.jointTaxable || 0)]] : []),
        ["Lifestyle (today’s $)", `${fmt(eff.spend)}/yr`], ["Plan runs to age", `${eff.planTo}`], ["State tax", effStateInfo ? `${eff.stateTax}% (${effStateInfo.code})` : `${eff.stateTax}% flat`],
        ["Withdrawal order", ORDERS.find((o) => o.id === eff.order)?.name], ["Chance money lasts", succLabel]],
      notes: `Balances compound monthly at a constant rate. Healthcare costs rise faster than inflation. Required minimum distributions and the 10% early-withdrawal penalty are modeled.${eff.stress && eff.hh === 2 ? ` Test: ${dies(eff.stress.who)} at ${eff.stress.age} (${eff.basisStepUp === "community" ? "community-property 100% basis step-up" : eff.basisStepUp === "none" ? "no basis step-up" : "common-law basis step-up"}${eff.pensionSurv > 0 ? `, ${eff.pensionSurv}% pension continues` : ""}).` : ""}`,
    };
  }, [res, rows, eff, real, qr, heroValue, sustain, fundedPct, succLabel, chartData, insight]); // eslint-disable-line react-hooks/exhaustive-deps

  const personCard = (p, i) => {
    const who = nm(i), col = pcol(i);
    const defAnnual = ((p.lock && needs[i] != null ? needs[i].defPct : p.defPct) / 100) * p.income;
    const cap = (LIMITS.deferral + (p.age >= 60 && p.age <= 63 ? LIMITS.superCatchUp : p.age >= 50 ? LIMITS.catchUp : 0));
    const retiredNow = isRetiredNow(p);
    const need = needs[i]; // undefined while the worker is solving
    const lockedOn = p.lock && need != null;
    const shownDef = lockedOn ? need.defPct : p.defPct;
    const shownOther = lockedOn ? need.otherMo : p.otherMo;
    const ssMonthly = res.pia[i] * claimFactor(res.ssStart[i]);
    const collecting = p.claimAge <= p.age;
    const ssKey = `ss${i}`;
    const defMo = Math.round(defAnnual / 12);
    const needAmt = need ? `${fmt(need.monthly)}/mo (${Math.round(need.pctPay)}% of pay)` : "";
    const needTxt = need === undefined ? `finding the saving for an ${BAR_PCT}% chance…`
      : need === null ? `Saving alone can’t reach an ${BAR_PCT}% chance. Try retiring later or spending less`
        : need.monthly === 0 ? `already at ${BAR_PCT}%+ with no new saving`
          : lockedOn ? `✓ locked at ${fmt(need.monthly)}/mo · ${Math.round(need.pctPay)}% of pay (hits ${BAR_PCT}% chance)` : `lock to the saving for an ${BAR_PCT}% chance · ${needAmt}`;
    return (
      <div key={i} style={n === 2
        ? { marginTop: 18, border: `1px solid ${C.panelEdge}`, borderTop: `3px solid ${col}`, borderRadius: 14, padding: "15px 16px 17px" }
        : { marginTop: 16, paddingTop: 18, borderTop: `1px solid ${C.panelEdge}` }}>
        {n === 2 && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 14 }}>
              <span style={{ width: 9, height: 9, borderRadius: "50%", background: col, flexShrink: 0 }} />
              <span style={{ fontFamily: F.serif, fontSize: 17, color: C.ink, fontWeight: 600 }}>{who}</span>
            </div>
            <input type="text" value={p.name} maxLength={NAME_MAX} aria-label={`Person ${i + 1} name`} placeholder={i === 0 ? "Your name (optional)" : "Partner’s name (optional)"}
              onChange={(e) => setP(i, { name: e.target.value })}
              style={{ width: "100%", boxSizing: "border-box", background: C.bg, border: `1px solid ${C.controlEdge}`, borderRadius: 8, padding: "10px 12px", color: C.ink, fontFamily: F.sans, fontSize: 14, marginBottom: 18, outline: "none" }} />
          </>
        )}
        <Field who={who} label="Current age" value={p.age} onChange={(v) => setP(i, { age: v })} min={20} max={retiredNow ? 85 : 70} step={1} suffix=" yrs" accent={col} limits={[18, 85]} />
        <div style={{ marginBottom: 18 }}>
          <Seg label={`${who} — working or retired`} value={retiredNow ? "ret" : "work"} accent={col} ink={C.ink} tint={C.neutralTint}
            onChange={(v) => {
              setP(i, v === "ret" ? { retAge: p.age } : { retAge: p.age < 67 ? Math.max(67, p.age + 1) : Math.min(Math.max(80, p.age + 1), p.age + 1) });
              if (v === "ret") setSsOpen((o) => ({ ...o, [ssKey]: true }));
            }}
            options={[{ v: "work", l: "Still working" }, { v: "ret", l: "Already retired" }]} />
        </div>
        {!retiredNow && <Field who={who} label="Retire at" value={p.retAge} onChange={(v) => setP(i, { retAge: v })} min={Math.max(p.age + 1, 40)} max={Math.max(75, p.age + 1)} step={1} suffix=" yrs" accent={col} limits={[Math.max(p.age + 1, 40), Math.max(80, p.age + 1)]}
          warn={(v) => (v < 60 && v >= 55 ? "Before age 59½, only the eligible balance in your current employer’s 401(k) or 403(b) is modeled as exempt under the Rule of 55." : v < 55 ? "Under 55, pre-tax withdrawals carry a 10% penalty in this model, so it draws taxable and Roth money first." : null)} />}
        {(!retiredNow || p.ssMode === "est") && (
          <>
            <CurrencyInput who={who} label={retiredNow ? "Final salary" : "Salary today"} hint={retiredNow ? "only used to estimate Social Security" : "before tax, per year"} value={p.income} onChange={(v) => setP(i, { income: v })} base={250000} step={1000} accent={col} />
            {retiredNow && (
              <div style={{ marginTop: -12, marginBottom: 16 }}>
                <button type="button" className="tap" onClick={() => { setP(i, { ssMode: "manual" }); setSsOpen((o) => ({ ...o, [ssKey]: true })); }}
                  style={{ background: "transparent", border: "none", padding: 0, color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12, textDecoration: "underline", textAlign: "left" }}>
                  Know your monthly Social Security check? Enter it instead →
                </button>
              </div>
            )}
          </>
        )}

        <div style={{ height: 1, background: C.panelEdge, margin: "6px 0 16px" }} />
        <div style={{ fontFamily: F.sans, fontSize: 11.5, color: C.sub, letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 600, marginBottom: 12 }}>Saved so far</div>
        <CurrencyInput who={who} label="Pre-tax (401(k), traditional IRA)" value={p.preTax} onChange={(v) => setP(i, { preTax: v })} base={1000000} step={5000} accent={C.palette[3]} noSlider />
        {p.retAge >= 55 && p.retAge < 60 && <CurrencyInput who={who} label="Of that, eligible current-employer 401(k) / 403(b)" hint="Rule of 55 eligible balance, counted first; included above" value={p.rule55 || 0} onChange={(v) => setP(i, { rule55: v })} base={p.preTax || 100000} step={2500} accent={C.palette[3]} noSlider />}
        <CurrencyInput who={who} label="Roth (Roth 401(k), Roth IRA)" value={p.roth} onChange={(v) => setP(i, { roth: v })} base={500000} step={2500} accent={C.palette[1]} noSlider />
        {n === 1 && <CurrencyInput who={who} label="Taxable (brokerage, savings)" value={p.taxable} onChange={(v) => setP(i, { taxable: v })} base={500000} step={2500} accent={C.steel} noSlider />}

        {!retiredNow && <>
        <div style={{ height: 1, background: C.panelEdge, margin: "6px 0 16px" }} />
        <div style={{ fontFamily: F.sans, fontSize: 11.5, color: C.sub, letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 600, marginBottom: 12 }}>Saving from now</div>
        <Field who={who} label="401(k) / 403(b) contribution" value={shownDef} onChange={(v) => setP(i, { defPct: v })} min={0} max={40} step={1} suffix="% of pay" accent={col} limits={[0, 100]} disabled={lockedOn} decimal
          warn={() => (defAnnual > cap
            ? `That’s ${fmt(defAnnual)}/yr, which is over the ${fmt(cap)} 2027 limit for your age. The excess is still saved in a taxable account.`
            : p.matchPct > 0 && p.matchMode !== "auto" && shownDef < p.matchPct
              ? `Contributing ${shownDef}% only captures ${shownDef}% of your ${p.matchPct}% match. If your employer’s ${p.matchPct}% is automatic, switch it under More saving options.`
              : null)} />
        {need === null
          ? <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, marginBottom: 8 }}>{needTxt}.</div>
          : (
            <>
              <LockRow on={lockedOn} color={pink(i)} need={need?.monthly ?? 0} onClick={() => setP(i, { lock: !p.lock })} disabled={(need?.monthly === 0 || need === undefined) && !p.lock} text={needTxt} />
              {lockedOn && shownOther > 0 && (
                <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, margin: "0 0 8px 40px", lineHeight: 1.45 }}>
                  Split: <span style={{ fontFamily: F.mono, color: C.ink }}>{fmt(defMo)}/mo</span> in 401(k) ({shownDef}%) + <span style={{ fontFamily: F.mono, color: C.ink }}>{fmt(shownOther)}/mo</span> in other saving.
                </div>
              )}
            </>
          )}
        <button onClick={() => setSsOpen((o) => ({ ...o, [ssKey + "more"]: !o[ssKey + "more"] }))} aria-expanded={!!ssOpen[ssKey + "more"]} className="tap"
          style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "transparent", border: "none", cursor: "pointer", padding: "4px 0 8px", textAlign: "left", fontFamily: F.sans, fontSize: 13, color: C.goldInk, fontWeight: 600 }}>
          <span>More saving options</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6, color: C.sub, fontWeight: 400, fontSize: 11.5 }}>{!ssOpen[ssKey + "more"] && [p.matchPct > 0 && `${p.matchPct}% ${p.matchMode === "auto" ? "auto" : "match"}`, p.rothShare > 0 && `${p.rothShare}% Roth`, shownOther > 0 && `${fmt(shownOther)}/mo other`].filter(Boolean).join(" · ") || (!ssOpen[ssKey + "more"] ? "none set" : "")}<Chevron open={!!ssOpen[ssKey + "more"]} /></span>
        </button>
        {ssOpen[ssKey + "more"] && <div>
        <label style={{ display: "flex", alignItems: "flex-start", gap: 8, margin: "0 0 14px", fontSize: 12, color: C.sub, fontFamily: F.sans, lineHeight: 1.45, cursor: "pointer" }}>
          <input type="checkbox" checked={!!p.saverMatchEligible} onChange={(e) => setP(i, { saverMatchEligible: e.target.checked })} aria-label={`${who} — Assume Saver’s Match eligibility`} />
          <span>Include 2027 Saver’s Match if eligible (18+, not a student or dependent; up to $1,000 for {who})</span>
        </label>
        <Field who={who} label="Employer contribution" value={p.matchPct} onChange={(v) => setP(i, { matchPct: v })} min={0} max={10} step={0.5} suffix="% of pay" accent={col} limits={[0, 30]} />
        {p.matchPct > 0 && (
          <div style={{ margin: "-6px 0 18px" }}>
            <Seg label={`${who} — employer contribution type`} value={p.matchMode || "match"} onChange={(v) => setP(i, { matchMode: v })} accent={col} ink={C.ink} tint={C.neutralTint}
              options={[{ v: "match", l: "Match" }, { v: "auto", l: "Automatic" }]} />
            <div style={{ fontSize: 11.5, color: p.matchMode !== "auto" && shownDef < p.matchPct ? C.goldInk : C.sub, fontFamily: F.sans, marginTop: 6, lineHeight: 1.45 }}>
              {p.matchMode === "auto"
                ? "Non-elective: paid as a % of pay even if you contribute 0%."
                : shownDef < p.matchPct
                  ? `Capped at your ${shownDef}% deferral (needs ${p.matchPct}%+ to get the full ${p.matchPct}%).`
                  : "Matches your 401(k) deferral dollar-for-dollar up to this % of pay."}
            </div>
          </div>
        )}
        <Field who={who} label="Roth share of contribution" value={p.rothShare} onChange={(v) => setP(i, { rothShare: v })} min={0} max={100} step={10} suffix="%" accent={C.palette[1]} limits={[0, 100]} />
        <CurrencyInput who={who} label="Other saving, per month" hint="IRA or brokerage" value={shownOther} onChange={(v) => setP(i, { otherMo: v })} base={2000} step={25} accent={col} disabled={lockedOn} />
        {lockedOn && (
          <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, margin: "-12px 0 14px", lineHeight: 1.45 }}>
            {shownOther > 0
              ? <>Locked overflow above your {fmt(defMo)}/mo 401(k) ({fmt(defMo)} + {fmt(shownOther)} = <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(need.monthly)}/mo</strong> total).</>
              : <>Locked at $0 because {fmt(need.monthly)}/mo fits inside your 401(k) limit.</>}
          </div>
        )}
        {shownOther > 0 && (
          <Seg label={`${who} — where other saving goes`} value={p.otherDest} onChange={(v) => setP(i, { otherDest: v })} accent={col} ink={C.ink} tint={C.neutralTint}
          options={[{ v: "roth", l: "Roth IRA" }, { v: "trad", l: "Trad. IRA" }, { v: "taxable", l: "Taxable" }]} />
        )}
        </div>}
        </>}

        <div style={{ height: 1, background: C.panelEdge, margin: "20px 0 14px" }} />
        <button className="tap-ctrl" onClick={() => setSsOpen((o) => ({ ...o, [ssKey]: !o[ssKey] }))} aria-expanded={!!ssOpen[ssKey]}
          style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "transparent", border: "none", cursor: "pointer", padding: 0, textAlign: "left" }}>
          <span style={{ fontFamily: F.sans, fontSize: 11.5, color: C.sub, letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 600 }}>Social Security &amp; pension</span>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {!ssOpen[ssKey] && <span style={{ fontFamily: F.mono, fontSize: 12, color: C.ink }}>{fmt(ssMonthly)}/mo {collecting ? "now" : `at ${res.ssStart[i]}`}</span>}
            <Chevron open={!!ssOpen[ssKey]} />
          </span>
        </button>
        {ssOpen[ssKey] && (
          <div style={{ marginTop: 14 }}>
            <Seg label={`${who} — how to set Social Security`} value={p.ssMode} onChange={(v) => setP(i, { ssMode: v })} accent={col} ink={C.ink} tint={C.neutralTint}
              options={[{ v: "est", l: "Estimate from salary" }, { v: "manual", l: "I have my SSA figure" }]} />
            <div style={{ height: 14 }} />
            {p.ssMode === "manual"
              ? (collecting
                ? <CurrencyInput who={who} label="Your monthly check now" hint="total, incl. any spousal part" value={Math.round(p.ssPia * claimFactor(Math.min(70, Math.max(62, p.claimAge))))} onChange={(v) => setP(i, { ssPia: Math.min(12000, v / claimFactor(Math.min(70, Math.max(62, p.claimAge)))) })} base={6000} step={25} accent={col} />
                : <CurrencyInput who={who} label="Monthly benefit at age 67" hint="from ssa.gov, today’s $" value={p.ssPia} onChange={(v) => setP(i, { ssPia: Math.min(12000, v) })} base={5000} step={25} accent={col} />)
              : <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, lineHeight: 1.5, marginBottom: 14 }}>Estimated benefit at 67: <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(res.pia[i])}/mo</strong> in today’s $, from your pay. Have a statement from ssa.gov? Switch above to use it.</div>}
            {p.ssMode === "est" && <Field who={who} label="Years of covered earnings" value={p.ssYears} onChange={(v) => setP(i, { ssYears: v })} min={0} max={35} step={1} suffix="yrs" accent={col} limits={[0, 35]} hint="Salary estimate; SSA averages 35 years, with zeros for missing years." />}
            <Field who={who} label={collecting ? "Started Social Security at" : "Claim Social Security at"} value={p.claimAge} onChange={(v) => setP(i, { claimAge: v })} min={62} max={70} step={1} suffix=" yrs" accent={col} limits={[62, 70]} />
            <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, lineHeight: 1.5, margin: "-8px 0 16px" }}>
              {collecting
                ? <>Already collecting since {res.ssStart[i]}: <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(ssMonthly)}/mo</strong> in today’s $ ({Math.round(claimFactor(res.ssStart[i]) * 100)}% of the age-67 amount), rising with inflation.</>
                : <>Starts at {res.ssStart[i]}{res.ssStart[i] !== p.claimAge ? (res.ssStart[i] < p.retAge ? " (earnings test ends at 67)" : " (not before you stop working)") : ""}: <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(ssMonthly)}/mo</strong> in today’s ${claimFactor(res.ssStart[i]) !== 1 ? <> ({Math.round(claimFactor(res.ssStart[i]) * 100)}% of the age-67 amount)</> : null}.{p.age >= 62 ? ` Already collecting? Set the age you started.` : ""}</>}
            </div>
            <CurrencyInput who={who} label="Pension, per month" hint="today’s $, optional" value={p.pension} onChange={(v) => setP(i, { pension: v })} base={5000} step={50} accent={col} />
            {p.pension > 0 && (
              <>
                <Field who={who} label="Pension starts at" value={p.pensionAge} onChange={(v) => setP(i, { pensionAge: v })} min={50} max={75} step={1} suffix=" yrs" accent={col} limits={[50, 80]} />
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: C.sub, fontFamily: F.sans, cursor: "pointer" }}>
                  <input type="checkbox" checked={p.pensionCola} onChange={(e) => setP(i, { pensionCola: e.target.checked })} aria-label={`${who} — pension has cost-of-living increases`} /> Rises with inflation after it starts
                </label>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  // Age ticks at round decades (or 5s on short spans), plus both ends — never an odd 8-year step.
  const ageTicks = (a0, a1) => {
    const step = a1 - a0 > 40 ? 10 : 5, t = [a0];
    for (let a = Math.ceil((a0 + 1) / step) * step; a < a1; a += step) if (a - a0 >= step / 2 && a1 - a >= step / 2) t.push(a);
    if (a1 > a0) t.push(a1);
    return t;
  };
  const viewTabs = [{ v: "balance", l: "Savings" }, { v: "income", l: "Income" }, { v: "taxes", l: "Taxes" }, { v: "odds", l: <><span className="hide-narrow">Market range</span><span className="show-narrow">Range</span></> }];
  const xDomain = [age0, age0 + res.T];
  const retLine = retired && fr.age > age0 ? <ReferenceLine x={fr.age} stroke={C.sub} strokeDasharray="4 4" strokeOpacity={0.7} label={{ value: "retire", position: "insideTopRight", fill: C.sub, fontSize: 11, fontFamily: F.sans }} /> : null;
  const barView = view === "income" || view === "taxes";
  const xAxis = <XAxis dataKey="age" {...(barView ? { ticks: ageTicks(incomeData[0]?.age ?? fr.age, incomeData[incomeData.length - 1]?.age ?? fr.age), interval: 0 } : { type: "number", domain: xDomain, allowDecimals: false, ticks: ageTicks(xDomain[0], xDomain[1]) })} tick={{ fill: C.sub, fontSize: 12, fontFamily: F.mono }} stroke={C.panelEdge} tickLine={false}
    label={{ value: `${own} age`, position: "insideBottom", offset: -2, fill: C.sub, fontSize: 11 }} />;
  const yAxis = <YAxis domain={[0, yTop]} ticks={ticksFor} tickFormatter={fmtK} axisLine={false} tickLine={false} tick={{ fill: C.sub, fontSize: 11, fontFamily: F.mono }} width={46} />;

  return (
    <>
      <div className="no-print" style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 50, transform: showBar ? "translateY(0)" : "translateY(-100%)", transition: "transform .28s cubic-bezier(.4,0,.2,1)", background: C.barBg, backdropFilter: "blur(14px)", borderBottom: `1px solid ${C.panelEdge}` }}>
        <div style={{ maxWidth: 1180, margin: "0 auto", padding: "11px clamp(16px,4vw,52px)", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", fontFamily: F.sans, fontSize: 13 }}>
          <span style={{ color: C.goldInk, fontWeight: 600 }}>◆</span>
          <BarStat color={C.palette[3]} label={<span className="hide-narrow">{atToday && retired ? "Saved today" : "At retirement"}</span>} value={fmt(heroValue)} strong />
          <BarStat color={verdictFill} ink={verdict.color} label="Lasts" value={res.ok ? `to ${eff.planTo}` : `to ${depletedAge}`} />
          <span className="hide-narrow"><BarStat color={verdictFill} ink={verdict.color} label="Chance it lasts" value={succLabel} /></span>
          <a className="tap" href="#controls" style={{ marginLeft: "auto", color: C.sub, textDecoration: "none", border: `1px solid ${C.panelEdge}`, borderRadius: 8, padding: "5px 12px", fontSize: 12, whiteSpace: "nowrap" }}>Adjust</a>
        </div>
      </div>

      <div className="screen-view" style={{ maxWidth: 1180, margin: "0 auto" }}>
        <TopNav theme={theme} setTheme={setTheme} goalPicker={goalPicker} />
        <StaleNote stale={retirementStale()} what="tax rules, Social Security and Medicare figures" year={RETIREMENT_DATA_YEAR} />

        <header id="calculator" className="m-head" style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "14px 24px", scrollMarginTop: 20 }}>
          <div style={{ flex: "1 1 420px", minWidth: 0 }}>
            <div className="hide-narrow" style={{ fontFamily: F.sans, fontSize: 11.5, letterSpacing: ".16em", color: C.goldInk, textTransform: "uppercase", fontWeight: 600 }}>Long-term retirement projection</div>
            <h1 className="m-title" style={{ fontFamily: F.serif, fontWeight: 600, fontSize: "clamp(30px,4.4vw,46px)", margin: "6px 0 0", lineHeight: 1.06, letterSpacing: "-.02em" }}>
              Retirement, <span style={{ fontStyle: "italic", color: C.goldInk }}>funded</span> to last.
            </h1>
            <p className="hide-narrow" style={{ color: C.sub, margin: "8px 0 0", maxWidth: 560, fontSize: 14.5, lineHeight: 1.5 }}>
              See what you’ll save, what Social Security pays, and whether your money lasts.
            </p>
          </div>
          <div className="no-print head-actions">
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <ShareMenu exactUrl={planUrl} anonUrl={anonUrl} templateUrl={templateUrl} shareTitle="My Fundly retirement plan" primary={!isExampleNumbers} />
              <div data-menu style={{ position: "relative" }}>
                <button ref={menuBtnRef} className="tap-ctrl" onMouseEnter={() => setQrRequested(true)} onFocus={() => setQrRequested(true)} onClick={() => { setQrRequested(true); setMenuOpen((o) => !o); }} aria-expanded={menuOpen} aria-haspopup="menu" style={{ background: "transparent", border: `1px solid ${C.controlEdge}`, color: C.ink, borderRadius: 8, padding: "9px 14px", cursor: "pointer", fontFamily: F.sans, fontSize: 13, whiteSpace: "nowrap" }}>Save / Export ▾</button>
                {menuOpen && (
                  <div role="menu" aria-label="Export" className="drop-menu" onKeyDown={(e) => menuKeys(e, () => setMenuOpen(false))} style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", background: C.panel, border: `1px solid ${C.controlEdge}`, borderRadius: 14, padding: 6, minWidth: 215, zIndex: 40, boxShadow: "0 12px 30px rgba(0,0,0,.4)" }}>
                    <MenuItem onClick={async () => { setMenuOpen(false); setQrRequested(true); await preloadQr(); requestAnimationFrame(() => requestAnimationFrame(() => window.print())); }}>⎙&nbsp;&nbsp;Print / Save PDF</MenuItem>
                    <MenuItem onClick={() => { setMenuOpen(false); exportCSV(); }}>↓&nbsp;&nbsp;Download CSV</MenuItem>
                    {installPrompt && <MenuItem onClick={() => { setMenuOpen(false); handleInstall(); }} accent={C.jadeInk}>⬇&nbsp;&nbsp;Install app</MenuItem>}
                  </div>
                )}
              </div>
            </div>
            <div className="head-privacy" style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: C.sub, fontFamily: F.sans }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={C.sub} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              <span className="hide-narrow">Runs locally in your browser · shared links carry your plan.</span>
              <span className="show-narrow">Nothing is stored on a server.</span>
            </div>
          </div>
        </header>

        <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 24, alignItems: "start" }} className="grid">
          <aside id="controls" className="no-print ret-aside" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: 26, position: "sticky", top: showBar ? 72 : 20, "--aside-top": showBar ? "72px" : "20px", transition: "top .28s cubic-bezier(.4,0,.2,1)", scrollMarginTop: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
              <SectionLabel color={C.goldInk}>Setup</SectionLabel>
              <button className="tap-inline" onClick={resetAll} style={{ background: "transparent", border: "none", color: C.sub, cursor: "pointer", fontFamily: F.sans, fontSize: 11.5, textDecoration: "underline", padding: 0, whiteSpace: "nowrap" }}>↺ Reset</button>
            </div>
            <div style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, marginBottom: 10 }}>Who’s retiring?</div>
            <Seg label="Who is retiring" value={hh} onChange={setCount} options={[{ v: 1, l: "Just me" }, { v: 2, l: "Me + partner" }]} />
            {hh === 2 && <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: 8 }}>A couple plans as one household.</div>}

            {/* iterate the deferred count so cards never outrun the deferred results they read */}
            {plan.people.slice(0, n).map((p, i) => personCard(p, i))}

            {n === 2 && (() => {
              const ind0 = plan.people[0].taxable || 0, ind1 = plan.people[1].taxable || 0, indSum = ind0 + ind1;
              const jTax = plan.jointTaxable || 0, allTax = jTax + indSum;
              const indSummary = indSum > 0 ? `${fmtK(indSum)} total` : "none set";
              return (
                <div style={{ marginTop: 18, border: `1px solid ${C.panelEdge}`, borderTop: `3px solid ${C.steel}`, borderRadius: 14, padding: "15px 16px 17px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 14 }}>
                    <span style={{ width: 9, height: 9, borderRadius: "50%", background: C.steel, flexShrink: 0 }} />
                    <span style={{ fontFamily: F.serif, fontSize: 17, color: C.ink, fontWeight: 600 }}>Joint &amp; taxable savings</span>
                  </div>
                  <CurrencyInput label="Joint brokerage" hint="shared taxable" value={jTax} onChange={(v) => setPl({ jointTaxable: v })} base={500000} step={2500} accent={C.steel} noSlider />
                  <button type="button" onClick={() => setIndivTaxOpen((o) => !o)} aria-expanded={indivTaxOpen} className="tap"
                    style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "transparent", border: "none", cursor: "pointer", padding: "2px 0 6px", textAlign: "left", fontFamily: F.sans, fontSize: 13, color: C.goldInk, fontWeight: 600 }}>
                    <span>Separate individual brokerages</span>
                    <span style={{ display: "flex", alignItems: "center", gap: 6, color: C.sub, fontWeight: 400, fontSize: 11.5 }}>{!indivTaxOpen && indSummary}<Chevron open={indivTaxOpen} /></span>
                  </button>
                  {indivTaxOpen && (
                    <div style={{ marginTop: 10, paddingTop: 12, borderTop: `1px solid ${C.panelEdge}` }}>
                      <CurrencyInput who={pn(0)} label={`${pn(0) === "You" ? "Your" : `${pn(0)}’s`} individual`} hint="non-joint" value={ind0} onChange={(v) => setP(0, { taxable: v })} base={500000} step={2500} accent={C.steel} noSlider />
                      <CurrencyInput who={pn(1)} label={`${pn(1)}’s individual`} hint="non-joint" value={ind1} onChange={(v) => setP(1, { taxable: v })} base={500000} step={2500} accent={C.steel} noSlider />
                    </div>
                  )}
                  {jTax > 0 && indSum > 0 && (
                    <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: 6, lineHeight: 1.45 }}>
                      Total taxable savings: <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(allTax)}</strong> combined.
                    </div>
                  )}
                </div>
              );
            })()}

            <div style={n === 2
              ? { marginTop: 18, border: `1px solid ${C.panelEdge}`, borderTop: `3px solid ${C.jade}`, borderRadius: 14, padding: "15px 16px 17px" }
              : { marginTop: 18, paddingTop: 18, borderTop: `1px solid ${C.panelEdge}` }}>
              <div style={{ fontFamily: F.serif, fontSize: 17, color: C.ink, fontWeight: 600, marginBottom: 14 }}>Life in retirement</div>
              <CurrencyInput label="Lifestyle spending per year" hint="after tax, today’s $, household" value={plan.spend} onChange={(v) => setPl({ spend: v })} base={200000} step={1000} accent={C.jade} />
              {totalIncome > 0 && (
                <div role="group" aria-label="Lifestyle spending presets" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, margin: "-10px 0 14px" }}>
                  {SPEND_PRESETS.map((pr) => {
                    const amt = Math.max(1000, Math.round((totalIncome * pr.pct / 100) / 1000) * 1000);
                    const active = Math.abs(plan.spend - amt) <= 500;
                    return (
                      <button key={pr.id} type="button" aria-pressed={active} onClick={() => setPl({ spend: amt })} className="tap-ctrl"
                        style={{
                          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1,
                          padding: "6px 4px", borderRadius: 8, cursor: "pointer",
                          border: `1px solid ${active ? C.jade : C.controlEdge}`,
                          background: active ? C.jadeTint : C.bg,
                          color: active ? C.jadeInk : C.ink,
                          fontFamily: F.sans, lineHeight: 1.25, transition: "background .15s, border-color .15s",
                        }}>
                        <span style={{ fontSize: 11.5, fontWeight: active ? 600 : 500 }}>{pr.label}</span>
                        <span style={{ fontSize: 10.5, fontFamily: F.mono, color: active ? C.jadeInk : C.sub, fontVariantNumeric: "tabular-nums" }}>{pr.pct}% · {fmtK(amt)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, margin: totalIncome > 0 ? "-4px 0 16px" : "-8px 0 16px", lineHeight: 1.5 }}>
                About <strong style={{ color: C.ink, fontFamily: F.mono }}>{fmt(plan.spend / 12)}/mo</strong>{totalIncome > 0 ? <> ({Math.round((plan.spend / totalIncome) * 100)}% of today’s pay)</> : null}. Housing, food, and travel, <strong style={{ color: C.ink }}>not</strong> healthcare or taxes (the plan adds those on top).
              </div>
              <Field label="Plan to age" value={plan.planTo} onChange={(v) => setPl({ planTo: v })} min={80} max={105} step={1} suffix=" yrs" accent={C.jade} limits={[70, 110]}
                warn={(v) => (v < 85 ? "Many people live past 85, and a short horizon makes any plan look safer than it is." : null)} />
              <div style={{ marginTop: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
                  <label htmlFor="ret-state" style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>State in retirement</label>
                  <span style={{ fontSize: 12, color: C.ink, fontFamily: F.mono, fontVariantNumeric: "tabular-nums" }}>{plan.stateTax}% tax</span>
                </div>
                <select id="ret-state" value={plan.retState || ""} onChange={(e) => applyRetState(e.target.value)}
                  style={{ width: "100%", boxSizing: "border-box", background: C.bg, border: `1px solid ${C.controlEdge}`, borderRadius: 8, padding: "9px 12px", color: C.ink, fontFamily: F.sans, fontSize: 14, cursor: "pointer", outline: "none" }}>
                  <option value="">Not set (default 3% tax)</option>
                  {RETIREMENT_STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.noIncomeTax ? "0% · no income tax" : s.retExempt ? "0% qualifying retirement" : `${s.ratePct}%`})
                    </option>
                  ))}
                </select>
                {retStateInfo && (
                  <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: 7, lineHeight: 1.5 }}>
                    {stateSummaryNote(retStateInfo, plan.hh === 2, plan.stateTax)}
                  </div>
                )}
              </div>
            </div>
          </aside>

          <main style={{ minWidth: 0 }}>
            <a href="#controls" className="mobile-only no-print m-banner" style={{ textDecoration: "none", marginBottom: 14, padding: "9px 14px", borderRadius: 999, border: `1.5px solid ${C.gold}`, background: C.goldTint, alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <span style={{ color: C.ink, fontFamily: F.sans, fontSize: 13.5, fontWeight: 600 }}>{isExampleNumbers ? "Enter your own numbers" : "Adjust your numbers"}</span>
              <span className="bob-arrow" style={{ color: C.goldInk, fontSize: 18, fontWeight: 700, flexShrink: 0 }}>↓</span>
            </a>
            <div className="m-basis" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
              <span className="basis-lead" style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, fontWeight: 500 }}>Show amounts in</span>
              <BasisToggle real={real} onChange={setReal} futureSub="with inflation" />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 14, flexWrap: "wrap", fontSize: 12.5, color: C.sub, fontFamily: F.sans }}>
              <span>Assuming</span>
              <strong style={{ color: C.ink, fontWeight: 600 }}>{allRetiredNow ? `${eff.rRet}% return` : `${eff.rAcc}% before / ${eff.rRet}% after retirement`}</strong><span className="hide-narrow">·</span>
              <span className="hide-narrow"><strong style={{ color: C.ink, fontWeight: 600 }}>{eff.infl}% inflation</strong></span><span className="hide-narrow">·</span>
              <strong className="hide-narrow" style={{ color: C.ink, fontWeight: 600 }}>to age {eff.planTo}</strong>
              <button onClick={() => { setOpen((o) => ({ ...o, assume: true })); requestAnimationFrame(() => document.getElementById("assumptions")?.scrollIntoView({ behavior: "smooth", block: "center" })); }} className="no-print tap-inline" style={{ background: "transparent", border: "none", color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12.5, textDecoration: "underline", padding: 0, marginLeft: 2 }}>Edit</button>
            </div>

            <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "22px 10px 14px" }}>
              <div style={{ padding: "0 10px 14px" }}>
                {isExampleNumbers && (
                  <div className="no-print" style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontFamily: F.sans, fontSize: 11.5, color: C.goldInk, background: C.goldTint, border: `1px solid ${C.gold}`, borderRadius: 999, padding: "2px 10px", whiteSpace: "nowrap", fontWeight: 600 }}>Example plan</span>
                    <span style={{ fontFamily: F.sans, fontSize: 12, color: C.sub }}>Sample numbers loaded. Edit any input to model your own plan.</span>
                  </div>
                )}
                <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                  <span style={{ fontFamily: F.mono, fontSize: "clamp(32px, 7vw, 48px)", fontWeight: 600, color: C.ink, letterSpacing: "-.02em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{fmt(scrubRow ? scrubRow.P + scrubRow.R + scrubRow.X : heroValue)}</span>
                  <span style={{ fontFamily: F.sans, fontSize: 12.5, color: C.sub, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 999, padding: "3px 11px", whiteSpace: "nowrap" }}>
                    {scrubRow ? `Saved at ${n === 2 ? own + " " : ""}age ${scrubRow.age} in ${scrubRow.year}` : !retired ? "at the end of the plan" : atToday ? `Saved today · ${n === 2 ? own + " " : ""}age ${fr.age}` : `Retirement · ${n === 2 ? own + " " : ""}age ${fr.age} in ${retYear}`}
                  </span>
                </div>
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
                {/* The bar is the market odds (what the verdict is based on), with a tick at the on-track bar. */}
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
                        label={{ value: "tax jumps", position: "insideTopLeft", fill: C.sub, fontSize: 11, fontFamily: F.sans }} />}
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

              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 6px 2px", flexWrap: "wrap" }}>
                <span style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, textTransform: "uppercase", letterSpacing: ".06em" }}>View</span>
                <div role="tablist" aria-label="Chart view" onKeyDown={arrowNav} style={{ display: "inline-flex", alignItems: "center", gap: 3, background: C.bg, border: `1px solid ${C.panelEdge}`, borderRadius: 999, padding: 3, flexWrap: "wrap" }}>
                  {viewTabs.map((t) => {
                    const active = view === t.v;
                    return (
                      <button key={t.v} role="tab" aria-selected={active} tabIndex={active ? 0 : -1} onClick={() => setView(t.v)} className="seg-btn"
                        style={{ fontFamily: F.sans, fontSize: 13, fontWeight: active ? 600 : 500, color: active ? C.ink : C.sub, background: active ? C.panel : "transparent",
                          border: `1px solid ${active ? C.panelEdge : "transparent"}`, boxShadow: active ? "0 1px 2px rgba(0,0,0,.07)" : "none", borderRadius: 999, padding: "6px 13px", cursor: "pointer", transition: "background .15s, color .15s" }}>{t.l}</button>
                    );
                  })}
                </div>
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

            <div className="no-print" style={{ marginTop: 12, fontSize: 11.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.5, padding: "0 2px" }}>
              This is a planning estimate, not financial or tax advice. <a href="#about" style={{ color: C.goldInk, textDecoration: "none" }}>More in About →</a>
            </div>
            <details className="how-to-read no-print" style={{ marginTop: 8, fontSize: 12.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.55, padding: "0 2px" }}>
              <summary style={{ cursor: "pointer", color: C.goldInk, display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600 }}><span aria-hidden="true">ⓘ</span> How to read this</summary>
              <div style={{ marginTop: 8, maxWidth: 760 }}>
                <p style={{ margin: "0 0 8px" }}>At a steady return, your plan supports <strong style={{ color: C.ink }}>{fmt(lensSpend(sustain))}/yr</strong> of lifestyle spending ({Math.round(fundedPct)}% of your target). Real markets don’t grow in a straight line, and a downturn right around retirement hurts more than one later, so we also test your plan across {mcSims} simulated markets. Planners target {BAR_PCT}%+ rather than 100% because small spending adjustments usually cover the worst 15%.</p>
                <p style={{ margin: "0 0 8px" }}>Lifestyle spending is after tax and separate from healthcare (which includes Medicare’s income-related surcharges, or IRMAA), shown {real ? "in today’s dollars" : `in ${retYear} dollars`}. {TIERS_TXT}</p>
                <p style={{ margin: 0 }}>This is a planning estimate. It indexes 2027 tax and Social Security rules for inflation and assumes a steady return, a flat state tax, and no long-term-care costs. It’s an educational tool, not financial or tax advice. <a href="#about" style={{ color: C.goldInk, textDecoration: "none" }}>More in About →</a></p>
              </div>
            </details>


            <PanelGroup label="Strengthen your plan">
            <Panel id="whatif" title={`What would it take for an ${BAR_PCT}% chance`} open={!!open.whatif} onToggle={() => tog("whatif")}
              summary={solversPending ? "checking simulated markets…" : whatIfSummary} summaryColor={!solversPending && succ != null && succ < ODDS_BAR ? C.goldInk : undefined}>
              <div style={{ fontSize: 13, color: C.sub, fontFamily: F.sans, lineHeight: 1.55, marginBottom: 6 }}>
                Each answer changes one thing and keeps the rest of your plan, checked against the same {mcSims} simulated markets. {succ != null && succ >= ODDS_BAR ? `Your plan is already at ${succLabel}.` : null}
              </div>
              {people.map((p, k) => (isRetiredNow(p) ? null : (
                <React.Fragment key={k}>
                  {(() => {
                    const nd = needs[k], have = ownMonthly(dplan.people[k]);
                    const lockedK = dplan.people[k].lock && nd != null;
                    const canApply = !solversPending && nd != null && !dplan.people[k].lock && !(succ != null && succ >= ODDS_BAR) && nd.monthly > have + 5;
                    return (
                      <WhatRow label={n === 2 ? `${cap1(poss(k))} saving needed` : "Saving needed"} pending={nd === undefined}
                        value={nd == null ? "—" : `${fmt(nd.monthly)}/mo`}
                        note={nd == null ? (nd === null ? "saving alone can’t get there" : "")
                          : nd.monthly === 0 ? "already there with no new saving"
                            : `${Math.round(nd.pctPay)}% of pay · ${lockedK ? "locked in" : `now ${fmt(have)}/mo, without the match`}${nd.otherMo > 0 ? ` · ${fmt((nd.defPct / 100 / 12) * dplan.people[k].income)}/mo 401(k) + ${fmt(nd.otherMo)}/mo other` : ""}`}
                        onApply={canApply ? () => setP(k, { defPct: nd.defPct, otherMo: nd.otherMo, lock: false }) : null}
                        applyLabel={`Apply: save ${fmt(nd?.monthly || 0)} a month (${poss(k)} 401(k) ${nd?.defPct}%, other saving ${fmt(nd?.otherMo || 0)})`} />
                    );
                  })()}
                  <WhatRow label={`${n === 2 ? (youI(k) ? "You retire" : `${nm(k)} retires`) : "Retire"} at`} pending={earliestAll[k] === undefined}
                    value={earliestAll[k] == null ? `not by ${n === 2 && eff.stress && eff.stress.who === k ? Math.min(75, eff.stress.age) : 75}` : `age ${earliestAll[k]}`}
                    note={earliestAll[k] == null ? "even with more years of saving" : earliestAll[k] === p.retAge ? "matches your plan" : earliestAll[k] < p.retAge ? `${p.retAge - earliestAll[k]} yr${p.retAge - earliestAll[k] === 1 ? "" : "s"} earlier than planned` : `${earliestAll[k] - p.retAge} yr${earliestAll[k] - p.retAge === 1 ? "" : "s"} later than planned`}
                    onApply={!solversPending && earliestAll[k] != null && earliestAll[k] !== p.retAge && earliestAll[k] > p.age ? () => setP(k, { retAge: earliestAll[k] }) : null}
                    applyLabel={`Apply: set ${poss(k)} retirement age to ${earliestAll[k]}`} />
                </React.Fragment>
              )))}
              <WhatRow label="Lifestyle spending" pending={spend85 === undefined}
                value={spend85 == null ? "—" : spend85 === 0 ? "not reachable" : `${fmt(lensSpend(spend85))}/yr`}
                note={spend85 === 0 ? "healthcare and taxes alone exceed what the savings support" : succ != null && succ >= ODDS_BAR ? `your ${fmt(lensSpend(target))} already gets there` : `you plan ${fmt(lensSpend(target))}`}
                onApply={!solversPending && spend85 > 0 && succ != null && succ < ODDS_BAR && spend85 < target ? () => setPl({ spend: spend85 }) : null}
                applyLabel={spend85 > 0 ? `Apply: set lifestyle spending to ${fmt(lensSpend(spend85))} a year` : undefined} />
            </Panel>

            <Panel id="readiness" title="Readiness checkpoints" open={!!open.ready} onToggle={() => tog("ready")} summary={checksSummary}>
              <div style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, marginBottom: 6 }}>Rules of thumb from Fidelity’s guidelines, meant as a quick sanity check rather than a verdict.</div>
              {checks.map((c) => <Check key={c.label} {...c} />)}
            </Panel>
            </PanelGroup>

            <PanelGroup label="Go deeper">
            <Panel id="strategy" title="Withdrawal strategy" open={!!open.strategy} onToggle={() => tog("strategy")}
              summary={ORDERS.find((o) => o.id === eff.order)?.name}>
              <div style={{ fontSize: 13, color: C.sub, fontFamily: F.sans, lineHeight: 1.55, marginBottom: 14 }}>
                Which account you draw from first changes the tax you pay. All three cover the same spending, and whichever you pick applies across the whole plan.
              </div>
              <div role="radiogroup" aria-label="Withdrawal order" onKeyDown={arrowNav} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12, alignItems: "stretch" }}>
                {(() => {
                  const taxVals = orders.map((q) => Math.round(lifeTax(q.r)));
                  const minTax = Math.min(...taxVals), maxTax = Math.max(...taxVals), taxSpread = maxTax - minTax;
                  const dotCol = { X: C.steel, P: C.palette[3], R: C.palette[1] };
                  return orders.map((o, idx) => {
                    const active = eff.order === o.id;
                    const best = taxVals[idx] === minTax && maxTax > minTax;
                    return (
                      <button key={o.id} onClick={() => setPl({ order: o.id })} role="radio" aria-checked={active} tabIndex={active ? 0 : -1} className="goal-card"
                        style={{
                          display: "flex", flexDirection: "column", height: "100%", textAlign: "left", cursor: "pointer",
                          padding: "15px 16px", borderRadius: 14,
                          border: `1.5px solid ${active ? C.gold : C.controlEdge}`,
                          background: active ? C.goldTint : C.bg,
                          color: C.ink, fontFamily: F.sans,
                          transition: "border-color .15s, background .15s",
                        }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                          <span style={{ fontFamily: F.serif, fontSize: 16, fontWeight: 600, lineHeight: 1.2 }}>{o.name}</span>
                          <span aria-hidden="true" style={{
                            width: 16, height: 16, borderRadius: "50%", flexShrink: 0, marginTop: 2, boxSizing: "border-box",
                            border: `1.5px solid ${active ? C.gold : C.controlEdge}`,
                            background: active ? C.gold : "transparent",
                            display: "inline-flex", alignItems: "center", justifyContent: "center",
                          }}>
                            {active && <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.bg }} />}
                          </span>
                        </div>
                        {best && (
                          <div style={{ marginTop: 6 }}>
                            <span style={{
                              display: "inline-block", fontSize: 11, fontWeight: 600, color: C.jadeInk,
                              background: C.jadeTint, border: `1px solid ${C.jade}`, borderRadius: 999,
                              padding: "1px 8px", fontFamily: F.sans, lineHeight: 1.5,
                            }}>
                              Lowest tax{taxSpread >= 1000 ? ` · saves ${fmtK(taxSpread)}` : ""}
                            </span>
                          </div>
                        )}
                        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "4px 6px", marginTop: 10, fontSize: 11, color: C.sub, fontFamily: F.sans }}>
                          {o.steps ? o.steps.map(([lbl, key], si) => (
                            <React.Fragment key={lbl}>
                              {si > 0 && <span aria-hidden="true" style={{ opacity: 0.55 }}>→</span>}
                              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: C.ink, fontWeight: 500 }}>
                                <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 2, background: dotCol[key], flexShrink: 0 }} />
                                {lbl}
                              </span>
                            </React.Fragment>
                          )) : (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: C.ink, fontWeight: 500 }}>
                              <span aria-hidden="true" style={{ display: "inline-flex", gap: 2 }}>
                                <span style={{ width: 6, height: 6, borderRadius: 2, background: dotCol.X }} />
                                <span style={{ width: 6, height: 6, borderRadius: 2, background: dotCol.P }} />
                                <span style={{ width: 6, height: 6, borderRadius: 2, background: dotCol.R }} />
                              </span>
                              All buckets proportionally
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: C.sub, lineHeight: 1.5, margin: "8px 0 12px", flex: 1 }}>{o.desc}</div>
                        <div style={{ borderTop: `1px solid ${C.panelEdge}`, paddingTop: 10, marginTop: "auto" }}>
                          <div style={{ fontFamily: F.mono, fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                            <span style={{ color: C.sub, fontFamily: F.sans, fontSize: 12 }}>Tax in retirement</span>
                            <span style={{ fontWeight: 600, color: best ? C.jadeInk : C.ink, fontVariantNumeric: "tabular-nums" }}>{fmt(lifeTax(o.r))}</span>
                          </div>
                          <div style={{ fontFamily: F.mono, fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginTop: 4 }}>
                            <span style={{ color: C.sub, fontFamily: F.sans, fontSize: 12 }}>Left at {eff.planTo}</span>
                            <span style={{ fontWeight: 600, color: C.ink, fontVariantNumeric: "tabular-nums" }}>{fmt(o.r.endTotal * dfl(res.T))}</span>
                          </div>
                        </div>
                      </button>
                    );
                  });
                })()}
              </div>
              <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: 12, lineHeight: 1.5 }}>Tax in retirement counts the years after the first person retires, in {real ? "today’s" : "future"} dollars. Required minimum distributions start at {rmdAge} and are always taken first.</div>
            </Panel>

            <Panel id="sstiming" title="Social Security timing" open={!!ssOpen.on} onToggle={() => setSsOpen((o) => ({ ...o, on: !o.on }))}
              summary={`start at ${people.map((p, i) => `${res.ssStart[i]}`).join(" & ")}`}>
              <div style={{ fontSize: 13, color: C.sub, fontFamily: F.sans, lineHeight: 1.55, marginBottom: 14 }}>
                Each year you wait past 62 raises your check for life (about 8% a year from 67 to 70), though you collect fewer checks. Compare below what claiming {n === 2 ? "both at once " : ""}at each age does to the spending your plan can sustain.{ssCompare?.delayed != null && <> This model starts benefits no earlier than {n === 2 ? (youI(ssCompare[0].who) ? "you stop" : `${nm(ssCompare[0].who)} stops`) : "you stop"} working (or age 67, when the earnings test ends), so claiming before 67 starts benefits at <strong style={{ color: C.ink }}>{ssCompare.delayed}</strong>.</>}
              </div>
              {ssCompare && ssCompare.length === 0 && <div style={{ fontSize: 13, color: C.ink, fontFamily: F.sans }}>{n === 2 ? "Both of you are" : "You’re"} already collecting Social Security, so there’s no claim age left to compare.</div>}
              {ssCompare && ssCompare.length > 0 && (
                <div tabIndex={0} role="region" aria-label="Social Security claim age comparison" style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: F.sans, fontSize: 13 }}>
                    <thead><tr>{["Claim at", (n === 2 ? `${youI(ssCompare?.[0]?.who ?? 0) ? "You get" : `${nm(ssCompare?.[0]?.who ?? 0)} gets`} / month` : "Monthly benefit"), "Spending you can sustain", `Left at ${eff.planTo}`, "Your plan"].map((h, k) => (
                      <th key={h} style={{ textAlign: k ? "right" : "left", fontWeight: 600, fontSize: 11.5, color: C.sub, padding: "6px 8px", borderBottom: `1px solid ${C.panelEdge}`, whiteSpace: "nowrap" }}>{h}</th>))}</tr></thead>
                    <tbody>{ssCompare.map((r) => {
                      // A row models every still-deciding person claiming at that age, so it is "current" only if all of them do.
                      // Current = this row's scenario gives everyone the same benefit start the plan does (works for merged rows and couples).
                      const inPlan = r.starts.every((st, k) => st === res.ssStart[k]);
                      return (
                      <tr key={r.age} style={{ background: inPlan ? C.goldTint : "transparent" }}>
                        <td style={{ padding: "9px 8px", borderBottom: `1px solid ${C.panelEdge}`, color: C.ink, fontWeight: 600 }}>{r.age}{r.start !== r.age ? <span style={{ color: C.sub, fontWeight: 400 }}> (starts {r.start})</span> : null}</td>
                        <td style={{ padding: "9px 8px", borderBottom: `1px solid ${C.panelEdge}`, textAlign: "right", fontFamily: F.mono }}>{fmt(r.monthly)}</td>
                        <td style={{ padding: "9px 8px", borderBottom: `1px solid ${C.panelEdge}`, textAlign: "right", fontFamily: F.mono, color: C.ink, fontWeight: 600 }}>{fmt(lensSpend(r.spend))}/yr</td>
                        <td style={{ padding: "9px 8px", borderBottom: `1px solid ${C.panelEdge}`, textAlign: "right", fontFamily: F.mono, color: r.ok ? C.ink : C.roseInk }}>{fmt(r.end * dfl(res.T))}</td>
                        <td style={{ padding: "6px 8px", borderBottom: `1px solid ${C.panelEdge}`, textAlign: "right", whiteSpace: "nowrap" }}>
                          {inPlan
                            ? <span style={{ fontSize: 12, color: C.goldInk, fontWeight: 600, fontFamily: F.sans }}>✓ current</span>
                            : <button className="tap" onClick={() => setPlan((pl) => ({ ...pl, people: pl.people.map((p, k) => (k < pl.hh && p.claimAge > p.age ? { ...p, claimAge: Math.max(r.age, Math.min(70, p.age + 1)) } : p)) }))}
                                aria-label={`Use: claim at ${r.age}${n === 2 ? " for both" : ""}`}
                                style={{ background: "transparent", border: `1px solid ${C.goldInk}`, color: C.goldInk, borderRadius: 8, padding: "3px 10px", cursor: "pointer", fontFamily: F.sans, fontSize: 12, fontWeight: 600 }}>Use</button>}
                        </td>
                      </tr>
                      );
                    })}</tbody>
                  </table>
                </div>
              )}
              <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: 10, lineHeight: 1.5 }}>Benefits are in today’s dollars and rise with inflation. If you claim before 67 while still working, Social Security’s earnings test would withhold benefits, so this model starts them when you stop working (or at 67, when the earnings test ends). Spousal benefits are included for couples.</div>
            </Panel>

            <Panel id="taxes" title="Taxes in retirement" open={!!open.taxes} onToggle={() => tog("taxes")}
              summary={retired && fyRow ? `${Math.round((fyRow.marginal || 0) * 100)}% bracket` : undefined}>
              {retired && fyRow ? (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0 28px" }}>
                    {[
                      [n === 2 && rawFt < res.T && !(eff.stress && eff.stress.age < people[eff.stress.who].retAge) ? "Federal tax, both retired" : "Federal tax, first year", fmt(fyRow.fedTax * dfl(ft))], [n === 2 && rawFt < res.T && !(eff.stress && eff.stress.age < people[eff.stress.who].retAge) ? "State tax, both retired" : "State tax, first year", fmt(fyRow.stateTax * dfl(ft))],
                      ["Top bracket reached", `${Math.round(fyRow.marginal * 100)}%`], ["Social Security that’s taxable", fyRow.ss > 0 ? `${Math.round((fyRow.taxableSS / fyRow.ss) * 100)}%` : "none yet"],
                      ["Required withdrawals (RMDs) begin", `age ${rmdAge}`], ["Tax over all retirement years", fmt(lifeTax(res))],
                    ].map(([k, v]) => (
                      <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 0", borderBottom: `1px solid ${C.panelEdge}`, fontSize: 13.5, fontFamily: F.sans }}>
                        <span style={{ color: C.sub }}>{k}</span><span style={{ fontFamily: F.mono, color: C.ink, fontWeight: 600 }}>{v}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 12, fontSize: 12, color: C.sub, fontFamily: F.sans, lineHeight: 1.5 }}>
                    State tax: {eff.stateTax}% flat{effStateInfo ? ` (${effStateInfo.name})` : ""} on taxable wages, pensions, pre-tax withdrawals, and realized gains (Social Security is left out).{" "}
                    <button className="tap-inline" onClick={() => { setOpen((o) => ({ ...o, assume: true })); requestAnimationFrame(() => document.getElementById("assumptions")?.scrollIntoView({ behavior: "smooth", block: "center" })); }}
                      style={{ background: "transparent", border: "none", color: C.goldInk, cursor: "pointer", fontFamily: F.sans, fontSize: 12, textDecoration: "underline", padding: 0 }}>Change in Assumptions</button>
                  </div>
                  {retired && people[0].retAge < rmdAge && (
                    <div style={{ marginTop: 14, fontSize: 12.5, color: C.sub, fontFamily: F.sans, lineHeight: 1.55 }}>
                      Between retiring and age {rmdAge}, your taxable income may be unusually low, which is a common time to convert pre-tax money to Roth. Conversions aren’t modeled directly, though drawing pre-tax first captures part of the idea.
                    </div>
                  )}
                </>
              ) : <div style={{ fontSize: 13.5, color: C.sub, fontFamily: F.sans }}>Everyone keeps working through the plan, so there are no retirement taxes to show yet.</div>}
            </Panel>

            <Panel id="health" title="Healthcare costs" open={!!open.health} onToggle={() => tog("health")}
              summary={`${fmt(plan.healthPre)}/yr before 65`}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0 32px" }}>
                <CurrencyInput label="Before Medicare (under 65)" hint="per person, per year, today’s $" value={plan.healthPre} onChange={(v) => setPl({ healthPre: v })} base={30000} step={250} accent={C.rose} />
                <CurrencyInput label="On Medicare (65 and over)" hint="per person, per year, today’s $" value={plan.healthMed} onChange={(v) => setPl({ healthMed: v })} base={20000} step={250} accent={C.rose} />
              </div>
              <div style={{ maxWidth: 360 }}>
                <Field label="Extra healthcare inflation" value={plan.healthPremium} onChange={(v) => setPl({ healthPremium: v })} min={0} max={5} step={0.5} suffix="% / yr above general" accent={C.rose} limits={[0, 10]} />
              </div>
              <div style={{ fontSize: 12, color: C.sub, fontFamily: F.sans, lineHeight: 1.55, marginTop: -6 }}>
                Counts once a person retires, including Medicare surcharges (IRMAA) at high income. Part B alone is about $209/mo in 2027, before Part D and out-of-pocket costs. Fidelity’s lifetime estimate for a 65-year-old is about $172,500 ($345,000 a couple) over retirement (Fidelity, 2025), excluding long-term care. Your plan spends {fmt((rows.reduce((a, r) => a + (r.health || 0) * dfl(r.t), 0)))} {real ? "in today’s dollars" : "in future dollars"}.
              </div>
            </Panel>

            {plan.hh === 2 && (
              <Panel id="survivor" title="If one partner dies early" open={!!open.survivor} onToggle={() => tog("survivor")}
                summary={plan.stress ? `${pdies(plan.stress.who)} at ${plan.stress.age}` : "surviving-spouse test · off"}
                summaryColor={plan.stress ? C.goldInk : undefined}>
                <div style={{ fontSize: 13, color: C.sub, fontFamily: F.sans, marginBottom: 14, lineHeight: 1.55, maxWidth: 620 }}>
                  By default, both of you live to the plan age. Turn this on to see what happens if one partner dies early: the survivor keeps the larger Social Security check (the smaller one stops), files taxes as single instead of married, household spending adjusts, and taxable brokerage accounts can receive a cost-basis step-up at death. A deceased spouse’s pension stops unless you set a continuing share below. Survivor Social Security can start at 60 (permanently reduced) or in full at 67.
                </div>
                <div style={{ maxWidth: 420, marginBottom: 12 }}>
                  <Seg label="Who dies first in the test" value={plan.stress ? plan.stress.who : -1}
                    onChange={(v) => setPl({ stress: v < 0 ? null : { who: v, age: Math.max(plan.people[v].age, plan.stress?.age ?? Math.min(100, Math.max(plan.people[v].age + 1, 75))) } })}
                    options={[{ v: -1, l: "Off" }, { v: 0, l: pn(0) }, { v: 1, l: pn(1) }]} />
                </div>
                {plan.stress && (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0 32px" }}>
                      <Field label={`Age at death (${pn(plan.stress.who)})`} value={plan.stress.age} onChange={(v) => setPl({ stress: { ...plan.stress, age: Math.round(v) } })} min={Math.max(55, plan.people[plan.stress.who].age)} max={95} step={1} accent={C.rose} limits={[Math.max(50, plan.people[plan.stress.who].age), 100]} />
                      <Field label="Spending after a death" value={plan.survivorSpend} onChange={(v) => setPl({ survivorSpend: v })} min={50} max={100} step={5} suffix="% of before" accent={C.jade} limits={[40, 100]} />
                      {plan.people.slice(0, 2).some((p) => p.pension > 0) && <Field label="Pension that continues to the survivor" value={plan.pensionSurv || 0} onChange={(v) => setPl({ pensionSurv: Math.round(v) })} min={0} max={100} step={25} suffix="% (0 = stops)" accent={C.steel} limits={[0, 100]} />}
                    </div>
                    <div style={{ marginTop: 4, maxWidth: 500 }}>
                      <div style={{ fontSize: 12.5, color: C.sub, fontFamily: F.sans, marginBottom: 6 }}>Taxable brokerage basis step-up at death</div>
                      <Seg label="Taxable brokerage basis step-up at death" value={plan.basisStepUp || "common"}
                        onChange={(v) => setPl({ basisStepUp: v })}
                        accent={C.steel} ink={C.ink} tint={C.neutralTint}
                        options={[{ v: "common", l: "Common law" }, { v: "community", l: "Community prop." }, { v: "none", l: "None (0%)" }]} />
                      <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: 6, lineHeight: 1.5 }}>
                        {plan.basisStepUp === "community"
                          ? "All joint and community brokerage accounts get a 100% step-up in cost basis at death, erasing unrealized gains (AZ, CA, ID, LA, NV, NM, TX, WA, and WI)."
                          : plan.basisStepUp === "none"
                            ? "No basis step-up at death. Unrealized gains keep their original cost basis as a conservative estimate."
                            : "Joint brokerage accounts get a 50% step-up in cost basis at death, the deceased’s individual brokerage gets 100%, and the survivor’s individual brokerage stays unchanged (41 states and DC)."}
                      </div>
                    </div>
                  </>
                )}
              </Panel>
            )}
            </PanelGroup>

            <PanelGroup label="Inputs and data">
            <Panel id="assumptions" title="Assumptions" open={!!open.assume} onToggle={() => tog("assume")}
              summary={`${eff.rAcc}% / ${eff.rRet}% return`}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0 32px" }}>
                <div>
                  <Field label="Return before retirement" value={plan.rAcc} onChange={(v) => setPl({ rAcc: v })} min={1} max={12} step={0.5} suffix="%" accent={C.gold} limits={[-5, 30]}
                    warn={(v) => (v > 10 ? "Above long-run market history. Treat this as a what-if." : v < 0 ? "Negative: the account loses value each year." : null)} />
                  <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: -10, marginBottom: 16, lineHeight: 1.5 }}>6% to 8% is a common planning range for a stock-heavy mix.</div>
                </div>
                <div>
                  <Field label="Return in retirement" value={plan.rRet} onChange={(v) => setPl({ rRet: v })} min={1} max={10} step={0.5} suffix="%" accent={C.jade} limits={[-5, 30]}
                    warn={(v) => (v > 8 ? "A retiree’s mix is usually more conservative. Treat this as a what-if." : null)} />

                </div>
                <div>
                  <Field label="Inflation" value={plan.infl} onChange={(v) => setPl({ infl: v })} min={0} max={6} step={0.5} suffix="%" accent={C.steel} limits={[0, 20]}
                    warn={(v) => (v > 6 ? "Well above recent history. Treat this as a what-if." : null)} />

                </div>
                <div>
                  <Field label="Pay raises" value={plan.wage} onChange={(v) => setPl({ wage: v })} min={0} max={8} step={0.5} suffix="% / yr" accent={C.steel} limits={[-5, 20]} />
                </div>
                <div>
                  <Field label="Market swings (volatility)" value={plan.vol} onChange={(v) => setPl({ vol: v })} min={0} max={25} step={1} suffix="%" accent={C.palette[3]} limits={[0, 40]} />
                  <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: -10, marginBottom: 16, lineHeight: 1.5 }}>How much markets swing year to year (about 10% to 12% for a balanced mix, or 16% to 18% for all stocks). Used only for the 500 simulated markets.</div>
                </div>
                <div>
                  <Field label={`State income tax${retStateInfo ? ` (${retStateInfo.name})` : ""}`} value={plan.stateTax} onChange={(v) => setPl({ stateTax: v })} min={0} max={10} step={0.5} suffix="%" accent={C.gold} limits={[0, 15]}
                    warn={(v) => (v > 10 ? "Higher than any US state’s top rate. Treat this as a what-if." : null)} />
                  <div style={{ marginTop: -10, marginBottom: 10 }}>
                    <select id="assume-state" aria-label="State in retirement (Assumptions)" value={plan.retState || ""} onChange={(e) => applyRetState(e.target.value)}
                      style={{ width: "100%", boxSizing: "border-box", background: C.bg, border: `1px solid ${C.controlEdge}`, borderRadius: 8, padding: "7px 10px", color: C.ink, fontFamily: F.sans, fontSize: 13, cursor: "pointer", outline: "none" }}>
                      <option value="">Select state to prefill 2026 rate…</option>
                      {RETIREMENT_STATES.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name} ({s.noIncomeTax ? "0% · no income tax" : s.retExempt ? "0% qualifying retirement" : `${s.ratePct}%`})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginBottom: 16, lineHeight: 1.5 }}>
                    {retStateInfo
                      ? stateSummaryNote(retStateInfo, plan.hh === 2, plan.stateTax)
                      : "One flat rate applies to taxable wages, pensions, pre-tax withdrawals, and realized gains, with Social Security left out. Select a state above to prefill a 2026 rate (including 0% for no-income-tax and retirement-exempt states)."}
                  </div>
                </div>
                <div>
                  <Field label="Gains in taxable accounts" value={plan.gainPct} onChange={(v) => setPl({ gainPct: v })} min={0} max={100} step={5} suffix="% of balance" accent={C.steel} limits={[0, 100]} />
                  <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: -10, marginBottom: 16, lineHeight: 1.5 }}>How much of today’s brokerage balance is profit (subject to capital-gains tax when sold). Leave at 25% if you’re unsure.</div>
                </div>
                <div>
                  <Field label="Yearly spending change" value={plan.drift} onChange={(v) => setPl({ drift: v })} min={-3} max={3} step={0.5} suffix="% / yr" accent={C.jade} limits={[-5, 5]} />
                  <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: -10, marginBottom: 16, lineHeight: 1.5 }}>How much your lifestyle spending rises or falls each year in retirement (after inflation). Retirees often spend about 1% less each year as they slow down, while healthcare rises separately.</div>
                </div>
              </div>
            </Panel>

            <Panel id="table" title="Year by year" open={!!open.table} onToggle={() => tog("table")} summary={`${rows.length - 1} years`}>
              {retired && fr.t > 0 && (
                <div style={{ maxWidth: 360, marginBottom: 12 }}>
                  <Seg label="Years shown" value={tableYears} onChange={setTableYears}
                    options={[{ v: "ret", l: `Retirement (${fr.age}–${rows[rows.length - 1].age})` }, { v: "all", l: "All years" }]} />
                </div>
              )}
              <div style={{ position: "relative" }}>
              <div id="yby" tabIndex={0} role="region" aria-label="Year-by-year projection table" onScroll={(e) => { const el = e.currentTarget; setTableEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 4); }}
                style={{ overflow: "auto", maxHeight: 420, border: `1px solid ${C.panelEdge}`, borderRadius: 8 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: F.sans, fontSize: 12.5 }}>
                  <thead><tr>{[n === 2 ? "Ages" : "Age", "Year", "Balance", "Saved", "Soc. Sec.", "Pension", "From savings", "Tax", "Lifestyle + healthcare"].map((h, k) => (
                    <th key={h} style={{ position: "sticky", top: 0, background: C.panel, textAlign: k > 1 ? "right" : "left", fontWeight: 600, fontSize: 11, color: C.sub, padding: "8px 10px", borderBottom: `1px solid ${C.panelEdge}`, whiteSpace: "nowrap" }}>{h}</th>))}</tr></thead>
                  <tbody>{rows.filter((r) => tableYears === "all" || !retired || r.t >= fr.t).map((r) => {
                    const d = dfl(r.t), td = { padding: "7px 10px", textAlign: "right", fontFamily: F.mono, fontVariantNumeric: "tabular-nums", borderBottom: `1px solid ${C.panelEdge}`, whiteSpace: "nowrap", color: C.ink };
                    const sv = (r.contribPre || 0) + (r.contribRoth || 0) + (r.contribTaxable || 0) + (r.employer || 0) + (r.saverMatch || 0);
                    const wd = (r.wP || 0) + (r.wR || 0) + (r.wX || 0);
                    const z = (v) => (v > 0.5 ? fmt(v * d) : "—");
                    return (
                      <tr key={r.t} style={{ background: r.t === fr.t && retired ? C.goldTint : "transparent" }}>
                        <td style={{ ...td, textAlign: "left", fontFamily: F.sans, fontWeight: r.t === fr.t ? 700 : 500 }}>{n === 2 ? `${r.age} / ${r.age2}` : r.age}{r.t === fr.t && retired ? " · retire" : ""}</td>
                        <td style={{ ...td, textAlign: "left", color: C.sub }}>{r.year}</td>
                        <td style={{ ...td, fontWeight: 600 }}>{fmt(r.total * d)}</td><td style={td}>{z(sv)}</td><td style={td}>{z(r.ss || 0)}</td>
                        <td style={td}>{z(r.pension || 0)}</td><td style={td}>{z(wd)}</td><td style={td}>{z(r.tax || 0)}</td><td style={td}>{z(r.need || 0)}</td>
                      </tr>
                    );
                  })}</tbody>
                </table>
              </div>
              {/* A soft fade says "there's more below" until the table is scrolled to the end. */}
              {!tableEnd && <div aria-hidden="true" style={{ position: "absolute", left: 1, right: 1, bottom: 1, height: 36, borderRadius: "0 0 8px 8px", background: `linear-gradient(to bottom, transparent, ${C.panel})`, pointerEvents: "none" }} />}
              </div>
              <div style={{ fontSize: 11.5, color: C.sub, fontFamily: F.sans, marginTop: 8 }}>Balance is at the start of each year, and the other columns are that year’s totals in {real ? "today’s" : "future"} dollars. “Saved” includes employer contributions and any estimated Saver’s Match. Before anyone retires, “Tax” is estimated federal and state income tax on pay (excluding FICA), shown for reference and not drawn from savings.</div>
            </Panel>
            </PanelGroup>
          </main>
        </div>

        <section id="how" style={{ marginTop: 64, scrollMarginTop: 20 }}>
          <SectionLabel color={C.goldInk}>How it works</SectionLabel>
          <h2 style={{ fontFamily: F.serif, fontWeight: 600, fontSize: "clamp(24px,3.5vw,34px)", margin: "4px 0 28px", letterSpacing: "-.01em" }}>See if your savings last through retirement.</h2>
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            <Step n="1" color={C.goldInk} title="Enter what you have and save">
              Add each person’s age, pay, and balances in pre-tax, Roth and taxable accounts, plus 401(k) saving, employer match and any other monthly saving. Contribution limits and the Roth IRA income limit are applied for you.
            </Step>
            <Step n="2" color={C.goldInk} title="Tell it how you’ll retire">
              Choose when each of you retires, when to claim Social Security, any pension, and what you’ll spend. Healthcare, taxes, required minimum distributions and the early-withdrawal penalty are worked out year by year.
            </Step>
            <Step n="3" color={C.jadeInk} title="Test the plan and tune it">
              See whether the money reaches your plan age, how it holds up across 500 simulated markets, the earliest you could retire and the least you must save. Compare withdrawal orders and claim ages.
            </Step>
          </div>
          <details className="no-print" style={{ marginTop: 14, fontSize: 14, color: C.sub, lineHeight: 1.6 }}>
            <summary style={{ cursor: "pointer", color: C.goldInk, fontWeight: 600, fontSize: 13.5 }}>Future vs. today’s dollars: what’s the difference?</summary>
            <p style={{ margin: "10px 0 0", maxWidth: 760 }}>Retirement spans decades, so a figure in 2060 is hard to judge. “Today’s $” is only a lens over the same plan: it divides each future amount back by inflation so you can read everything in today’s purchasing power. Your underlying plan (savings rate, taxes, and chance of lasting) doesn’t change between views.</p>
          </details>
        </section>

        <section id="about" style={{ marginTop: 56, scrollMarginTop: 20, paddingBottom: 20 }}>
          <SectionLabel color={C.jadeInk}>About</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 22 }} className="grid">
            <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "24px 26px" }}>
              <p style={{ margin: "0 0 14px", fontSize: 15, color: C.ink, lineHeight: 1.65 }}>
                The retirement planner follows your household from today until the plan age: saving while you work, then drawing down in the order you choose.
              </p>
              <p style={{ margin: "0 0 16px", fontSize: 14, color: C.sub, lineHeight: 1.65 }}>
                It uses the announced 2027 contribution limits, federal tax brackets, deductions (including the 2025 to 2028 senior deduction), capital-gains thresholds, Social Security formula, and IRS life-expectancy table for required withdrawals, all indexed for inflation. Employer contributions can be set as a deferral-dependent match (capped by your 401(k) contribution) or an automatic non-elective % of pay. The optional Saver’s Match estimate uses projected modified AGI and modeled retirement contributions; it assumes you meet the eligibility rules and does not reduce contributions for recent account distributions. We pool accounts by type (pre-tax, Roth, and taxable, combining joint and individual brokerage accounts for couples), so required minimum distributions apply to the pooled pre-tax balance using the older living spouse’s age. Before 59½, the Rule of 55 applies only to the eligible current-employer 401(k) or 403(b) balance you identify for the person who retires at 55 or later; traditional IRAs and a spouse’s accounts do not qualify through them. It also models the 3.8% net investment income tax and Medicare income-related surcharges (IRMAA, based on income two years earlier and counted with healthcare). Both partners are assumed to live to the plan age unless you turn on the surviving-spouse test (which also models common-law or community-property cost-basis step-up on taxable brokerage accounts at death), and state tax is one flat rate.
              </p>
              <p style={{ margin: "0 0 16px", fontSize: 14, color: C.sub, lineHeight: 1.65 }}>
                The model leaves out long-term care costs (plan for them inside your healthcare and spending assumptions), Roth conversions, traditional IRA workplace-plan deductibility phase-outs (traditional IRA contributions under “other saving” are treated as deductible up to the annual IRA limit), state-specific tax rules, taxable interest and dividends, home equity, and part-time work. The surviving-spouse test is a single what-if, not a probability.
              </p>
              <p style={{ margin: 0, fontSize: 14, color: C.sub, lineHeight: 1.65, paddingTop: 16, borderTop: `1px solid ${C.panelEdge}` }}>
                Questions or feedback? Reach us at{" "}
                <a href="mailto:fundlysavings@gmail.com" style={{ color: C.goldInk, textDecoration: "none", fontWeight: 500 }}>fundlysavings@gmail.com</a>.
              </p>
            </div>
            <div className="panel-card no-print" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "24px 26px" }}>
              <div style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, marginBottom: 14, fontWeight: 600 }}>Good to know</div>
              <p style={{ margin: "0 0 12px", fontSize: 13.5, color: C.sub, lineHeight: 1.6 }}>
                The main projection uses one steady return. The “Market range” view and “Chance money lasts” score add year-to-year swings, because the order of good and bad years matters most just before and after you retire.
              </p>
              <p style={{ margin: "0 0 12px", fontSize: 13.5, color: C.sub, lineHeight: 1.6 }}>
                Social Security is estimated from today’s pay and your covered-work years, not your SSA earnings record. Enter the age-67 amount from ssa.gov for a closer estimate. This is an educational tool, not financial, investment, tax, or legal advice.
              </p>
              <p style={{ margin: 0, fontSize: 13.5, color: C.ink, lineHeight: 1.6 }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.goldInk} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-1px", marginRight: 5 }}><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                Your numbers stay in your browser and are never sent to a server or seen by anyone, including us. <span style={{ color: C.sub }}>Your plan lives in the page link, which is how sharing works (including anonymized and blank-template links). We count page visits with cookieless Cloudflare Web Analytics, and it never sees anything you enter.{" "}<a href="/legal/#privacy" style={{ color: C.goldInk, textDecoration: "none", fontWeight: 500 }}>Privacy details →</a></span>
              </p>
            </div>
          </div>
          <p className="no-print" style={{ margin: "28px 0 0", textAlign: "center", fontSize: 12, color: C.sub, fontFamily: F.sans }}>
            Sources (as of Dec 2026):{" "}
            <a href="https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500" target="_blank" rel="noopener noreferrer" style={{ color: C.sub }}>IRS 2027 limits (Nov 2026)</a> ·{" "}
            <a href="https://www.ssa.gov/news/en/cola/factsheets/2027.html" target="_blank" rel="noopener noreferrer" style={{ color: C.sub }}>SSA 2027 fact sheet (Oct 2026)</a> ·{" "}
            <a href="https://www.cms.gov/newsroom/fact-sheets/2027-medicare-parts-b-premiums-deductibles" target="_blank" rel="noopener noreferrer" style={{ color: C.sub }}>CMS 2027 Medicare premiums (Nov 2026)</a> ·{" "}
            <a href="https://www.irs.gov/publications/p590b" target="_blank" rel="noopener noreferrer" style={{ color: C.sub }}>IRS Pub. 590-B (RMDs)</a> ·{" "}
            <a href="https://www.fidelity.com/viewpoints/retirement/how-much-do-i-need-to-retire" target="_blank" rel="noopener noreferrer" style={{ color: C.sub }}>Fidelity savings guidelines</a> ·{" "}
            <a href="/legal/" style={{ color: C.sub }}>Terms &amp; Privacy</a> ·{" "}
            <a href="/licenses.txt" style={{ color: C.sub }}>Licenses</a>
          </p>
          <p className="no-print" style={{ margin: "10px 0 0", textAlign: "center", fontSize: 11.5, color: C.sub, fontFamily: F.sans }}>
            Guides:{" "}
            <a href="/social-security-claiming-age-calculator/" style={{ color: C.sub }}>Social Security claiming</a> ·{" "}
            <a href="/irmaa-retirement-calculator/" style={{ color: C.sub }}>Medicare IRMAA</a> ·{" "}
            <a href="/early-retirement-rule-of-55/" style={{ color: C.sub }}>Rule of 55</a> ·{" "}
            <a href="/surviving-spouse-retirement-calculator/" style={{ color: C.sub }}>Surviving spouse</a> ·{" "}
            <a href="/529-tax-deduction/" style={{ color: C.sub }}>50-state 529 tax rules</a>
          </p>
          <p className="no-print" style={{ margin: "10px auto 0", maxWidth: 780, textAlign: "center", fontSize: 11.5, lineHeight: 1.55, color: C.sub, fontFamily: F.sans }}>
            Fundly produces hypothetical estimates for educational use only. Nothing here is financial, investment, tax, or legal advice, and using the site does not create an advisory or fiduciary relationship. Tax laws, benefit formulas, and costs change over time, and all results are provided “as is” with no guarantee of accuracy, so check your numbers with a qualified professional before making financial decisions.
          </p>
        </section>
      </div>

      <RetirementPrint rep={rep} />
    </>
  );
}
