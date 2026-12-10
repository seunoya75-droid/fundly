import React, { useState, useEffect, Suspense, lazy } from "react";
import { C, F, LIGHT, DARK, setActiveTheme, baseCss, arrowNav } from "./ui.jsx";
import CollegePlanner from "./College.jsx";
// If the retirement chunk can't load (an old tab after a deploy replaced the hashed files, or offline), show a
// way back instead of letting React unmount the whole page.
class ChunkBoundary extends React.Component {
  constructor(props) { super(props); this.state = { failed: false, chunk: false }; }
  static getDerivedStateFromError(e) {
    // Only a failed download gets the "site was updated" message; any other crash offers a fresh start.
    return { failed: true, chunk: /dynamically imported module|Importing a module script failed|Loading chunk/i.test(String(e?.message || e)) };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="screen-view" style={{ maxWidth: 1180, margin: "0 auto" }}>
        {this.props.picker}
        <div role="alert" style={{ fontFamily: F.sans, fontSize: 15, color: C.ink, padding: "32px 0", lineHeight: 1.6 }}>
          {this.state.chunk
            ? "The retirement planner couldn’t load — the site may have just been updated, or you’re offline. "
            : "Something went wrong in the retirement planner. Reload to try again, or start a fresh plan. "}
          <button className="tap" onClick={() => location.reload()} style={{ background: C.goldInk, color: C.bg, border: "none", borderRadius: 10, padding: "9px 16px", cursor: "pointer", fontFamily: F.sans, fontSize: 13, fontWeight: 600 }}>Reload</button>
          {!this.state.chunk && <>{" "}<button className="tap" onClick={() => { try { const s = JSON.parse(sessionStorage.getItem("fundly-hashes") || "{}") || {}; s.retirement = ""; sessionStorage.setItem("fundly-hashes", JSON.stringify(s)); } catch { /* ignore */ } location.hash = "#retirement"; location.reload(); }} style={{ background: "none", color: C.ink, border: `1px solid ${C.line}`, borderRadius: 10, padding: "8px 15px", cursor: "pointer", fontFamily: F.sans, fontSize: 13, fontWeight: 600 }}>Start a fresh plan</button></>}
        </div>
      </div>
    );
  }
}

// Loaded on demand so college visitors never download the retirement engine.
const RetirementPlanner = lazy(() => import("./Retirement.jsx"));

// Fundly shell: owns the theme and the savings-goal choice, and mounts the matching planner.
// URL: #p=… is a college plan, #r=… a retirement plan, #college / #retirement just pick a goal.
function initialGoal() {
  try {
    const h = location.hash;
    if (h.startsWith("#r=") || h === "#retirement") return "retirement";
    if (h.startsWith("#p=") || h === "#college") return "college";
    const g = localStorage.getItem("fundly-goal");
    if (g === "college" || g === "retirement") return g;
  } catch { /* ignore */ }
  return "college";
}

const GOALS = [
  { id: "college", title: "College savings", sub: "Kids’ 529s, compounding to age 18",
    icon: <path d="M2 9.5 12 5l10 4.5-10 4.5L2 9.5zM6 12v4.5c0 1.2 2.7 2.5 6 2.5s6-1.3 6-2.5V12M22 9.5V15" /> },
  { id: "retirement", title: "Retirement savings", sub: "Save, claim Social Security, make it last",
    // A beach: tilted umbrella, sand, and a small sun.
    icon: <><path d="M3.5 11.5 15.8 6.4a6.6 6.6 0 0 0-12.3 5.1z" /><path d="M9.6 9 13 18.5" /><path d="M2.5 20.5c3.2-1.4 6.3-1.4 9.5 0s6.3 1.4 9.5 0" /><circle cx="19.8" cy="9.6" r="1.7" /></> },
];

