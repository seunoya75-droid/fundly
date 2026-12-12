import React, { useState, useEffect, Suspense, lazy } from "react";
import { C, F, LIGHT, DARK, setActiveTheme, baseCss, arrowNav } from "./ui.jsx";
import { routePreset } from "./seoRoutes.js";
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
            ? "The retirement planner couldn’t load. The site may have just been updated, or you’re offline. "
            : "Something went wrong in the retirement planner. Reload to try again, or start a fresh plan. "}
          <button className="tap" onClick={() => location.reload()} style={{ background: C.goldInk, color: C.bg, border: "none", borderRadius: 8, padding: "9px 16px", cursor: "pointer", fontFamily: F.sans, fontSize: 13, fontWeight: 600 }}>Reload</button>
          {!this.state.chunk && <>{" "}<button className="tap" onClick={() => { try { const s = JSON.parse(sessionStorage.getItem("fundly-hashes") || "{}") || {}; s.retirement = ""; sessionStorage.setItem("fundly-hashes", JSON.stringify(s)); } catch { /* ignore */ } location.hash = "#retirement"; location.reload(); }} style={{ background: "none", color: C.ink, border: `1px solid ${C.controlEdge}`, borderRadius: 8, padding: "8px 15px", cursor: "pointer", fontFamily: F.sans, fontSize: 13, fontWeight: 600 }}>Start a fresh plan</button></>}
        </div>
      </div>
    );
  }
}

// Loaded on demand so college visitors never download the retirement engine.
const RetirementPlanner = lazy(() => import("./Retirement.jsx"));

const DEFAULT_TITLE = "Fundly: College & Retirement Savings Planner";

function shareLandingMode(pathname = typeof location !== "undefined" ? location.pathname : "/") {
  const clean = String(pathname || "/").replace(/\/+$/, "");
  if (clean === "/s" || clean === "/s/plan") return "plan";
  if (clean === "/s/anon") return "anon";
  if (clean === "/s/template") return "template";
  if (clean === "/s/qr") return "qr";
  return null;
}

function isStartFromSharePath(pathname = typeof location !== "undefined" ? location.pathname : "/") {
  return String(pathname || "/").replace(/\/+$/, "") === "/start/from-share";
}

// Fundly shell: owns the theme and the savings-goal choice, and mounts the matching planner.
// URL: #p=… is a college plan, #r=… a retirement plan, #college / #retirement just pick a goal.
function initialGoal() {
  try {
    const h = location.hash;
    if (h.startsWith("#r=") || h === "#retirement") return "retirement";
    if (h.startsWith("#p=") || h === "#college") return "college";
    const preset = routePreset();
    if (preset?.goal) return preset.goal;
    const g = localStorage.getItem("fundly-goal");
    if (g === "college" || g === "retirement") return g;
  } catch { /* ignore */ }
  return "college";
}

const GOALS = [
  { id: "college", title: "College savings", short: "College", sub: "Kids’ 529s, compounding to age 18",
    icon: <path d="M2 9.5 12 5l10 4.5-10 4.5L2 9.5zM6 12v4.5c0 1.2 2.7 2.5 6 2.5s6-1.3 6-2.5V12M22 9.5V15" /> },
  { id: "retirement", title: "Retirement savings", short: "Retirement", sub: "Save, claim Social Security, make it last",
    // A beach: tilted umbrella, sand, and a small sun.
    icon: <><path d="M3.5 11.5 15.8 6.4a6.6 6.6 0 0 0-12.3 5.1z" /><path d="M9.6 9 13 18.5" /><path d="M2.5 20.5c3.2-1.4 6.3-1.4 9.5 0s6.3 1.4 9.5 0" /><circle cx="19.8" cy="9.6" r="1.7" /></> },
];

