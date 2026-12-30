import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { ReferenceLine, XAxis, YAxis } from "recharts";
import { BarStat, BasisToggle, C, CurrencyInput, F, Field, StaleNote, writeUrl, currentUrl, TopNav, UndoToast, fmt, fmtK, jumpTo, niceTicks, useQr, scrollBehavior } from "./ui.jsx";
import { exportRetirementCSV } from "./retirement/exportCsv.js";
import { QuickStart } from "./QuickStart.jsx";
import { useNarrow } from "./useNarrow.js";
import { RETIREMENT_DATA_YEAR, STATE_TAX_DATA_YEAR, retirementStale, stateTaxStale } from "./dataFreshness.js";
import { routePreset } from "./seoRoutes.js";
import { retirementStateInfo } from "./stateTax.js";
import { ODDS_BAR, SS, claimFactor, isRetiredNow, ownMonthly, personDefaults, planDefaults, simulate, stripRetirementAnon, stripRetirementTemplate, sustainableSpend, withSaving, sanitizePlan } from "./retireEngine.js";
import { computeOdds } from "./oddsWorker.js";
import RetirementPrint from "./RetirementPrint.jsx";
import { BAR_PCT, ORDERS, RISK_BAR, guideMultiple } from "./retirement/constants.js";
import { DEFAULT_ENCODED, encodePlan, parseHash } from "./retirement/planUrl.js";
import { nodeText } from "./retirement/nodeText.js";
import { Panel, PanelGroup } from "./retirement/parts.jsx";
import { WhatIfPanelBody } from "./retirement/panels/WhatIfPanelBody.jsx";
import { ReadinessPanelBody } from "./retirement/panels/ReadinessPanelBody.jsx";
import { StrategyPanelBody } from "./retirement/panels/StrategyPanelBody.jsx";
import { SsTimingPanelBody } from "./retirement/panels/SsTimingPanelBody.jsx";
import { TaxesPanelBody } from "./retirement/panels/TaxesPanelBody.jsx";
import { HealthPanelBody } from "./retirement/panels/HealthPanelBody.jsx";
import { SurvivorPanelBody } from "./retirement/panels/SurvivorPanelBody.jsx";
import { AssumptionsPanelBody } from "./retirement/panels/AssumptionsPanelBody.jsx";
import { YearTablePanelBody } from "./retirement/panels/YearTablePanelBody.jsx";
import { ResultCard } from "./retirement/sections/ResultCard.jsx";
import { ControlsSidebar } from "./retirement/sections/ControlsSidebar.jsx";
import { HowItWorks } from "./retirement/sections/HowItWorks.jsx";
import { AboutSection } from "./retirement/sections/AboutSection.jsx";
import { PageHeader } from "./retirement/sections/PageHeader.jsx";
import { PersonCard } from "./retirement/sections/PersonCard.jsx";

// Odds + solvers run in a worker; a stale run is cancelled by replacing the worker.
function makeWorker() {
  try { return new Worker(new URL("./oddsWorker.js", import.meta.url), { type: "module" }); } catch { return null; }
}

// Plans loaded from an address list their keys in another order, so compare them in one normal form.
const comparable = (plan, real) => encodePlan(sanitizePlan(plan), real);

// The starting plan of an address: a guide page sets up a couple or an early retirement.
function presetPlan(preset) {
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
}

