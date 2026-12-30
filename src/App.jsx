import React, { useState, useEffect, Suspense, lazy } from "react";
import { C, F, LIGHT, DARK, setActiveTheme, baseCss, arrowNav, HomeContext, writeUrl, currentUrl, currentHash, dropPendingUrl } from "./ui.jsx";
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
      <div className="screen-view u-App-1" >
        {this.props.picker}
        <div role="alert" className="u-App-2">
          {this.state.chunk
            ? "The retirement planner couldn’t load. The site may have just been updated, or you’re offline. "
            : "Something went wrong in the retirement planner. Reload to try again, or start a fresh plan. "}
          <button className="tap u-App-3" onClick={() => location.reload()} >Reload</button>
          {!this.state.chunk && <>{" "}<button className="tap u-App-4" onClick={() => { try { const s = JSON.parse(sessionStorage.getItem("fundly-hashes") || "{}") || {}; delete s.retirement; if (s.keys) delete s.keys.retirement; sessionStorage.setItem("fundly-hashes", JSON.stringify(s)); } catch { /* ignore */ } dropPendingUrl(); writeUrl(location.pathname + "#retirement"); location.reload(); }} >Start a fresh plan</button></>}
        </div>
      </div>
    );
  }
}

// Loaded on demand so college visitors never download the retirement engine.
const RetirementPlanner = lazy(() => import("./Retirement.jsx"));

const DEFAULT_TITLE = "Fundly: College & Retirement Savings Planner";

function shareLandingMode(pathname = typeof location !== "undefined" ? currentUrl().pathname : "/") {
  const clean = String(pathname || "/").replace(/\/+$/, "");
  if (clean === "/s" || clean === "/s/plan") return "plan";
  if (clean === "/s/anon") return "anon";
  if (clean === "/s/template") return "template";
  if (clean === "/s/qr") return "qr";
  return null;
}

function isStartFromSharePath(pathname = typeof location !== "undefined" ? currentUrl().pathname : "/") {
  return String(pathname || "/").replace(/\/+$/, "") === "/start/from-share";
}

// Fundly shell: owns the theme and the savings-goal choice, and mounts the matching planner.
// URL: #p=… is a college plan, #r=… a retirement plan, #college / #retirement just pick a goal.
// A link, bookmark or typed address, as opposed to a reload or Back.
function navigatedHere() {
  try { const t = performance.getEntriesByType("navigation")[0]?.type; return !t || t === "navigate"; } catch { return true; }
}