// Both planners report what their plan asks of the monthly budget; once both have been opened this session,
// the picker shows the total, so the two goals aren't planned in isolation.
function BothGoals({ sums }) {
  // Only when both plans ask something of the budget (a retiree saving $0 needs no "do both" advice).
  if (!(sums.college?.monthly > 0 && sums.retirement?.monthly > 0)) return null;
  const c = sums.college.monthly, r = sums.retirement.monthly;
  const m = (n) => "$" + Math.round(n).toLocaleString("en-US");
  return (
    <div role="note" style={{ marginTop: 12, maxWidth: 640, fontFamily: F.sans, fontSize: 13, color: C.sub, lineHeight: 1.55 }}>
      Both plans together: <strong style={{ color: C.ink, fontFamily: F.mono }}>{m(c + r)}/mo</strong> from your budget
      ({m(c)} college + {m(r)} retirement). If you can’t do both, retirement usually comes first — college can be borrowed for; retirement can’t.
    </div>
  );
}

function GoalPicker({ goal, onChange, sums = {} }) {
  return (
    <div className="no-print" role="radiogroup" aria-label="What are you saving for?" onKeyDown={arrowNav} style={{ marginBottom: 30 }}>
      <div style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, letterSpacing: ".1em", textTransform: "uppercase", fontWeight: 600, marginBottom: 10 }}>I’m saving for</div>
      <div className="goal-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12, maxWidth: 640 }}>
        {GOALS.map((g) => {
          const active = goal === g.id;
          return (
            <button key={g.id} role="radio" aria-checked={active} tabIndex={active ? 0 : -1} className="goal-card" onClick={() => onChange(g.id)}
              style={{ display: "flex", alignItems: "center", gap: 14, textAlign: "left", cursor: "pointer", padding: "14px 16px", borderRadius: 14,
                border: `1.5px solid ${active ? C.gold : C.panelEdge}`, background: active ? "rgba(229,181,103,.12)" : C.panel,
                color: C.ink, fontFamily: F.sans, boxShadow: active ? "none" : "0 1px 2px rgba(0,0,0,.04)" }}>
              <span className="goal-icon" style={{ width: 40, height: 40, borderRadius: 11, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
                background: active ? C.goldInk : C.bg, color: active ? C.bg : C.sub, border: `1px solid ${active ? C.goldInk : C.panelEdge}` }}>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{g.icon}</svg>
              </span>
              <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                <span className="goal-title" style={{ fontFamily: F.serif, fontSize: 17, fontWeight: 600 }}>{g.title}</span>
                <span className="goal-sub" style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.35 }}>{g.sub}</span>
              </span>
              <span aria-hidden="true" className="goal-dot" style={{ marginLeft: "auto", width: 18, height: 18, borderRadius: "50%", flexShrink: 0,
                border: `1.5px solid ${active ? C.goldInk : C.sub}`, background: active ? C.goldInk : "transparent", // ring ≥ 3:1 against the card
                boxShadow: active ? `inset 0 0 0 3px ${C.panel}` : "none" }} />
            </button>
          );
        })}
      </div>
      <BothGoals sums={sums} />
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
  // Point the shared palette at the active theme for this render (read by every leaf component).
  setActiveTheme(theme);
  useEffect(() => {
    try { localStorage.setItem("fundly-theme", theme); } catch { /* ignore */ }
    try { document.querySelector('meta[name="theme-color"]')?.setAttribute("content", (theme === "light" ? LIGHT : DARK).bg); } catch { /* ignore */ }
  }, [theme]);

  const [goal, setGoal] = useState(initialGoal);
  // Each planner keeps its plan in the URL hash. Remember the other goal's hash so switching away and back
  // restores what was typed (for this tab's session).
  // Each planner reports its own plan hash whenever the plan changes, so the shell never has to read it back from
  // the URL (which nav anchors like #about or #controls overwrite). Kept for this tab's session.
  const [initialHashes] = useState(() => { try { const o = JSON.parse(sessionStorage.getItem("fundly-hashes") || "{}"); const out = {};
    if (o && typeof o === "object" && !Array.isArray(o)) for (const g of ["college", "retirement"]) if (typeof o[g] === "string" && /^(#[pr]=[A-Za-z0-9+/=%_-]*)?$/.test(o[g])) out[g] = o[g];
    // A full load of a bare #college / #retirement (Back without page cache) restores that goal's remembered plan.
    const h = location.hash; if ((h === "#college" || h === "#retirement") && out[h.slice(1)]) { try { history.replaceState(null, "", location.pathname + location.search + out[h.slice(1)]); } catch { /* ignore */ } }
    return out; } catch { return {}; } });
  const savedHash = React.useRef(initialHashes);
  const remember = (g) => (h) => {
    savedHash.current[g] = h;
    try { sessionStorage.setItem("fundly-hashes", JSON.stringify(savedHash.current)); } catch { /* ignore */ }
  };
  const [sums, setSums] = useState(() => { try { const o = JSON.parse(sessionStorage.getItem("fundly-sums") || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch { return {}; } });
  const reportSum = React.useMemo(() => (g) => (s) => setSums((prev) => {
    if (prev[g]?.monthly === s?.monthly) return prev;
    const next = { ...prev, [g]: s };
    try { sessionStorage.setItem("fundly-sums", JSON.stringify(next)); } catch { /* ignore */ }
    return next;
  }), []);
  const sumCollege = React.useMemo(() => reportSum("college"), [reportSum]);
  const sumRetirement = React.useMemo(() => reportSum("retirement"), [reportSum]);
  const rememberCollege = React.useMemo(() => remember("college"), []); // eslint-disable-line react-hooks/exhaustive-deps
  const rememberRetirement = React.useMemo(() => remember("retirement"), []); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (g) => {
    if (g === goal) return;
    try { localStorage.setItem("fundly-goal", g); } catch { /* ignore */ }
    try { history.replaceState(null, "", location.pathname + location.search + (savedHash.current[g] || "")); } catch { /* ignore */ } // the planner reads it on mount
    setGoal(g);
    window.scrollTo({ top: 0 });
  };
  useEffect(() => { try { localStorage.setItem("fundly-goal", goal); } catch { /* ignore */ } }, [goal]);
  // Back/forward and manual hash edits can switch goal too.
  useEffect(() => {
    const onHash = () => {
      const h = location.hash;
      const to = h.startsWith("#r=") || h === "#retirement" ? "retirement" : h.startsWith("#p=") || h === "#college" ? "college" : null;
      if (!to || to === goal) return;
      // A bare #retirement / #college restores that goal's remembered plan, like the picker does.
      if (h === "#" + to && savedHash.current[to]) { try { history.replaceState(null, "", location.pathname + location.search + savedHash.current[to]); } catch { /* ignore */ } }
      setGoal(to);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [goal]);

  const picker = <GoalPicker goal={goal} onChange={pick} sums={sums} />;
  return (
    <div className="app-root" style={{
      minHeight: "100vh", background: C.bg, color: C.ink, fontFamily: F.sans,
      padding: "clamp(20px,4vw,52px)", backgroundImage: C.glow,
      transition: "background-color .25s ease, color .25s ease",
    }}>
      <style>{baseCss()}</style>
      {goal === "retirement"
        ? <ChunkBoundary key="rb" picker={picker}><Suspense fallback={<div className="screen-view" style={{ maxWidth: 1180, margin: "0 auto" }}>{picker}<div role="status" style={{ color: C.sub, fontFamily: F.sans, fontSize: 14, padding: "40px 0" }}>Loading the retirement planner…</div></div>}>
            <RetirementPlanner key="r" theme={theme} setTheme={setTheme} goalPicker={picker} onPlanHash={rememberRetirement} onSummary={sumRetirement} />
          </Suspense></ChunkBoundary>
        : <CollegePlanner key="c" theme={theme} setTheme={setTheme} goalPicker={picker} onPlanHash={rememberCollege} onSummary={sumCollege} />}
    </div>
  );
}