export default function RetirementPlanner({ theme, setTheme, goalPicker, onPlanHash }) {
  const boot = useMemo(parseHash, []);
  const preset = useMemo(() => (boot ? null : routePreset(currentUrl().pathname)), [boot]);
  const narrow = useNarrow();
  const [plan, setPlan] = useState(() => {
    if (boot?.plan) return boot.plan;
    return presetPlan(preset);
  });
  const [real, setReal] = useState(() => (boot ? boot.real : false));
  // The guide page this visit started on, if any: its sample still counts as sample numbers after a reload or a goal switch.
  const guideSample = useMemo(() => {
    const here = routePreset(currentUrl().pathname);
    try {
      if (here?.goal === "retirement") sessionStorage.setItem("fundly-ret-sample", here.slug);
      return comparable(presetPlan(here?.goal === "retirement" ? here : routePreset("/" + (sessionStorage.getItem("fundly-ret-sample") || ""))), false);
    } catch { return comparable(presetPlan(here), false); }
  }, []);
  const [view, setView] = useState("balance");
  const [crashTest, setCrashTest] = useState(false); // optional −25% crash in year 1 of retirement (Good vs. bad markets)
  const [scrub, setScrub] = useState(null); // age under the pointer or keyboard slider
  const switchView = (next) => { setView(next); setScrub(null); };
  const [open, setOpen] = useState(() => {
    const p = preset?.openPanel;
    return p && p !== "ss" ? { [p]: true } : {};
  });
  const [tableYears, setTableYears] = useState("ret"); // year-by-year table: retirement years first
  const [tableEnd, setTableEnd] = useState(false);
  // Re-check the "more below" fade whenever the table opens or its rows change (a short table needs none).
  const measureTable = (reset) => {
    const el = document.getElementById("yby");
    if (!el) return;
    if (reset) el.scrollTop = 0;
    setTableEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 4);
  };
  useEffect(() => measureTable(true), [tableYears, open.table]);
  const [ssOpen, setSsOpen] = useState(() => (preset?.openPanel === "ss" ? { on: true } : {}));
  const [indivTaxOpen, setIndivTaxOpen] = useState(() => !!(plan.hh === 2 && (plan.people[0].taxable > 0 || plan.people[1].taxable > 0)));
  const [menuOpen, setMenuOpen] = useState(false);
  const [qrRequested, setQrRequested] = useState(false);
  const menuBtnRef = React.useRef(null);
  const [showBar, setShowBar] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [undoSnap, setUndoSnap] = useState(null);
  const autoChange = React.useRef(false); // the next plan change is the planner's own, not the visitor's
  const undoTimer = React.useRef(null);
  useEffect(() => () => clearTimeout(undoTimer.current), []);
  const tog = (k) => setOpen((o) => ({ ...o, [k]: !o[k] }));

  const hh = plan.hh;
  const setP = (i, patch) => setPlan((pl) => {
    const people = pl.people.map((p, j) => {
      if (j === i) {
        const np = { ...p, ...patch };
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
  // Apply in "What would it take": remember only the fields it can change, so Undo leaves later edits alone.
  const applyWithUndo = (message, change) => {
    clearTimeout(undoTimer.current);
    setUndoSnap({ message, applied: plan });
    undoTimer.current = setTimeout(() => setUndoSnap(null), 15000);
    change();
  };
  const resetAll = () => {
    const curEnc = encodePlan(plan, real);
    if (curEnc && curEnc !== DEFAULT_ENCODED) {
      clearTimeout(undoTimer.current);
      setUndoSnap({ plan, real, open, ssOpen, indivTaxOpen, view, crashTest });
      undoTimer.current = setTimeout(() => setUndoSnap(null), 6000);
    }
    setPlan(planDefaults()); setReal(false); setOpen({}); setSsOpen({}); setIndivTaxOpen(false); setView("balance"); setCrashTest(false); setScrub(null);
  };
  const undoReset = () => {
    if (!undoSnap) return;
    clearTimeout(undoTimer.current);
    const s = undoSnap;
    if (s.applied) {
      const back = s.applied;
      setPlan((pl) => ({ ...pl, spend: back.spend, people: pl.people.map((p, j) => {
        const { defPct, otherMo, lock, retAge, ssYears } = back.people[j];
        return { ...p, defPct, otherMo, lock, retAge, ssYears };
      }) }));
      setUndoSnap(null);
      return;
    }
    setPlan(s.plan); setReal(s.real); setOpen(s.open); setSsOpen(s.ssOpen);
    setIndivTaxOpen(s.indivTaxOpen); setView(s.view); setCrashTest(!!s.crashTest); setScrub(null);
    setUndoSnap(null);
  };

  // ── URL sync, print title, install prompt, sticky bar ──────────────────────────
  useEffect(() => {
    const enc = encodePlan(plan, real);
    // The address is clean only when a reload of it would give this same plan: a guide page loads its own sample.
    const at = currentUrl(), clean = comparable(plan, real) === comparable(presetPlan(routePreset(at.pathname)), false);
    writeUrl(!enc || clean ? at.pathname + at.search : `#r=${enc}`);
    // For the saved plan: one fixed form of the plan (the same before and after a reload), plus a key without the
    // dollar view (App.jsx says how it is used).
    const kept = comparable(plan, real), key = comparable(plan, false);
    onPlanHash?.(kept === comparable(planDefaults(), false) ? "" : `#r=${kept}`, { key, sample: isExampleNumbers, auto: autoChange.current });
    autoChange.current = false;
  }, [plan, real]); // eslint-disable-line react-hooks/exhaustive-deps
  const { planUrl, anonUrl, templateUrl, qrUrl, isExampleNumbers } = useMemo(() => {
    const enc = encodePlan(plan, real);
    const encDefaultBasis = encodePlan(plan, false);
    const aEnc = encodePlan(stripRetirementAnon(plan), real);
    const tEnc = encodePlan(stripRetirementTemplate(plan), real);
    const base = typeof window !== "undefined" ? window.location.origin + "/" : "https://fundlysavings.com/";
    const isDef = !enc || enc === DEFAULT_ENCODED;
    return {
      isDefaultPlan: isDef,
      isExampleNumbers: !encDefaultBasis || [comparable(planDefaults(), false), guideSample].includes(comparable(plan, false)),
      planUrl: isDef ? `${base}s/plan/#retirement` : `${base}s/plan/#r=${enc}`,
      anonUrl: !aEnc || aEnc === DEFAULT_ENCODED ? `${base}s/anon/#retirement` : `${base}s/anon/#r=${aEnc}`,
      templateUrl: !tEnc || tEnc === DEFAULT_ENCODED ? `${base}s/template/#retirement` : `${base}s/template/#r=${tEnc}`,
      qrUrl: isDef ? `${base}s/qr/#retirement` : `${base}s/qr/#r=${enc}`,
    };
  }, [plan, real, guideSample]);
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
  useEffect(() => { needs.forEach((nd, k) => { if (nd === null && dplan.people[k]?.lock) { autoChange.current = true; setP(k, { lock: false }); } }); }, [needsKey]); // eslint-disable-line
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
  const dfl = useCallback((t) => (real ? Math.pow(1 + infl, -t) : 1), [real, infl]);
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
  // Pay the plan still counts: a person who is already retired has no salary to base spending suggestions on.
  const workingIncome = people.reduce((a, p) => a + (isRetiredNow(p) ? 0 : p.income), 0);
  const allRetiredNow = people.every((p) => isRetiredNow(p));
  const saveRow = rows[0];
  const savedYr = saveRow ? saveRow.contribPre + saveRow.contribRoth + saveRow.contribTaxable + saveRow.employer + saveRow.saverMatch : 0;
  const workingNow = !!saveRow && !allRetiredNow;
  const saveRate = workingNow && saveRow.wages > 0 ? (savedYr / saveRow.wages) * 100 : null;
  const matchRate = workingNow && saveRow.wages > 0 ? (saveRow.employer / saveRow.wages) * 100 : 0;
  const target = eff.spend;
  // Never "100% of target" beside "Short of the goal", nor 99% beside a plan that lasts.
  const fundedRaw = target > 0 ? Math.min(999, Math.round((sustain / target) * 100)) : null;
  const fundedPct = fundedRaw == null ? null : res.ok ? Math.max(100, fundedRaw) : Math.min(99, fundedRaw);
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
      ? { kind: "ok", color: C.jadeInk, label: "Checking market odds", detail: `Lasts ${untilDetail} at a steady return; checking bumpy markets…` }
      : succ >= ODDS_BAR
      ? { kind: "ok", color: C.jadeInk, label: "On track", detail: `Lasts ${untilDetail} — even through most rough markets.` }
      : succ >= RISK_BAR
      ? { kind: "warn", color: C.warnInk, label: "Borderline", detail: `Lasts ${untilDetail} in an average market, but vulnerable to bad timing.` }
      : { kind: "risk", color: C.roseInk, label: "At risk in bad markets", detail: `Lasts ${untilDetail} at a steady return, but runs short in most downturns.` };
  const verdictFill = verdict.kind === "ok" ? C.jade : verdict.kind === "warn" ? C.warn : C.rose;
  const verdictPlain = verdict.label;
  const p0Working = !isRetiredNow(people[0]);
  const atToday = fr.t === 0;

  // balance chart data
  const chartData = useMemo(() => rows.map((r) => {
    const d = dfl(r.t);
    return { age: r.age, age2: n === 2 ? r.age2 : undefined, year: r.year, P: r.P * d, R: r.R * d, X: r.X * d };
  }), [rows, n, dfl]);
  const incomeData = useMemo(() => rows.filter((r) => r.t >= fr.t && r.need > 0).map((r) => {
    const d = dfl(r.t);
    return { age: r.age, age2: n === 2 ? r.age2 : undefined, year: r.year, ss: r.ss * d, pension: r.pension * d, earn: Math.max(0, r.netWork) * d, wP: r.wP * d, wR: r.wR * d, wX: r.wX * d, gap: r.shortfall * d, surplus: r.surplus || 0, line: (r.need + r.tax) * d, tax: r.tax * d, fed: r.fedTax * d, state: r.stateTax * d, pen: r.penalty * d };
  }), [rows, fr.t, n, dfl]);
  // Optional interactive stress test: a −25% market drop in year 1 of retirement (full tax/RMD fidelity).
  const crashRes = useMemo(() => {
    if (!crashTest || view !== "odds" || !retired) return null;
    const crashT = fr.t;
    const gAcc = 1 + (eff.rAcc - (eff.fee || 0)) / 100;
    const gRet = 1 + (eff.rRet - (eff.fee || 0)) / 100;
    return simulate(eff, {
      growth: (t, anyRet) => (t === crashT ? 0.75 : (anyRet ? gRet : gAcc)),
    });
  }, [crashTest, view, retired, eff, fr.t]);
  const crashLabel = atToday ? "−25% crash this year" : `−25% crash at age ${fr.age}`;
  const mcData = useMemo(() => (mc?.bands ?? []).map((b, t) => {
    const d = dfl(t);
    const r = rows[t];
    const cr = crashRes?.rows?.[t];
    return { age: age0 + t, age2: n === 2 ? (r ? r.age2 : people[1].age + t) : undefined, year: r ? r.year : undefined, base: b.p10 * d, lo: (b.p50 - b.p10) * d, hi: (b.p90 - b.p50) * d, p50: b.p50 * d, crash: cr ? cr.total * d : undefined };
  }), [mc, age0, rows, n, people, crashRes, dfl]);
  const mcSummary = useMemo(() => {
    if (!mcData.length) return null;
    const last = mcData[mcData.length - 1];
    const weakDepleted = mcData.find((d, idx) => idx > 0 && d.base <= 0.5);
    return {
      endAge: last.age,
      typicalEnd: last.p50,
      weakEnd: last.base,
      weakDepletedAge: weakDepleted ? weakDepleted.age : null,
    };
  }, [mcData]);

  const scrubRow = view === "balance" && scrub != null ? chartData.find((d) => d.age === scrub) : null;
  const hasB = { P: chartData.some((d) => d.P > 0.5), R: chartData.some((d) => d.R > 0.5), X: chartData.some((d) => d.X > 0.5) };
  const hasI = Object.fromEntries(["ss", "pension", "earn", "wP", "wR", "wX", "gap", "fed", "state", "pen"].map((k) => [k, incomeData.some((d) => d[k] > 0.5)]));
  const yMaxOf = (arr) => Math.max(1, ...arr);
  const balTop = niceTicks(yMaxOf(chartData.map((d) => d.P + d.R + d.X)));
  const incTop = niceTicks(yMaxOf(incomeData.map((d) => Math.max(d.ss + d.pension + d.earn + d.wP + d.wR + d.wX + d.gap, d.line))));
  const taxTop = niceTicks(yMaxOf(incomeData.map((d) => d.fed + d.state + d.pen)));
  const mcTop = niceTicks(yMaxOf(mcData.map((d) => Math.max(d.base + d.lo + d.hi, d.crash || 0))));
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

  // Direct labels on the Good vs. bad markets chart (Lucky / Typical / Unlucky), placed where the bands are widest away from edges.
  const mcLabels = (() => {
    if (!mcData.length) return [];
    const lo = age0 + res.T * 0.25, hi = age0 + res.T * 0.85, gapYrs = Math.max(3, Math.round(res.T * 0.08));
    const cands = mcData.filter((d) => d.age >= lo && d.age <= hi && !(retired && Math.abs(d.age - fr.age) < gapYrs));
    const pk = (cands.length ? cands : mcData).reduce((a, d) => ((d.lo + d.hi) > (a.lo + a.hi) ? d : a), (cands.length ? cands : mcData)[0]);
    const out = [];
    const top = pk.base + pk.lo + pk.hi;
    if (pk.hi > yTop * 0.08) out.push({ x: pk.age, y: pk.p50 + pk.hi * 0.55, l: "Lucky" });
    if (top > yTop * 0.12) out.push({ x: pk.age, y: pk.p50, l: "Typical" });
    if (pk.lo > yTop * 0.08) out.push({ x: pk.age, y: pk.base + pk.lo * 0.45, l: "Unlucky" });
    return out;
  })();

  // Keyboard scrub over the active Retirement chart (mirrors College's role="slider" over age).
  const activeSeries = view === "balance" ? chartData : view === "odds" ? mcData : incomeData;
  const scrubMin = activeSeries.length ? activeSeries[0].age : age0;
  const scrubMax = activeSeries.length ? activeSeries[activeSeries.length - 1].age : age0 + res.T;
  const scrubDefault = view === "balance" && retired ? fr.age : scrubMax;
  const scrubCur = scrub != null ? Math.min(scrubMax, Math.max(scrubMin, scrub)) : scrubDefault;
  const activeScrubRow = scrub != null ? activeSeries.find((d) => d.age === scrubCur) : null;
  const chartKeys = (e) => {
    const cur = scrub ?? scrubDefault;
    const next = { ArrowLeft: cur - 1, ArrowDown: cur - 1, ArrowRight: cur + 1, ArrowUp: cur + 1, Home: scrubMin, End: scrubMax, Escape: null }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    if (next === null) { setScrub(null); return; }
    setScrub(Math.min(scrubMax, Math.max(scrubMin, next)));
  };
  const scrubReadout = (() => {
    if (!activeScrubRow || view === "balance") return null;
    const yr = activeScrubRow.year ? ` (${activeScrubRow.year})` : "";
    const ageLabel = n === 2 && activeScrubRow.age2 != null ? `Ages ${activeScrubRow.age} / ${activeScrubRow.age2}${yr}` : `Age ${activeScrubRow.age}${yr}`;
    if (view === "income") {
      const inc = (activeScrubRow.ss || 0) + (activeScrubRow.pension || 0) + (activeScrubRow.earn || 0) + (activeScrubRow.wP || 0) + (activeScrubRow.wR || 0) + (activeScrubRow.wX || 0);
      return `${ageLabel}: Income ${fmt(inc)} vs. outflow ${fmt(activeScrubRow.line || 0)}${activeScrubRow.gap > 0.5 ? ` · gap ${fmt(activeScrubRow.gap)}` : ""}`;
    }
    if (view === "taxes") {
      return `${ageLabel}: Total tax ${fmt((activeScrubRow.fed || 0) + (activeScrubRow.state || 0) + (activeScrubRow.pen || 0))}`;
    }
    return `${ageLabel}: Typical ${fmt(activeScrubRow.p50 || 0)} · Lucky ${fmt((activeScrubRow.base || 0) + (activeScrubRow.lo || 0) + (activeScrubRow.hi || 0))} · Unlucky ${fmt(activeScrubRow.base || 0)}${activeScrubRow.crash != null ? ` · Crash ${fmt(activeScrubRow.crash)}` : ""}`;
  })();
  const scrubValueText = scrubReadout
    || (scrubRow
      ? `Age ${scrubRow.age}${scrubRow.year ? ` (${scrubRow.year})` : ""}: ${fmt(scrubRow.P + scrubRow.R + scrubRow.X)} total`
      : `Age ${scrubDefault}: ${fmt(heroValue)}`);

  // Announce settled plan changes to screen readers (matches College's polite live region).
  const liveSummary = `${verdict.label}: ${fmt(heroValue)} ${atToday ? "saved today" : `at age ${fr.age}`}${succ != null ? `, ${succLabel} chance money lasts` : ""}.`;
  const [liveText, setLiveText] = useState("");
  const liveLast = React.useRef(liveSummary);
  useEffect(() => {
    if (liveSummary === liveLast.current) return;
    liveLast.current = liveSummary;
    const t = setTimeout(() => setLiveText(liveSummary), 900);
    return () => clearTimeout(t);
  }, [liveSummary]);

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
  // Where a balance came from: the start, what was added, and growth, up to year `upTo` and a balance `value` in the shown dollars.
  const breakdownTo = (upTo, value) => {
    let youSaved = 0, empMatch = 0;
    for (let t = 0; t < upTo && t < rows.length; t++) {
      const r = rows[t], d = dfl(r.t);
      youSaved += ((r.contribPre || 0) + (r.contribRoth || 0) + (r.contribTaxable || 0)) * d;
      empMatch += ((r.employer || 0) + (r.saverMatch || 0)) * d;
    }
    const growth = value - totalBal - youSaved - empMatch;
    return { start: totalBal, youSaved, empMatch, growth, share: (growth / value) * 100 };
  };
  const accBreakdown = useMemo(() => {
    if (!retired || fr.t <= 0 || !(heroValue > 0)) return null;
    return breakdownTo(fr.t, heroValue);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retired, fr.t, heroValue, rows, totalBal, dfl]);
  // Scrubbing the chart before retirement: the same breakdown at that age, so the footer follows the hero like college's does.
  // After retirement withdrawals mix in, so the line keeps showing the figures at retirement.
  const scrubT = scrubRow ? chartData.indexOf(scrubRow) : -1;
  const scrubBreakdown = accBreakdown && scrubRow && scrubT >= 0 && scrubT < fr.t && scrubRow.P + scrubRow.R + scrubRow.X > 0
    ? breakdownTo(scrubT, scrubRow.P + scrubRow.R + scrubRow.X) : null;
  // Lazy fee-drag estimate: only computed when Assumptions is open and fee > 0.
  const feeDrag = useMemo(() => {
    if (!open.assume || !(eff.fee > 0) || !retired) return 0;
    const noFee = simulate({ ...eff, fee: 0 }, { keepRows: false });
    const baseAtRet = (noFee.firstRet?.total ?? noFee.endTotal) * dfl(fr.t);
    return Math.max(0, baseAtRet - heroValue);
  }, [open.assume, eff, retired, fr.t, heroValue, dfl]);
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
  const topBracket = Math.round(Math.max(0, ...allRetRows.map((x) => x.marginal || 0)) * 100);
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
  // Where a figure sits against a rule of thumb ("Near" = within 5%). A position, not a pass or fail.
  const versus = (x, guide) => (x > guide * 1.05 ? "Above" : x < guide * 0.95 ? "Below" : "Near");
  const checks = [
    multiple != null && { label: "Saved so far", value: `${multiple.toFixed(1)}× pay`, position: versus(multiple, gMult), good: versus(multiple, gMult) !== "Below",
      guide: `Guideline at age ${avgAge}: about ${gMult.toFixed(1)}× salary (10× by 67).` },
    workingNow && saveRate != null && { label: "Savings rate", value: `${saveRate.toFixed(1)}%`, position: versus(saveRate, 15), good: versus(saveRate, 15) !== "Below",
      guide: "Guideline: save about 15% of pay each year, counting your employer’s match." },
    rr != null && { label: "Income replaced", value: `${rr}%`, position: rr > 80 ? "Above" : rr < 55 ? "Below" : "In range", good: rr >= 55 && rr <= 80,
      guide: `Guideline: roughly 55% to 80% of pre-retirement pay, measured at ${own} age ${ckAge} (first year everyone is retired and collecting Social Security).`,
      detail: rr > 80 ? "Yours is above that range: you plan to spend more than most retirees do." : rr < 55 ? "Yours is below that range, which is fine for a lean or early retirement if the spending target is realistic." : "" },
    savingsReplace != null && { label: "Covered by savings", value: `${Math.round(savingsReplace)}% of pay`, position: versus(Math.round(savingsReplace), 45), good: versus(Math.round(savingsReplace), 45) !== "Above",
      guide: "Guideline: savings (pensions included) cover about 45% of pre-retirement pay, and Social Security covers the rest.",
      detail: `Measured at ${own} age ${ckAge}.${versus(Math.round(savingsReplace), 45) === "Below" ? " Lower is better here: your savings have less to cover." : ""}${Math.round(savingsReplace) > 55 ? " Yours leans on savings more than that, which takes a bigger nest egg and leaves the plan more exposed to market downturns." : ""}${bridge ? ` Before that (${bridge.to - 1 > bridge.from ? `ages ${bridge.from} to ${bridge.to - 1}` : `age ${bridge.from}`}), savings carry more of the load.` : ""}` },
  ].filter(Boolean);
  // Closed panel states a fact, never a score: the hero's odds are the only verdict on the plan.
  const checksSummary = !checks.length ? "" : multiple != null ? `Saved ${multiple.toFixed(1)}× pay` : `${checks[0].label} ${checks[0].value}`;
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
  // `insight` carries the numbers (the printout uses it). On screen a plan under the bar gets `insightShort`,
  // because the "What would it take" panel right below already lists the same three answers.
  const [insight, insightShort] = useMemo(() => {
    const same = (node) => [node, node];
    const join = (bits) => bits.map((b, i) => <React.Fragment key={i}>{i ? (i === bits.length - 1 ? (bits.length > 2 ? ", or " : " or ") : ", ") : null}{b}</React.Fragment>);
    const need0 = needs[0], cur0 = ownMonthly(people[0]);
    const levers = (withSpend) => {
      const bits = [], words = [];
      if (p0Working && need0 != null && need0.monthly > cur0 + 5) bits.push(<>save <strong>{fmt(need0.monthly)}/mo</strong> ({Math.round(need0.pctPay)}% of {poss(0)} pay{people[0].matchPct > 0 ? ", excl. match" : ""}) instead of {fmt(cur0)}</>);
      if (p0Working && need0 != null && need0.monthly > cur0 + 5) words.push("save more");
      if (p0Working && earliest != null && earliest > people[0].retAge) bits.push(<>{n === 2 ? (youI(0) ? "you retire" : `${nm(0)} retires`) : "retire"} at <strong>{earliest}</strong></>);
      if (p0Working && earliest != null && earliest > people[0].retAge) words.push("retire later");
      if (withSpend) { bits.push(withSpend); words.push("spend less"); }
      return { bits, words };
    };
    const spendBit = spend85 > 0 ? <>keep lifestyle spending to about <strong>{fmt(lensSpend(spend85))}</strong>/yr{real ? "" : " (first year)"}</> : spend85 === 0 ? null : <>spend less</>;
    const wayOut = () => {
      const { bits, words } = levers(spendBit);
      if (!bits.length) return null;
      return [<>To reach an <strong>{BAR_PCT}%</strong> chance: {join(bits)}.</>, <>To reach an <strong>{BAR_PCT}%</strong> chance, you could {join(words)}.</>];
    };
    if (!res.ok) {
      // The hero's verdict already says when savings run out; show the way out once the solvers answer.
      if (solversPending) return same(null);
      return wayOut() || same(<>Even much lower spending doesn’t reach an {BAR_PCT}% chance. Consider working longer or adding income.</>);
    }
    if (succ == null) {
      return same(null); // the hero already says it is checking the odds
    }
    if (succ < ODDS_BAR) {
      return (!solversPending && wayOut()) || same(null);
    }
    if (p0Working && earliest != null && earliest < people[0].retAge) {
      return same(<>You could stop work as early as <strong>{earliest}</strong> ({people[0].retAge - earliest} year{people[0].retAge - earliest === 1 ? "" : "s"} sooner) and keep at least an {BAR_PCT}% chance of lasting to {eff.planTo}. <span className="u-Retirement-1">Retiring earlier means fewer years of saving and more years to fund.</span></>);
    }
    const p = people.findIndex((q, k) => q.claimAge > q.age && res.ssStart[k] < 70);
    if (p >= 0) {
      const gain = (claimFactor(70) / claimFactor(res.ssStart[p]) - 1) * 100; // from when benefits actually start
      return same(<>Waiting from <strong>{res.ssStart[p]}</strong> to <strong>70</strong> to claim Social Security raises {n === 2 ? poss(p) : "the"} monthly check by about <strong>{Math.round(gain)}%</strong>, for life. <button type="button" className="no-print tap-inline quiet-link" onClick={() => { setSsOpen((o) => ({ ...o, on: true })); requestAnimationFrame(() => document.getElementById("sstiming")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" })); }}>See it in your plan →</button></>);
    }
    return same(null); // nothing to add beyond the hero's verdict
  }, [res, sustain, earliest, spend85, needsKey, depletedAge, real, eff, fr.t, succ, solversPending]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Export: CSV ──
  const exportCSV = () => exportRetirementCSV({ allRetiredNow, real, eff, succ, succLabel, mcSims, effStateInfo, n, dies, people, nm, res, rows, dfl });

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
        ...(isRetiredNow(p) ? [] : [[p.otherMo > 0 ? `401(k) · ${p.matchMode === "auto" ? "auto" : "match"} · other` : `401(k) · ${p.matchMode === "auto" ? "auto" : "match"}`, `${p.defPct}% · ${p.matchPct}%${p.matchMode !== "auto" && (p.matchRate ?? 100) !== 100 ? ` (${p.matchRate}%)` : ""}${p.otherMo > 0 ? ` · ${fmt(p.otherMo)}/mo` : ""}`]]),
        ["Social Security", `${fmt(res.pia[i] * claimFactor(res.ssStart[i]))}/mo ${p.claimAge <= p.age ? "now" : `@ ${res.ssStart[i]}`}`],
        ...(p.pension > 0 ? [["Pension", `${fmt(p.pension)}/mo @ ${p.pensionAge}`]] : []),
      ] })),
      hero: { value: heroValue, retAge: fr.age, label: !retired ? "savings at plan end" : atToday ? "savings today" : "projected savings at retirement", context: retired ? `${n === 2 ? `${own} ` : ""}age ${fr.age} in ${retYear}` : "end of plan" },
      // Compact wording for the one-page print (the screen version names both partners' ages).
      verdict: { kind: verdict.kind, label: verdictPlain, detail: !res.ok ? `Savings run out around ${n === 2 ? `${own} age` : "age"} ${depletedAge}.` : succ == null ? `Lasts ${n === 2 ? "to the plan end" : `to age ${eff.planTo}`} at a steady return.` : `Lasts ${n === 2 ? "to the plan end" : `to age ${eff.planTo}`} at a steady return, and in ${succLabel} of 500 simulated markets.` },
      funded: { supports: lensSpend(sustain), target: lensSpend(target), pct: fundedPct, odds: succ, oddsLabel: succLabel, sims: mcSims, bar: ODDS_BAR, way: nodeText(insight) },
      chart: chartData, years: yrs,
      assume: [[allRetiredNow ? "Return" : "Return before/after", allRetiredNow ? `${eff.rRet}%${eff.fee > 0 ? ` (−${eff.fee}% fee)` : ""}` : `${eff.rAcc}% / ${eff.rRet}%${eff.fee > 0 ? ` (−${eff.fee}% fee)` : ""}`], ["Inflation · raises", `${eff.infl}% · ${eff.wage}%`],
        ...(n === 2 ? [["Joint brokerage", fmtK(eff.jointTaxable || 0)]] : []),
        ["Lifestyle (today’s $)", `${fmt(eff.spend)}/yr${eff.drift !== 0 ? ` (${eff.drift > 0 ? "+" : ""}${eff.drift}%/yr)` : ""}`], ["Plan runs to age", `${eff.planTo}`], ["State tax", effStateInfo ? `${eff.stateTax}% (${effStateInfo.code})` : `${eff.stateTax}% flat`],
        ["Roth money you put in", `${eff.rothBasisPct}%`], ["Dividends · interest", `${eff.divYield}% · ${eff.intYield}%`],
        ["Withdrawal order", ORDERS.find((o) => o.id === eff.order)?.name], ["Chance money lasts", succLabel]],
      notes: `Balances grow at the annual return you entered, the same every year. Healthcare costs rise faster than inflation. Required minimum distributions and the 10% early-withdrawal penalty are modeled.${eff.stress && eff.hh === 2 ? ` Test: ${dies(eff.stress.who)} at ${eff.stress.age} (${eff.basisStepUp === "community" ? "community-property 100% basis step-up" : eff.basisStepUp === "none" ? "no basis step-up" : "common-law basis step-up"}${eff.pensionSurv > 0 ? `, ${eff.pensionSurv}% pension continues` : ""}).` : ""}`,
    };
  }, [res, rows, eff, real, qr, heroValue, sustain, fundedPct, succLabel, chartData, insight]); // eslint-disable-line react-hooks/exhaustive-deps

  const personCard = (p, i) => <PersonCard key={i} p={p} i={i} n={n} needs={needs} nm={nm} pcol={pcol} pink={pink} res={res} setP={setP} setSsOpen={setSsOpen} ssOpen={ssOpen} />;

  // Age ticks at round decades (or 5s on short spans), plus both ends — never an odd 8-year step.
  const ageTicks = (a0, a1) => {
    const step = a1 - a0 > 40 ? 10 : 5, t = [a0];
    for (let a = Math.ceil((a0 + 1) / step) * step; a < a1; a += step) if (a - a0 >= step / 2 && a1 - a >= step / 2) t.push(a);
    if (a1 > a0) t.push(a1);
    return t;
  };
  const viewTabs = [{ v: "balance", l: "Savings" }, { v: "income", l: "Income" }, { v: "taxes", l: "Taxes" }, { v: "odds", l: <><span className="hide-narrow">Good vs. bad markets</span><span className="show-narrow">Markets</span></> }];
  const xDomain = [age0, age0 + res.T];
  const retLine = retired && fr.age > age0 ? <ReferenceLine x={fr.age} stroke={C.sub} strokeDasharray="4 4" strokeOpacity={0.7} label={{ value: "retire", position: "insideTopRight", fill: C.sub, fontSize: 12, fontFamily: F.sans }} /> : null;
  const barView = view === "income" || view === "taxes";
  const xAxis = <XAxis dataKey="age" {...(barView ? { ticks: ageTicks(incomeData[0]?.age ?? fr.age, incomeData[incomeData.length - 1]?.age ?? fr.age), interval: 0 } : { type: "number", domain: xDomain, allowDecimals: false, ticks: ageTicks(xDomain[0], xDomain[1]) })} tick={{ fill: C.sub, fontSize: 12, fontFamily: F.mono }} stroke={C.panelEdge} tickLine={false}
    label={{ value: `${own} age`, position: "insideBottom", offset: -2, fill: C.sub, fontSize: 12 }} />;
  const yAxis = <YAxis domain={[0, yTop]} ticks={ticksFor} tickFormatter={fmtK} axisLine={false} tickLine={false} tick={{ fill: C.sub, fontSize: 12, fontFamily: F.mono }} width={46} />;
  const heroContext = scrubRow
    ? `${n === 2 ? "Combined household balance" : "Savings"} · ${n === 2 ? (youI(0) ? `when you are ${scrubRow.age}` : `when ${nm(0)} is ${scrubRow.age}`) : `at age ${scrubRow.age}`} (${scrubRow.year})`
    : !retired
      ? n === 2 ? "Combined household savings · at the end of the plan" : "Savings at the end of the plan"
      : atToday
        ? n === 2 ? "Combined household savings · today" : "Savings today"
        : `${n === 2 ? "Combined household savings" : "Retirement savings"} · ${youI(0) ? `when you turn ${fr.age}` : `when ${nm(0)} turns ${fr.age}`} (${retYear})`;

  const quickStart = (
    <QuickStart isExample={isExampleNumbers}>
              <Field who="Quick start" label="Your age" value={plan.people[0].age} onChange={(v) => setP(0, { age: v })} min={18} max={75} step={1} suffix="yrs" limits={[18, 85]} />
              {isRetiredNow(plan.people[0])
        ? <CurrencyInput who="Quick start" label="Lifestyle spending per year" value={plan.spend} onChange={(v) => setPl({ spend: v })} base={200000} step={1000} max={50000000} noSlider />
        : <CurrencyInput who="Quick start" label="Salary today" value={plan.people[0].income} onChange={(v) => setP(0, { income: v })} base={250000} step={1000} max={5000000} noSlider />}
              <CurrencyInput who="Quick start" label="Pre-tax savings (401(k), IRA)" value={plan.people[0].preTax} onChange={(v) => setP(0, { preTax: v })} base={500000} step={5000} noSlider />
            </QuickStart>
  );
  return (
    <>
      <div role="region" aria-label="Plan summary" className="no-print u-Retirement-2" style={{ transform: showBar ? "translateY(0)" : "translateY(-100%)" }}>
        <div className="u-Retirement-3">
          <span className="u-Retirement-4">◆</span>
          <BarStat color={C.palette[3]} label={<span className="hide-narrow">{atToday && retired ? "Saved today" : "At retirement"}</span>} value={fmt(heroValue)} strong />
          <BarStat color={verdictFill} ink={verdict.color} label="Lasts" value={res.ok ? `to ${eff.planTo}` : `to ${depletedAge}`} />
          <span className="hide-narrow"><BarStat color={verdictFill} ink={verdict.color} label="Chance it lasts" value={succLabel} /></span>
          {n === 2 && <a className="tap u-Retirement-5 hide-narrow chart-jump" href="#results" onClick={(e) => { e.preventDefault(); document.getElementById("results")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" }); }}>See chart ↑</a>}
          <a className="tap u-Retirement-5" href="#controls" onClick={jumpTo}>Adjust</a>
        </div>
      </div>

      <div className="screen-view u-Retirement-6" >
        <TopNav theme={theme} setTheme={setTheme} goalPicker={goalPicker} aboutHref="/about/#retirement" />
        <StaleNote stale={retirementStale()} what="tax rules, Social Security and Medicare figures" year={RETIREMENT_DATA_YEAR} />
        <StaleNote stale={!!plan.retState && stateTaxStale()} what="state tax rules" year={STATE_TAX_DATA_YEAR} />

        <PageHeader beforeActions={narrow ? quickStart : null} anonUrl={anonUrl} exportCSV={exportCSV} handleInstall={handleInstall} installPrompt={installPrompt} isExampleNumbers={isExampleNumbers} menuBtnRef={menuBtnRef} menuOpen={menuOpen} planUrl={planUrl} setMenuOpen={setMenuOpen} setQrRequested={setQrRequested} templateUrl={templateUrl} />

        <div  className="grid u-Retirement-7">
          <ControlsSidebar applyRetState={applyRetState} ssOpen={ssOpen} setSsOpen={setSsOpen} hh={hh} indivTaxOpen={indivTaxOpen} n={n} personCard={personCard} plan={plan} pn={pn} resetAll={resetAll} retStateInfo={retStateInfo} setCount={setCount} setIndivTaxOpen={setIndivTaxOpen} setP={setP} setPl={setPl} showBar={showBar} totalIncome={workingIncome} />

          <main className="u-Retirement-8">
            {!narrow && quickStart}
            <div className="basis-assume">
            <div className="m-basis u-Retirement-12" >
              <span className="basis-lead u-Retirement-13" >Show amounts in</span>
              <BasisToggle real={real} onChange={setReal} futureSub="with inflation" />
            </div>
            <div className="u-Retirement-14">
              <span>Assuming</span>
              <strong className="u-Retirement-15">{allRetiredNow ? `${eff.rRet}% return` : `${eff.rAcc}% before / ${eff.rRet}% after retirement`}{eff.fee > 0 ? ` (−${eff.fee}% fees)` : ""}</strong><button onClick={() => { setOpen((o) => ({ ...o, assume: true })); requestAnimationFrame(() => document.getElementById("assumptions")?.scrollIntoView({ behavior: scrollBehavior(), block: "center" })); }} className="no-print tap-inline u-Retirement-16" >Edit</button>
            </div>
            </div>

            <ResultCard accBreakdown={scrubBreakdown || accBreakdown} breakdownAge={scrubBreakdown ? scrubRow.age : null} age0={age0} atToday={atToday} avgTax={avgTax} bandLabels={bandLabels} bucket={bucket} chartData={chartData} chartKeys={chartKeys} chartSummary={chartSummary} crashLabel={crashLabel} crashRes={crashRes} crashTest={crashTest} dfl={dfl} dies={dies} earnColor={earnColor} eff={eff} fr={fr} ft={ft} fundedPct={fundedPct} fyRow={fyRow} hasB={hasB} hasI={hasI} heroContext={heroContext} heroValue={heroValue} incomeData={incomeData} insight={insightShort} isExampleNumbers={isExampleNumbers} lensSpend={lensSpend} liveText={liveText} matchRate={matchRate} mcData={mcData} mcLabels={mcLabels} mcSims={mcSims} mcStale={mcStale} mcSummary={mcSummary} n={n} nm={nm} outflow={outflow} overflowYr={overflowYr} own={own} people={people} real={real} res={res} retLine={retLine} retYear={retYear} retired={retired} saveRate={saveRate} savedYr={savedYr} scrub={scrub} scrubCur={scrubCur} scrubMax={scrubMax} scrubMin={scrubMin} scrubReadout={scrubReadout} scrubRow={scrubRow} scrubValueText={scrubValueText} setCrashTest={setCrashTest} setOpen={setOpen} setPl={setPl} setScrub={setScrub} setView={switchView} solversPending={solversPending} succ={succ} succLabel={succLabel} sustain={sustain} taxJump={taxJump} taxLater={taxLater} theme={theme} untilDetail={untilDetail} verdict={verdict} verdictFill={verdictFill} view={view} viewTabs={viewTabs} workingNow={workingNow} xAxis={xAxis} yAxis={yAxis} />

            <div className="no-print tap-tail chart-meta">
              <span className="chart-meta-note">Educational estimate, not financial or tax advice. <a href="/about/#retirement" target="_blank" rel="noopener noreferrer" className="tap-inline chart-meta-link">About &amp; FAQ →</a></span>
            </div>

            <PanelGroup label="Strengthen your plan">
            <Panel id="whatif" title={`What would it take for an ${BAR_PCT}% chance`} open={!!open.whatif} onToggle={() => tog("whatif")}
              summary={solversPending ? "checking simulated markets…" : whatIfSummary} summaryColor={!solversPending && succ != null && succ < ODDS_BAR ? C.goldInk : undefined}><WhatIfPanelBody applyWithUndo={applyWithUndo} cap1={cap1} dplan={dplan} earliestAll={earliestAll} eff={eff} lensSpend={lensSpend} mcSims={mcSims} n={n} needs={needs} nm={nm} people={people} poss={poss} setP={setP} setPl={setPl} solversPending={solversPending} spend85={spend85} succ={succ} succLabel={succLabel} target={target} youI={youI} /></Panel>

            <Panel id="readiness" title="Compare to guidelines" open={!!open.ready} onToggle={() => tog("ready")} summary={checksSummary}><ReadinessPanelBody checks={checks} /></Panel>
            </PanelGroup>

            <PanelGroup label="Go deeper">
            <Panel id="strategy" title="Withdrawal strategy" open={!!open.strategy} onToggle={() => tog("strategy")}
              summary={ORDERS.find((o) => o.id === eff.order)?.name}><StrategyPanelBody dfl={dfl} eff={eff} lifeTax={lifeTax} orders={orders} real={real} res={res} rmdAge={rmdAge} setPl={setPl} /></Panel>

            <Panel id="sstiming" title="Social Security timing" open={!!ssOpen.on} onToggle={() => setSsOpen((o) => ({ ...o, on: !o.on }))}
              summary={`start at ${people.map((p, i) => `${res.ssStart[i]}`).join(" & ")}`}><SsTimingPanelBody dfl={dfl} eff={eff} lensSpend={lensSpend} n={n} nm={nm} res={res} setPlan={setPlan} ssCompare={ssCompare} youI={youI} /></Panel>

            <Panel id="taxes" title="Taxes in retirement" open={!!open.taxes} onToggle={() => tog("taxes")}
              summary={retired && fyRow ? `up to ${topBracket}% bracket` : undefined}><TaxesPanelBody topBracket={topBracket} dfl={dfl} eff={eff} effStateInfo={effStateInfo} ft={ft} fyRow={fyRow} lifeTax={lifeTax} n={n} people={people} rawFt={rawFt} res={res} retired={retired} rmdAge={rmdAge} setOpen={setOpen} /></Panel>

            <Panel id="health" title="Healthcare costs" open={!!open.health} onToggle={() => tog("health")}
              summary={plan.people.slice(0, plan.hh).every((p) => Math.max(p.age, p.retAge) >= 65) ? `${fmt(plan.healthMed)}/yr at 65+` : `${fmt(plan.healthPre)}/yr before 65`}><HealthPanelBody dfl={dfl} plan={plan} real={real} rows={rows} setPl={setPl} /></Panel>

            {plan.hh === 2 && (
              <Panel id="survivor" title="If one partner dies early" open={!!open.survivor} onToggle={() => tog("survivor")}
                summary={plan.stress ? `${pdies(plan.stress.who)} at ${plan.stress.age}` : "surviving-spouse test · off"}
                summaryColor={plan.stress ? C.goldInk : undefined}><SurvivorPanelBody plan={plan} pn={pn} setPl={setPl} /></Panel>
            )}
            </PanelGroup>

            <PanelGroup label="Inputs and data">
            <Panel id="assumptions" title="Assumptions" open={!!open.assume} onToggle={() => tog("assume")}
              summary={`${eff.rAcc}% / ${eff.rRet}% return${eff.fee > 0 ? ` · ${eff.fee}% fees` : ""}${eff.drift !== 0 ? ` · spending ${eff.drift > 0 ? "+" : ""}${eff.drift}%/yr` : ""}`} summaryColor={eff.drift !== 0 ? C.goldInk : undefined}><AssumptionsPanelBody applyRetState={applyRetState} feeDrag={feeDrag} plan={plan} retStateInfo={retStateInfo} setPl={setPl} /></Panel>

            <Panel id="table" title="Year by year" open={!!open.table} onToggle={() => tog("table")} summary={`${rows.length - 1} years`}><YearTablePanelBody dfl={dfl} fr={fr} n={n} real={real} retired={retired} rows={rows} setTableEnd={setTableEnd} setTableYears={setTableYears} tableEnd={tableEnd} tableYears={tableYears} /></Panel>
            </PanelGroup>
          </main>
        </div>

        <HowItWorks />

        <AboutSection />
      </div>

      <RetirementPrint rep={rep} />
      <UndoToast message={undoSnap ? undoSnap.message || "Plan reset to example numbers." : null} onUndo={undoReset} onDismiss={() => { clearTimeout(undoTimer.current); setUndoSnap(null); }} />
    </>
  );
}