function initialGoal() {
  try {
    const h = currentHash(); // a write that hasn't landed yet still says which planner the visitor is on
    if (h.startsWith("#r=") || h === "#retirement") return "retirement";
    if (h.startsWith("#p=") || h === "#college") return "college";
    const preset = routePreset(currentUrl().pathname);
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

// One saved plan per planner, in "fundly-hashes" for this tab: the visitor's own. The rule, for each report a planner makes:
//  1. The saved plan is on screen: follow it (edits, Reset, Undo, the dollar view).
//  2. Another plan is on screen: it becomes the saved one when the visitor changes its numbers. Sample numbers (a guide
//     page, Reset) never replace a saved plan, and going back to what the page opened with (Undo) is not a change.
//  3. Nothing saved: a plan the page opened with at the visitor's own address is kept (a bookmark, a restored tab), but
//     not on a reload or Back in a tab that had already been here.
// Each planner sends a `key`: its numbers in one fixed form, without the dollar view. Compare keys, never addresses.
const noPlanIn = (hash) => !hash.startsWith("#p=") && !hash.startsWith("#r=");

function GoalPicker({ goal, onChange, theme }) {
  // Compact mode switch: recessed track + clearly lifted thumb (high contrast in both light and dark) so gold stays reserved for primary actions.
  const dark = theme === "dark";
  return (
    <div className="no-print goal-wrap" role="radiogroup" aria-label="What are you saving for?" onKeyDown={arrowNav}>
      <div className="goal-grid u-App-5" >
        {GOALS.map((g) => {
          const active = goal === g.id;
          return (
            <button key={g.id} role="radio" aria-checked={active} aria-label={`${g.title}: ${g.sub}`} title={g.sub} tabIndex={active ? 0 : -1} className="goal-card tap" onClick={() => onChange(g.id)}
              style={{ display: "inline-flex", alignItems: "center", gap: 7, cursor: "pointer", padding: "6px 14px 6px 11px", borderRadius: 8, border: `1px solid ${active ? C.controlEdge : "transparent"}`,
                background: active ? C.neutralTint : "transparent", color: active ? C.ink : C.sub,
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
  // Read from storage every time, so a page restored by the Back button never works from an old copy.
  const fallback = React.useRef({}); // used only when storage is unavailable
  const readPlans = () => {
    try {
      const o = JSON.parse(sessionStorage.getItem("fundly-hashes") || "{}"), out = {};
      for (const g of ["college", "retirement"]) {
        const h = o?.[g], k = o?.keys?.[g];
        if (typeof h === "string" && /^(#[pr]=[A-Za-z0-9+/=%_-]*)?$/.test(h)) out[g] = typeof k === "string" ? { h, key: k } : { h, key: h, old: true }; // old: saved before keys
      }
      return out;
    } catch { return { ...fallback.current }; }
  };
  const savePlan = (g, plan) => {
    const all = { ...readPlans(), [g]: plan };
    fallback.current = all;
    const o = { keys: {} };
    for (const [id, p] of Object.entries(all)) { o[id] = p.h; if (!p.old) o.keys[id] = p.key; }
    try { sessionStorage.setItem("fundly-hashes", JSON.stringify(o)); } catch { /* ignore */ }
  };
  // A full load of an address with no plan (the home page, a bare #college, an in-page anchor) opens the saved plan.
  // Not on a guide page, which shows its own sample, or a share landing, which must not show the recipient's plan.
  const openSaved = (g) => {
    const at = currentUrl().pathname, own = readPlans()[g];
    if (!own?.h || !noPlanIn(currentHash()) || shareLandingMode() || isStartFromSharePath() || routePreset(at)) return false;
    writeUrl(at + location.search + own.h);
    return true;
  };
  // Nothing stored yet means a new tab, or one the browser closed and brought back: the plan in its address is the
  // only copy, so it is kept however the page was reached. Marked at once, so a later reload doesn't count.
  const [newTab] = useState(() => { try { if (sessionStorage.getItem("fundly-hashes") !== null) return false; sessionStorage.setItem("fundly-hashes", "{}"); return true; } catch { return false; } });
  useState(() => openSaved(initialGoal()));
  const seen = React.useRef({}); // what each planner last showed, this page only
  const [rev, setRev] = useState(0);
  // The mounted planner: the key it opened with, its last key, and whether the visitor has touched anything since.
  const mounted = React.useRef({});
  if (mounted.current.id !== `${goal}${rev}`) mounted.current = { id: `${goal}${rev}`, onLoad: mounted.current.id === undefined, at: currentHash(), base: undefined, last: undefined, sample: true, touched: false };
  const touch = () => { mounted.current.touched = true; };
  // The plan to open for a planner: the saved one. With none saved, whatever it last showed.
  const planFor = (g) => (readPlans()[g] || seen.current[g])?.h || "";
  // Before the saved plan takes the place of another typed or shared one, keep that one a Back away.
  const keepBackEntry = () => {
    const own = readPlans()[goal], shown = seen.current[goal];
    if (shown && shown.key !== own?.key && !mounted.current.sample) { try { history.pushState(null, "", currentUrl().href); } catch { /* ignore */ } }
  };
  const initialShareKey = React.useRef(undefined);
  const remember = (g) => (h, { key, sample, auto }) => {
    const m = mounted.current, last = m.last, shared = shareLandingMode() || isStartFromSharePath();
    if (shared) {
      if (initialShareKey.current === undefined) {
        initialShareKey.current = key;
      } else if (key !== initialShareKey.current) {
        // Recipient edited a shared plan/template (or started their own plan from /start/from-share/):
        // drop the temporary landing path back to "/" and dismiss the banner so copying/reloading later
        // never keeps a personal plan on a noindex share/activation path.
        writeUrl("/" + location.search + h);
        document.title = DEFAULT_TITLE;
        initialShareKey.current = undefined;
        setShareBanner(null);
      }
    }
    const borrowed = shared || !!routePreset(currentUrl().pathname);
    const own = readPlans()[g];
    seen.current[g] = { h, key };
    m.last = key;
    m.sample = sample;
    // `mine`: what this planner shows is the saved plan itself, not merely the same numbers reached on another plan.
    if (last === undefined) {
      m.base = key;
      m.mine = !!own && (own.old ? m.at === own.h : own.key === key);
      if (m.mine && own.old) savePlan(g, { h, key });
    }
    let keep = false;
    if (last === undefined) keep = !own && !shared && !sample && m.onLoad && (newTab || navigatedHere()); // rule 3
    else if (m.mine && last === own?.key) keep = true; // rule 1
    else if (auto) m.base = key; // the planner changed it by itself (an unreachable lock released)
    else keep = m.touched && key !== last && key !== m.base && (own ? !sample : !sample || !borrowed); // rule 2
    if (keep) { m.mine = true; savePlan(g, { h, key }); }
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
    const leavingSeo = !!routePreset(currentUrl().pathname);
    const leavingShare = !!shareLandingMode() || isStartFromSharePath();
    const basePath = leavingSeo || leavingShare ? "/" : currentUrl().pathname;
    keepBackEntry();
    writeUrl(basePath + location.search + planFor(g)); // the planner reads it on mount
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
  // Back/forward and manual hash edits can switch goal too.
  useEffect(() => {
    const onHash = () => {
      const h = location.hash;
      const to = h.startsWith("#r=") || h === "#retirement" ? "retirement" : h.startsWith("#p=") || h === "#college" ? "college" : null;
      if (to && to === goal && (h.startsWith("#p=") || h.startsWith("#r="))) { setRev((r) => r + 1); return; }
      if (!to || to === goal) return;
      // A bare #retirement / #college restores that goal's remembered plan, like the picker does.
      if (!shareLandingMode() && !isStartFromSharePath() && h === "#" + to && planFor(to)) { writeUrl(location.pathname + location.search + planFor(to)); }
      setGoal(to);
    };
    const onPop = () => {
      // A bookmarked or modified-click in-page anchor (#how, #controls) still fires popstate (plain clicks use jumpTo). It
      // carries no plan, so rebuilding the planner from it would reload the example over whatever the visitor typed.
      const hash = location.hash;
      if (hash && hash !== "#" && !hash.startsWith("#p=") && !hash.startsWith("#r=") && hash !== "#college" && hash !== "#retirement") return;
      const mode = shareLandingMode();
      initialShareKey.current = undefined;
      setShareBanner(mode);
      const h = location.hash;
      const to = h.startsWith("#r=") || h === "#retirement" ? "retirement" : h.startsWith("#p=") || h === "#college" ? "college" : routePreset(currentUrl().pathname)?.goal || null;
      // A bare #retirement / #college typed into this tab restores that goal's plan before the planner reads the address.
      if (!mode && !isStartFromSharePath() && to && h === "#" + to && planFor(to)) writeUrl(location.pathname + location.search + planFor(to));
      // Back to the plain home address: open the saved plan, not a sample.
      else openSaved(to || goal);
      if (to && to !== goal) setGoal(to);
      else setRev((r) => r + 1);
    };
    // A page brought back whole by the Back button gets no popstate: an address with no plan still means the saved one.
    const onShow = (e) => {
      if (!e.persisted) return;
      const own = readPlans()[goal];
      if (own && own.key !== seen.current[goal]?.key && openSaved(goal)) setRev((r) => r + 1);
    };
    window.addEventListener("pageshow", onShow);
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onPop);
    return () => { window.removeEventListener("pageshow", onShow); window.removeEventListener("hashchange", onHash); window.removeEventListener("popstate", onPop); };
  }, [goal]); // eslint-disable-line react-hooks/exhaustive-deps

  const startOwnPlan = () => {
    initialShareKey.current = undefined;
    delete seen.current[goal]; // their saved plan stays
    dropPendingUrl();
    try { history.pushState(null, "", `/start/from-share/${location.search}#${goal}`); } catch { /* ignore */ }
    document.title = DEFAULT_TITLE;
    setShareBanner(null);
    setRev((r) => r + 1);
    window.scrollTo({ top: 0 });
  };

  const picker = <GoalPicker goal={goal} onChange={pick} theme={theme} />;
  // The logo, from a guide page or share link: the home address, with the visitor's saved plan if they have one.
  const goHome = () => {
    const own = readPlans()[goal], shown = seen.current[goal];
    if (own && own.key !== shown?.key) { keepBackEntry(); writeUrl("/" + location.search + own.h); setRev((r) => r + 1); }
    else writeUrl("/" + location.search + (shown?.h || ""));
    document.title = DEFAULT_TITLE;
    setShareBanner(null);
  };

  return (
    <HomeContext.Provider value={goHome}>
      <div className="app-root u-App-6" onClickCapture={touch} onPointerDownCapture={touch} onKeyDownCapture={touch} onChangeCapture={touch} >
        <style>{baseCss()}</style>
        {shareBanner && (
          <div role="status" className="no-print u-App-7" >
            <span className="u-App-8">
              <strong className="u-App-9">
                {shareBanner === "template" ? "Shared template." : shareBanner === "anon" ? "Anonymized shared plan." : "Shared plan."}
              </strong>{" "}
              {shareBanner === "template"
                ? "Personal names, balances, and salaries were removed. Enter your own numbers to make it yours."
                : shareBanner === "anon"
                  ? "Names were removed, while the numbers were kept. Edit any figure freely. Everything stays in your browser."
                  : "Edit any number freely. Everything stays in your browser."}
            </span>
            <span className="u-App-10">
              <button type="button" className="tap-ctrl u-App-11" onClick={startOwnPlan}
                >
                Start your own plan
              </button>
              <button type="button" className="tap u-App-12" onClick={() => setShareBanner(null)}
                >
                Dismiss
              </button>
            </span>
          </div>
        )}
        {goal === "retirement"
          ? <ChunkBoundary key="rb" picker={picker}><Suspense fallback={<div className="screen-view u-App-1" data-fallback="" >{picker}<div role="status" className="u-App-13">Loading the retirement planner…</div></div>}>
              <RetirementPlanner key={`r${rev}`} theme={theme} setTheme={setAndSaveTheme} goalPicker={picker} onPlanHash={rememberRetirement} />
            </Suspense></ChunkBoundary>
          : <CollegePlanner key={`c${rev}`} theme={theme} setTheme={setAndSaveTheme} goalPicker={picker} onPlanHash={rememberCollege} />}
      </div>
    </HomeContext.Provider>
  );
}