function GoalPicker({ goal, onChange, theme }) {
  // Compact mode switch: recessed track + clearly lifted thumb (high contrast in both light and dark) so gold stays reserved for primary actions.
  const dark = theme === "dark";
  return (
    <div className="no-print goal-wrap" role="radiogroup" aria-label="What are you saving for?" onKeyDown={arrowNav}>
      <div className="goal-grid" style={{ display: "inline-flex", gap: 3, padding: 3, borderRadius: 8, background: C.goalTrack, border: `1px solid ${C.controlEdge}` }}>
        {GOALS.map((g) => {
          const active = goal === g.id;
          return (
            <button key={g.id} role="radio" aria-checked={active} aria-label={`${g.title}: ${g.sub}`} title={g.sub} tabIndex={active ? 0 : -1} className="goal-card tap" onClick={() => onChange(g.id)}
              style={{ display: "inline-flex", alignItems: "center", gap: 7, cursor: "pointer", padding: "6px 14px 6px 11px", borderRadius: 8, border: "1px solid transparent",
                background: active ? C.goalThumb : "transparent", color: active ? C.ink : C.sub,
                boxShadow: active ? (dark ? "0 1px 3px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.15)" : "0 1px 3px rgba(0,0,0,.09), 0 0 0 0.5px rgba(0,0,0,.04)") : "none",
                fontFamily: F.sans, fontSize: 13.5, fontWeight: active ? 600 : 500, whiteSpace: "nowrap" }}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={active ? (dark ? C.gold : C.goldInk) : "currentColor"} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{g.icon}</svg>
              {g.short}
            </button>
          );
        })}
      </div>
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
  const setAndSaveTheme = React.useCallback((next) => {
    setTheme((prev) => {
      const val = typeof next === "function" ? next(prev) : next;
      try { localStorage.setItem("fundly-theme", val); } catch { /* ignore */ }
      return val;
    });
  }, []);
  // Point the shared palette at the active theme for this render (read by every leaf component).
  setActiveTheme(theme);
  useEffect(() => {
    try { document.querySelector('meta[name="theme-color"]')?.setAttribute("content", (theme === "light" ? LIGHT : DARK).bg); } catch { /* ignore */ }
  }, [theme]);
  // Follow OS theme changes when the user hasn't picked an explicit override.
  useEffect(() => {
    try {
      if (!window.matchMedia) return undefined;
      const mq = window.matchMedia("(prefers-color-scheme: light)");
      const onChange = (e) => {
        try {
          const saved = localStorage.getItem("fundly-theme");
          if (saved === "light" || saved === "dark") return;
        } catch { /* ignore */ }
        setTheme(e.matches ? "light" : "dark");
      };
      mq.addEventListener?.("change", onChange);
      return () => mq.removeEventListener?.("change", onChange);
    } catch { return undefined; }
  }, []);

  const [goal, setGoal] = useState(initialGoal);
  const [shareBanner, setShareBanner] = useState(() => { try { return shareLandingMode(); } catch { return null; } });
  // Each planner keeps its plan in the URL hash. Remember the other goal's hash so switching away and back
  // restores what was typed (for this tab's session).
  // Each planner reports its own plan hash whenever the plan changes, so the shell never has to read it back from
  // the URL (which nav anchors like #about or #controls overwrite). Kept for this tab's session.
  const [initialHashes] = useState(() => { try { const o = JSON.parse(sessionStorage.getItem("fundly-hashes") || "{}"); const out = {};
    if (o && typeof o === "object" && !Array.isArray(o)) for (const g of ["college", "retirement"]) if (typeof o[g] === "string" && /^(#[pr]=[A-Za-z0-9+/=%_-]*)?$/.test(o[g])) out[g] = o[g];
    // A full load of a bare #college / #retirement (Back without page cache) restores that goal's remembered plan,
    // except on /s/ or /s/template/ share landings (never leak the recipient's own session plan under a shared-link banner).
    const h = location.hash; if (!shareLandingMode() && (h === "#college" || h === "#retirement") && out[h.slice(1)]) { try { history.replaceState(null, "", location.pathname + location.search + out[h.slice(1)]); } catch { /* ignore */ } }
    return out; } catch { return {}; } });
  const savedHash = React.useRef(initialHashes);
  const initialShareHash = React.useRef(undefined);
  const remember = (g) => (h) => {
    if (shareLandingMode() || isStartFromSharePath()) {
      if (initialShareHash.current === undefined) {
        initialShareHash.current = h;
      } else if (h !== initialShareHash.current) {
        // Recipient edited a shared plan/template (or started their own plan from /start/from-share/):
        // drop the temporary landing path back to "/" and dismiss the banner so copying/reloading later
        // never keeps a personal plan on a noindex share/activation path.
        try { history.replaceState(null, "", "/" + location.search + h); } catch { /* ignore */ }
        document.title = DEFAULT_TITLE;
        initialShareHash.current = undefined;
        setShareBanner(null);
      }
    }
    savedHash.current[g] = h;
    try { sessionStorage.setItem("fundly-hashes", JSON.stringify(savedHash.current)); } catch { /* ignore */ }
  };
  const rememberCollege = React.useMemo(() => remember("college"), []); // eslint-disable-line react-hooks/exhaustive-deps
  const rememberRetirement = React.useMemo(() => remember("retirement"), []); // eslint-disable-line react-hooks/exhaustive-deps
  // Switching with the arrow keys re-creates the picker inside the other planner, which drops keyboard focus.
  // Remember that focus was in the picker and give it back to the selected card once the new one is on screen.
  const kbdFocus = React.useRef(false);
  const pick = (g) => {
    if (g === goal) return;
    kbdFocus.current = !!document.activeElement?.closest?.('[role="radiogroup"][aria-label="What are you saving for?"]');
    try { localStorage.setItem("fundly-goal", g); } catch { /* ignore */ }
    const leavingSeo = !!routePreset();
    const leavingShare = !!shareLandingMode() || isStartFromSharePath();
    const basePath = leavingSeo || leavingShare ? "/" : location.pathname;
    try { history.replaceState(null, "", basePath + location.search + (savedHash.current[g] || "")); } catch { /* ignore */ } // the planner reads it on mount
    if (leavingSeo || leavingShare) document.title = DEFAULT_TITLE;
    if (leavingShare) setShareBanner(null);
    setGoal(g);
    window.scrollTo({ top: 0 });
  };
  useEffect(() => { try { localStorage.setItem("fundly-goal", goal); } catch { /* ignore */ } }, [goal]);
  useEffect(() => {
    if (!kbdFocus.current) return undefined;
    let tries = 0;
    const id = setInterval(() => {
      const el = [...document.querySelectorAll('.goal-grid [role="radio"][aria-checked="true"]')].find((x) => !x.closest("[data-fallback]")); // not the loading placeholder's copy
      const a = document.activeElement;
      if (a && a !== document.body && !a.closest?.(".goal-grid")) { kbdFocus.current = false; clearInterval(id); return; } // the person moved on
      if (el) { el.focus(); if (document.activeElement === el) { kbdFocus.current = false; clearInterval(id); return; } }
      if (++tries > 30) { kbdFocus.current = false; clearInterval(id); }
    }, 100);
    return () => clearInterval(id);
  }, [goal]);
  // A plan link pasted into a tab that already shows that planner: the planner only reads the hash when it mounts,
  // so remount it (the planners write their own hash with replaceState, which doesn't fire this event).
  const [rev, setRev] = useState(0);
  // Back/forward and manual hash edits can switch goal too.
  useEffect(() => {
    const onHash = () => {
      const h = location.hash;
      const to = h.startsWith("#r=") || h === "#retirement" ? "retirement" : h.startsWith("#p=") || h === "#college" ? "college" : null;
      if (to && to === goal && (h.startsWith("#p=") || h.startsWith("#r="))) { setRev((r) => r + 1); return; }
      if (!to || to === goal) return;
      // A bare #retirement / #college restores that goal's remembered plan, like the picker does.
      if (!shareLandingMode() && !isStartFromSharePath() && h === "#" + to && savedHash.current[to]) { try { history.replaceState(null, "", location.pathname + location.search + savedHash.current[to]); } catch { /* ignore */ } }
      setGoal(to);
    };
    const onPop = () => {
      const mode = shareLandingMode();
      initialShareHash.current = undefined;
      setShareBanner(mode);
      const h = location.hash;
      const to = h.startsWith("#r=") || h === "#retirement" ? "retirement" : h.startsWith("#p=") || h === "#college" ? "college" : routePreset()?.goal || null;
      if (to && to !== goal) setGoal(to);
      else setRev((r) => r + 1);
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onPop);
    return () => { window.removeEventListener("hashchange", onHash); window.removeEventListener("popstate", onPop); };
  }, [goal]);

  const startOwnPlan = () => {
    initialShareHash.current = undefined;
    savedHash.current[goal] = "";
    try { sessionStorage.setItem("fundly-hashes", JSON.stringify(savedHash.current)); } catch { /* ignore */ }
    try { history.pushState(null, "", `/start/from-share/${location.search}#${goal}`); } catch { /* ignore */ }
    document.title = DEFAULT_TITLE;
    setShareBanner(null);
    setRev((r) => r + 1);
    window.scrollTo({ top: 0 });
  };

  const picker = <GoalPicker goal={goal} onChange={pick} theme={theme} />;
  return (
    <div className="app-root" style={{
      minHeight: "100vh", background: C.bg, color: C.ink, fontFamily: F.sans,
      padding: "clamp(16px,2.8vw,32px) clamp(20px,4vw,52px) clamp(28px,4vw,52px)", backgroundImage: C.glow,
      transition: "background-color .25s ease, color .25s ease",
    }}>
      <style>{baseCss()}</style>
      {shareBanner && (
        <div role="status" className="no-print" style={{
          maxWidth: 1180, margin: "0 auto 14px", padding: "10px 14px", borderRadius: 14,
          background: C.panel, border: `1px solid ${C.panelEdge}`, display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px 14px", flexWrap: "wrap",
          fontFamily: F.sans, fontSize: 12.5, color: C.sub, lineHeight: 1.45,
        }}>
          <span style={{ flex: "1 1 280px" }}>
            <strong style={{ color: C.ink }}>
              {shareBanner === "template" ? "Shared template." : shareBanner === "anon" ? "Anonymized shared plan." : "Shared plan."}
            </strong>{" "}
            {shareBanner === "template"
              ? "Personal names, balances, and salaries were removed. Enter your own numbers to make it yours."
              : shareBanner === "anon"
                ? "Names were removed, while the numbers were kept. Edit any figure freely. Everything stays in your browser."
                : "Edit any number freely. Everything stays in your browser."}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
            <button type="button" className="tap-ctrl" onClick={startOwnPlan}
              style={{ background: C.goldInk, border: `1px solid ${C.goldInk}`, color: C.bg, borderRadius: 8, cursor: "pointer", fontFamily: F.sans, fontSize: 12.5, fontWeight: 600, padding: "6px 12px", whiteSpace: "nowrap" }}>
              Start your own plan
            </button>
            <button type="button" className="tap" onClick={() => setShareBanner(null)}
              style={{ background: "transparent", border: "none", color: C.sub, cursor: "pointer", fontFamily: F.sans, fontSize: 12.5, fontWeight: 500, padding: 0, whiteSpace: "nowrap", textDecoration: "underline" }}>
              Dismiss
            </button>
          </span>
        </div>
      )}
      {goal === "retirement"
        ? <ChunkBoundary key="rb" picker={picker}><Suspense fallback={<div className="screen-view" data-fallback="" style={{ maxWidth: 1180, margin: "0 auto" }}>{picker}<div role="status" style={{ color: C.sub, fontFamily: F.sans, fontSize: 14, padding: "40px 0" }}>Loading the retirement planner…</div></div>}>
            <RetirementPlanner key={`r${rev}`} theme={theme} setTheme={setAndSaveTheme} goalPicker={picker} onPlanHash={rememberRetirement} />
          </Suspense></ChunkBoundary>
        : <CollegePlanner key={`c${rev}`} theme={theme} setTheme={setAndSaveTheme} goalPicker={picker} onPlanHash={rememberCollege} />}
    </div>
  );
}
