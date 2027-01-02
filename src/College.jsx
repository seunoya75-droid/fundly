import React, { useEffect, useMemo, useRef, useState } from "react";
import { BarStat, BasisToggle, C, CurrencyInput, Field, SectionGroup, StaleNote, writeUrl, currentHash, currentUrl, TopNav, UndoToast, fmt, jumpTo, niceTicks, useQr, scrollBehavior } from "./ui.jsx";
import { QuickStart } from "./QuickStart.jsx";
import { useNarrow } from "./useNarrow.js";
import { COLLEGE_DATA_YEAR, collegeStale, stateTaxStale, STATE_TAX_DATA_YEAR } from "./dataFreshness.js";
import { chartPeak, childDefaults, csvCell, csvCommentRow, encodeState, fourYrFuture as fourYr, goalCrossAge, parseHash as parseHashStr, project, realRate, solveMonthly, stateTaxSaving, stripCollegeAnon, stripCollegeTemplate } from "./collegeMath.js";
import { BIG, STATE_TAX } from "./stateTax.js";
import { routePreset } from "./seoRoutes.js";
import { PrintReport } from "./college/PrintReport.jsx";
import { ChildCard } from "./college/ChildCard.jsx";
import { COLLEGE, COLLEGE_INFL } from "./college/data.js";
import { countShort, goalBasis, noGoalText, shortText, wholePct } from "./college/goalText.js";
import { AssumptionsCard } from "./college/sections/AssumptionsCard.jsx";
import { ResultCard } from "./college/sections/ResultCard.jsx";
import { ControlsSidebar } from "./college/sections/ControlsSidebar.jsx";
import { HowItWorks } from "./college/sections/HowItWorks.jsx";
import { AboutSection } from "./college/sections/AboutSection.jsx";
import { PageHeader } from "./college/sections/PageHeader.jsx";
import { Nudge, goToInput, useDismissed } from "./Nudge.jsx";
import { collegeExampleGroups } from "./college/nudgeRules.js";

export { STATE_TAX, BIG };
export { COLLEGE, COLLEGE_INFL } from "./college/data.js";
const isState = (code) => Object.prototype.hasOwnProperty.call(STATE_TAX, code);
const parseHash = () => (typeof location !== "undefined" ? parseHashStr(currentHash(), isState) : null); // a data note as a sentence

// Encoding of the default scenario — when state matches this, keep the URL clean.
const DEFAULT_STATE = { c: [childDefaults(0), childDefaults(1)], s: "In-state public", r: 7, i: 2.5, d: false, a: 0 };
const DEFAULT_ENCODED = encodeState(DEFAULT_STATE);

export default function CollegePlanner({ theme, setTheme, goalPicker, onPlanHash }) {
  const boot = useMemo(parseHash, []);
  const preset = useMemo(() => (boot ? null : routePreset(currentUrl().pathname)), [boot]);
  const narrow = useNarrow();
  const [children, setChildren] = useState(() =>
    boot?.c?.map((c, i) => ({ ...childDefaults(i), ...c })) ?? [childDefaults(0), childDefaults(1)]);
  const [schoolType, setSchoolType] = useState(() => boot?.s && Object.prototype.hasOwnProperty.call(COLLEGE, boot.s) ? boot.s : "In-state public");
  const [rate, setRate] = useState(() => (typeof boot?.r === "number" && isFinite(boot.r) ? Math.min(30, Math.max(-5, boot.r)) : 7));
  const [fee, setFee] = useState(() => (typeof boot?.f === "number" && isFinite(boot.f) ? Math.min(5, Math.max(0, boot.f)) : 0));
  const [inflation, setInflation] = useState(() => (typeof boot?.i === "number" && isFinite(boot.i) ? Math.min(20, Math.max(0, boot.i)) : 2.5));
  const [realDollars, setRealDollars] = useState(() => !!boot?.d);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [aidPct, setAidPct] = useState(() => (typeof boot?.a === "number" ? boot.a : 0)); // expected aid, % of cost
  const [taxOpen, setTaxOpen] = useState(() => !!(boot?.ts || preset?.taxOpen)); // a shared link or state SEO route opens the panel
  const [taxState, setTaxState] = useState(() => boot?.ts || preset?.taxState || "");  // state code, "" = not chosen
  const [taxJoint, setTaxJoint] = useState(() => boot?.tj ?? true); // married filing jointly
  const [taxDraft, setTaxDraft] = useState(null); // what's being typed in the rate box, so it can be cleared and retyped
  const [taxRate, setTaxRate] = useState(() => boot?.tr ?? null);   // user override of marginal rate (%), 0…TAX_RATE_MAX
  const [showBar, setShowBar] = useState(false);
  const [editGoal, setEditGoal] = useState({});
  const [openKids, setOpenKids] = useState({}); // per-child expand override; default collapses extras at 3+
  const [installPrompt, setInstallPrompt] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [qrRequested, setQrRequested] = useState(false);
  const menuBtnRef = useRef(null);
  const [scrub, setScrub] = useState(null); // age the user is scrubbing to, or null (= project to 18)
  const [focus, setFocus] = useState(null); // child index to focus, or null = all/combined
  const [undoSnap, setUndoSnap] = useState(null);
  const undoTimer = useRef(null);
  useEffect(() => () => clearTimeout(undoTimer.current), []);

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
    const curEnc = encodeState({ c: children, s: schoolType, r: rate, f: fee, i: inflation, d: realDollars, a: aidPct, ts: taxState, tj: taxJoint, tr: taxRate });
    // A remembered child is typed work too, even when what is on screen is the untouched example.
    if ((curEnc && curEnc !== DEFAULT_ENCODED) || removedKids.current.length) {
      clearTimeout(undoTimer.current);
      setUndoSnap({ removed: removedKids.current, children, schoolType, rate, fee, inflation, realDollars, aidPct, editGoal, openKids, focus, showAdvanced, taxOpen, taxState, taxJoint, taxRate });
      undoTimer.current = setTimeout(() => setUndoSnap(null), 6000);
    }
    removedKids.current = [];
    setChildren([childDefaults(0), childDefaults(1)]);
    setSchoolType("In-state public");
    setRate(7); setFee(0); setInflation(2.5); setRealDollars(false); setAidPct(0);
    setEditGoal({}); setOpenKids({});
    setFocus(null); setScrub(null); setShowAdvanced(false);
    setTaxOpen(false); setTaxState(""); setTaxJoint(true); setTaxRate(null);
    // URL is cleaned automatically by the sync effect once state matches defaults.
  };
  const undoReset = () => {
    if (!undoSnap) return;
    clearTimeout(undoTimer.current);
    const s = undoSnap;
    removedKids.current = s.removed;
    setChildren(s.children); setSchoolType(s.schoolType); setRate(s.rate); setFee(s.fee || 0); setInflation(s.inflation);
    setRealDollars(s.realDollars); setAidPct(s.aidPct); setEditGoal(s.editGoal); setOpenKids(s.openKids);
    setFocus(s.focus); setShowAdvanced(s.showAdvanced); setTaxOpen(s.taxOpen); setTaxState(s.taxState);
    setTaxJoint(s.taxJoint); setTaxRate(s.taxRate);
    setUndoSnap(null);
  };

  // Keep the URL hash in sync so the current scenario is always shareable.
  useEffect(() => {
    const enc = encodeState({ c: children, s: schoolType, r: rate, f: fee, i: inflation, d: realDollars, a: aidPct, ts: taxState, tj: taxJoint, tr: taxRate });
    // Keep the URL clean for the default scenario; only add a hash once customized.
    // The address is clean only when a reload of it would give this same plan: a guide page loads its own sample.
    const at = currentUrl(), ts = routePreset(at.pathname)?.taxState;
    const sample = ts ? encodeState({ ...DEFAULT_STATE, ts, tj: true, tr: null }) : DEFAULT_ENCODED;
    writeUrl(!enc || enc === sample ? at.pathname + at.search : `#p=${enc}`);
    // For the saved plan: the address form, plus a key without the dollar view (App.jsx says how it is used).
    onPlanHash?.(!enc || enc === DEFAULT_ENCODED ? "" : `#p=${enc}`, { key: encodeState({ c: children, s: schoolType, r: rate, f: fee, i: inflation, d: false, a: aidPct, ts: taxState, tj: taxJoint, tr: taxRate }), sample: isExampleNumbers });
  }, [children, schoolType, rate, fee, inflation, realDollars, aidPct, taxState, taxJoint, taxRate]); // eslint-disable-line react-hooks/exhaustive-deps

  // Name the saved PDF sensibly ("Save as PDF" uses the page title), then restore it.
  useEffect(() => {
    let prev = document.title;
    const before = () => {
      setQrRequested(true);
      prev = document.title;
      const d = new Date();
      document.title = `Fundly College Plan ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const after = () => { document.title = prev; };
    window.addEventListener("beforeprint", before); window.addEventListener("afterprint", after);
    return () => { window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
  }, []);

  // Share links route through /s/plan/, /s/anon/, /s/template/, or /s/qr/ so Cloudflare Web Analytics
  // can count shared-link visits cookielessly without seeing the hash.
  const { planUrl, anonUrl, templateUrl, qrUrl, isExampleNumbers } = useMemo(() => {
    const stateObj = { c: children, s: schoolType, r: rate, f: fee, i: inflation, d: realDollars, a: aidPct, ts: taxState, tj: taxJoint, tr: taxRate };
    const enc = encodeState(stateObj);
    const encNom = encodeState({ ...stateObj, d: false });
    const aEnc = encodeState(stripCollegeAnon(stateObj));
    const tEnc = encodeState(stripCollegeTemplate(stateObj));
    const base = typeof window !== "undefined" ? window.location.origin + "/" : "https://fundlysavings.com/";
    const isDef = !enc || enc === DEFAULT_ENCODED;
    return {
      // Choosing a state (a guide page does) leaves the numbers as sample numbers.
      isExampleNumbers: !encNom || ((!taxState || (taxJoint && taxRate == null)) && encodeState({ ...stateObj, d: false, ts: "" }) === DEFAULT_ENCODED),
      planUrl: isDef ? `${base}s/plan/#college` : `${base}s/plan/#p=${enc}`,
      anonUrl: !aEnc || aEnc === DEFAULT_ENCODED ? `${base}s/anon/#college` : `${base}s/anon/#p=${aEnc}`,
      templateUrl: !tEnc || tEnc === DEFAULT_ENCODED ? `${base}s/template/#college` : `${base}s/template/#p=${tEnc}`,
      qrUrl: isDef ? `${base}s/qr/#college` : `${base}s/qr/#p=${enc}`,
    };
  }, [children, schoolType, rate, fee, inflation, realDollars, aidPct, taxState, taxJoint, taxRate]);
  const qr = useQr(qrUrl, menuOpen || qrRequested);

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
      document.getElementById("assumptions")?.scrollIntoView({ behavior: scrollBehavior(), block: "center" }));
  };

  // Children taken off by the count buttons are remembered (this visit only), so 3 → 2 → 3 keeps what was typed.
  const removedKids = useRef([]);
  const setCount = (n) => {
    if (focus != null && focus >= n) { setFocus(null); setScrub(null); }
    setKids(n);
  };
  const setKids = (n) => setChildren((prev) => {
    if (n === prev.length) return prev;
    if (n < prev.length) {
      prev.forEach((c, i) => { if (i >= n) removedKids.current[i] = c; });
      return prev.slice(0, n);
    }
    const next = [...prev];
    for (let i = prev.length; i < n; i++) next.push(removedKids.current[i] ?? childDefaults(i));
    return next;
  });
  const updateChild = (i, patch) =>
    setChildren((prev) => prev.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  const netRate = rate - fee;
  const rr = realRate(netRate, inflation);
  const infl = inflation / 100;

  // One high-level choice (school tier) drives each child’s own goal.
  const currentYear = new Date().getFullYear();
  const annualToday = COLLEGE[schoolType];

  // One canonical plan, always in nominal (future) dollars: the full inflated 4-year
  // sticker cost, nominal growth, and a flat nominal monthly deposit. "Today's $" is a
  // pure display lens over this plan — it deflates the balances and the goal to present
  // buying power but never changes the plan itself, so the monthly deposit needed and
  // the funding % stay identical across the toggle (only the magnitudes shrink).
  const computed = useMemo(() => children.map((c, i) => {
    const yrs = Math.max(0, 18 - c.age);
    // Nominal sticker 4-year cost, net of expected aid (the auto goal targets net cost).
    const grossGoalNom = Math.round(fourYr(annualToday, yrs, COLLEGE_INFL));
    const autoGoalNom = Math.round(grossGoalNom * (1 - aidPct / 100));
    // A custom goal is stored in nominal (future) dollars; the plan targets it directly.
    const goalNom = c.goalOverride != null ? c.goalOverride : autoGoalNom;
    const need = goalNom > 0 ? solveMonthly(c.age, c.start, netRate, goalNom) : null;
    const effMonthly = c.lock && need != null ? need : c.monthly;
    const series = project(c.age, c.start, effMonthly, netRate, realDollars ? inflation : 0);
    const end = series[series.length - 1] || { balance: 0, principal: 0, interest: 0 };
    const toDisp = (v) => (realDollars ? v / Math.pow(1 + infl, yrs) : v);
    return { ...c, i, color: C.palette[i], textColor: C.palInk[i], yrs, classYear: currentYear + yrs,
      grossGoal: Math.round(toDisp(grossGoalNom)), autoGoal: Math.round(toDisp(autoGoalNom)),
      goal: Math.round(toDisp(goalNom)), goalNom, need, effMonthly, series, end,
      displayName: c.name.trim() || `Child ${i + 1}` };
  }), [children, realDollars, inflation, infl, netRate, annualToday, theme, aidPct, currentYear]); // eslint-disable-line react-hooks/exhaustive-deps -- theme: C is module-level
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
  const feeDrag = useMemo(() => {
    if (!showAdvanced || !(fee > 0)) return 0;
    const noFeeTotal = computed.reduce((s, c) => {
      const ser = project(c.age, c.start, c.effMonthly, rate, realDollars ? inflation : 0);
      return s + (ser[ser.length - 1]?.balance || 0);
    }, 0);
    return Math.max(0, noFeeTotal - totalWealth);
  }, [showAdvanced, fee, computed, rate, realDollars, inflation, totalWealth]);
  const multi = computed.length > 1;
  // Focus: null = all/combined; otherwise a single child's index. (Falls back to all
  // if the focused child was removed.) Drives the hero, the chart, and the y-scale.
  const focusedC = focus != null ? computed.find((c) => c.i === focus) : null;
  const shown = useMemo(() => (focusedC ? [focusedC] : computed), [focusedC, computed]);
  const singleView = shown.length === 1;
  // A negative return can leave the balance under what was put in: no growth band to stack.
  const lossView = singleView && shown[0].series.some((p) => p.interest < -0.5);
  // Y domain top + round scale labels from the largest shown balance, so a focused
  // curve fills the frame and the faint y-scale reads in round numbers.
  const yTickVals = niceTicks(chartPeak(shown.map((c) => c.series), shown.length === 1));
  const yTop = yTickVals.slice(-1)[0];
  // Keep the chart end-of-line child labels from colliding when 2–4 children finish near the same balance.
  const endLabelDy = useMemo(() => {
    if (shown.length <= 1) return {};
    const sorted = [...shown].sort((a, b) => b.end.balance - a.end.balance);
    const out = {};
    let prevY = -Infinity;
    sorted.forEach((c) => {
      const yFrac = 1 - Math.min(1, Math.max(0, c.end.balance / (yTop || 1)));
      const desired = Math.max(yFrac, prevY + 0.065);
      const extraPx = Math.round((desired - yFrac) * 360);
      out[c.i] = 4 + Math.min(36, extraPx);
      prevY = desired;
    });
    return out;
  }, [shown, yTop]);
  const switchFocus = (next) => { setFocus(next); setScrub(null); };
  // Where each shown child's curve crosses its own goal line — the "you hit it here" moment.
  const goalCrossings = shown.map((c) => {
    const age = goalCrossAge(c.series, c.goal);
    return age == null ? null : { i: c.i, color: c.color, textColor: c.textColor, age, goal: c.goal };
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
  // A child with no goal (cleared to $0) is left out of both sides, so their savings can't inflate the percentage.
  const heroNomBal = heroRows.reduce((s, r) => s + (r.c.goalNom > 0 ? r.balance * toNom(r.c) : 0), 0);
  const heroGoalNom = heroRows.reduce((s, r) => s + (r.c.goalNom || 0), 0);
  const heroGoalPct = heroGoalNom > 0 ? (heroNomBal / heroGoalNom) * 100 : null;
  // A total that covers the goals can still leave one child behind, so "met" needs every child to reach their own.
  const heroShort = countShort(heroRows.map((r) => ({ balance: r.balance * toNom(r.c), goal: r.c.goalNom })));
  const heroCovered = heroGoalNom > 0 && heroNomBal >= heroGoalNom - Math.max(1, heroGoalNom * 0.001);
  const heroGoalMet = heroCovered && heroShort === 0;
  const heroBasis = goalBasis(heroRows.map((r) => r.c), aidPct);
  // While scrubbing, a child who has no point at that age can't be counted, so "all" would be a false claim.
  const goalCount = shown.filter((c) => c.goalNom > 0).length;
  const heroMissing = goalCount - heroRows.filter((r) => r.c.goalNom > 0).length;
  const heroNoGoal = heroRows.filter((r) => !(r.c.goalNom > 0)).length;
  const heroContext = singleView
    ? `College savings · ${scrub == null ? `when ${shown[0]?.displayName || "your child"} turns 18` : `at age ${Math.round(scrub)}`}`
    : scrub == null ? "Combined college savings · when each child turns 18" : `Combined college savings · at age ${Math.round(scrub)}`;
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
  // Summed over every shown child, not the scrubbed rows: this announces the age-18 plan.
  const endGoalNom = shown.reduce((s, c) => s + (c.goalNom || 0), 0);
  const endPct = endGoalNom > 0 ? shown.reduce((s, c) => s + (c.goalNom > 0 ? c.end.balance * (realDollars ? Math.pow(1 + infl, c.yrs) : 1) : 0), 0) / endGoalNom * 100 : null;
  const endShort = countShort(shown.map((c) => ({ balance: c.end.balance * (realDollars ? Math.pow(1 + infl, c.yrs) : 1), goal: c.goalNom })));
  const liveSummary = `${singleView ? "Projected" : "Combined projected"} at 18: ${fmt(endTotal)}${endPct != null ? `, ${wholePct(endPct)}% of ${singleView ? "the" : "the combined"} goal` : ""}${!singleView && endPct != null && endShort ? `, ${shortText(endShort)}` : ""}.`;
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
    ? (computed.reduce((a, c) => a + (c.goalNom > 0 ? c.end.balance * (realDollars ? Math.pow(1 + infl, c.yrs) : 1) : 0), 0) / printGoalNom) * 100 : null;
  const printShort = countShort(computed.map((c) => ({ balance: c.end.balance * (realDollars ? Math.pow(1 + infl, c.yrs) : 1), goal: c.goalNom })));
  const basisWord = realDollars ? "today’s" : "future";

  // "Aha" insight — the time-beats-amount lesson, drawn from the live numbers.
  const insight = useMemo(() => {
    const funded = computed.filter((c) => c.end.principal > 0 && c.yrs > 0);
    if (funded.length === 0) return null;
    const byYears = [...funded].sort((a, b) => b.yrs - a.yrs);
    const young = byYears[0], old = byYears[byYears.length - 1];
    if (netRate <= 0 || (realDollars && realRate(netRate, inflation) <= 0)) return null; // "the earlier you start, the more each dollar compounds" only holds when return beats inflation in the shown basis
    const ratio = (c) => c.end.balance / c.end.principal;
    // Compare only when the lesson holds in these numbers (a lump sum in the shorter plan can beat monthly deposits in the longer one).
    if (funded.length >= 2 && young.yrs !== old.yrs && ratio(young) > 1 && ratio(young) > ratio(old)) {
      return { type: "compare", young, old,
        ym: young.end.balance / young.end.principal,
        om: old.end.balance / old.end.principal };
    }
    const c = byYears[0];
    if (c.end.interest <= 0) return null;
    const share = c.end.balance ? (c.end.interest / c.end.balance) * 100 : 0;
    return { type: "single", c, mult: c.end.balance / c.end.principal, share };
  }, [computed, netRate, realDollars, inflation]);

  function exportCSV() {
    // Excel/Sheets run text starting with = + - @ as a formula; neutralize user-typed names.
    const cell = csvCell;
    const money = (n) => Math.round(n);
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`; // local date
    const meta = [
      ["Fundly college fund projection"],
      ["Generated", today],
      ["Dollar basis", realDollars ? "Today's dollars (inflation removed)" : "Future dollars (nominal, at the time)"],
      ["Expected annual return %", rate],
      ...(fee > 0 ? [["Investment fees %", fee]] : []),
      ["Inflation %", inflation],
      ["College plan", schoolType],
      ["Expected financial aid %", aidPct],
      ...(taxInfo ? [["State tax benefit", `${taxInfo.name} (${taxJoint ? "joint" : "single"}): about $${Math.round(taxSavingYr)}/yr${taxSavingLife > taxSavingYr ? ` (~$${Math.round(taxSavingLife)} over contribution years)` : ""}`]] : []),
      ["Note", fee > 0 ? "Long-run estimate assuming a steady return (net of the investment fee entered) with no market ups and downs. Educational use only, not financial, investment, tax, or legal advice." : "Long-run estimate assuming a steady return with no investment fees (unless set in Assumptions) or market ups and downs. Educational use only, not financial, investment, tax, or legal advice."],
    ].map(csvCommentRow);
    const perChild = computed.map((c) =>
      csvCommentRow([c.displayName, `age ${c.age}`, `start ${money(c.start)}`, `monthly ${money(c.effMonthly)}`,
        `college starts ${c.classYear}`, `4-yr goal ${money(c.goal)}`,
        ...(c.goal > 0 ? [`funded ${wholePct((c.end.balance / c.goal) * 100)}%`] : []), ...(c.need != null ? [`needs ${money(c.need)}/mo to hit goal`] : [])]));
    const tGoal = computed.reduce((a, c) => a + (c.goal || 0), 0), tBal = computed.reduce((a, c) => a + c.end.balance, 0);
    const combined = computed.length > 1 && tGoal > 0 && printGoalPct != null ? [csvCommentRow(["Combined", `balance at 18 ${money(tBal)}`, `goal ${money(tGoal)}`, `funded ${wholePct(printGoalPct)}%`, "each child at their own age 18", ...(printShort ? [shortText(printShort)] : []), ...(computed.some((c) => !(c.goal > 0)) ? [noGoalText(computed.filter((c) => !(c.goal > 0)).length)] : [])])] : [];
    const year0 = new Date().getFullYear();
    const header = ["child", "age", "calendar_year", "balance", "total_contributed", "compound_growth", "monthly_contribution", "college_goal"];
    const rows = [header];
    computed.forEach((c) => c.series.forEach((p) =>
      rows.push([c.displayName, p.age, year0 + (p.age - c.age), money(p.balance), money(p.principal), money(p.interest), money(c.effMonthly), money(c.goal)])));
    const csv = "\uFEFF" + [...meta, ...perChild, ...combined, "", ...rows.map((r) => r.map(cell).join(","))].join("\r\n") + "\r\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `fundly-college-${realDollars ? "todays-dollars" : "future-dollars"}-${today}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL?.(url), 1000);
  }

  // Phones only: Setup sits below the result there, so name what is still an example. College type and aid are real
  // choices at their defaults, so they are listed only while a child is still untouched.
  const [dismissed, dismiss] = useDismissed();
  const nudge = (() => {
    if (isExampleNumbers || dismissed.college) return null;
    const groups = collegeExampleGroups({ children, schoolType, aidPct });
    if (!groups.some((g) => g.child != null)) return null;
    return { kind: "examples", dismissAs: "college", groups: groups.map((g) => ({ ...g, go: () => {
      if (g.child != null && !kidOpen(g.child)) toggleKid(g.child);
      goToInput(g.target);
    } })) };
  })();
  const quickStart = (
    <QuickStart isExample={isExampleNumbers} moreLabel="Add children, college type &amp; aid">
              <Field who="Quick start" label="Child 1’s age" value={children[0].age} onChange={(v) => updateChild(0, { age: v })} min={0} max={17} step={1} suffix="yrs" limits={[0, 17]} />
              <CurrencyInput who="Quick start" label="Saved so far" value={children[0].start} onChange={(v) => updateChild(0, { start: v })} base={25000} step={500} noSlider />
              <CurrencyInput who="Quick start" label="Monthly contribution" hint={children[0].lock && computed[0].need != null ? "locked to your goal" : undefined} value={children[0].lock && computed[0].need != null ? Math.round(computed[0].effMonthly) : children[0].monthly} onChange={(v) => updateChild(0, { monthly: v, lock: false })} base={2000} step={25} noSlider disabled={children[0].lock && computed[0].need != null} />
            </QuickStart>
  );
  return (
    <>
      <div role="region" aria-label="Plan summary" className="no-print u-College-1" style={{ transform: showBar ? "translateY(0)" : "translateY(-100%)" }}>
        <div className="u-College-2">
          <span className="u-College-3">◆</span>
          {computed.map((c) => (
            <BarStat key={c.i} color={c.color} ink={c.textColor} label={c.displayName} value={`${fmt(c.effMonthly)}/mo`} />
          ))}
          <span className="u-College-4" />
          <BarStat color={C.ink} label="Combined at 18" value={fmt(totalWealth)} strong />
          <a className="tap u-College-5" href="#controls" onClick={jumpTo}>Adjust</a>
        </div>
      </div>

      <div className="screen-view u-College-6" >

        <TopNav theme={theme} setTheme={setTheme} goalPicker={goalPicker} aboutHref="/about/#college" />

        <PageHeader beforeActions={narrow ? quickStart : null} anonUrl={anonUrl} exportCSV={exportCSV} handleInstall={handleInstall} installPrompt={installPrompt} isExampleNumbers={isExampleNumbers} menuBtnRef={menuBtnRef} menuOpen={menuOpen} planUrl={planUrl} setMenuOpen={setMenuOpen} setQrRequested={setQrRequested} templateUrl={templateUrl} />

        <div  className="grid u-College-7">
          <ControlsSidebar aidPct={aidPct} annualToday={annualToday} basisWord={basisWord} kids={children} computed={computed} editGoal={editGoal} infl={infl} kidOpen={kidOpen} realDollars={realDollars} resetAll={resetAll} schoolType={schoolType} setAidPct={setAidPct} setCount={setCount} setEditGoal={setEditGoal} setSchoolType={setSchoolType} showBar={showBar} toggleKid={toggleKid} updateChild={updateChild} />

          <main className="u-College-8">
            <StaleNote stale={collegeStale()} what="college costs" year={`${COLLEGE_DATA_YEAR}–${String(COLLEGE_DATA_YEAR + 1).slice(2)}`} />
            <StaleNote stale={!!taxState && stateTaxStale()} what="state 529 rules" year={STATE_TAX_DATA_YEAR} />
            {!narrow && quickStart}
            <div className="basis-assume">
              <div className="m-basis u-College-12" >
                <span className="basis-lead u-College-13" >Show amounts in</span>
                <BasisToggle real={realDollars} onChange={setRealDollars} />
              </div>
              <div className="u-College-14">
                <span>Assuming</span>
                <strong className="u-College-15">{rate}% return{fee > 0 ? ` (−${fee}% fees)` : ""}</strong>
                <button onClick={openAssumptions} className="no-print tap-inline u-College-16" >Edit</button>
                <span>·</span><strong className="u-College-15">{schoolType} plan</strong>
              </div>
            </div>

            <ResultCard sumAge={scrubAge} sumYears={multi && focus == null ? [...new Set(computed.filter((c) => c.age <= scrubAge).map((c) => c.classYear - (18 - scrubAge)))].sort((a, b) => a - b) : []} nudge={<Nudge nudge={nudge} onDismiss={dismiss} className="mobile-only" />} heroBasis={heroBasis} heroShort={heroCovered ? heroShort : 0} heroMissing={heroMissing} goalCount={goalCount} heroNoGoal={heroNoGoal} onStateTax={() => { setTaxOpen(true); requestAnimationFrame(() => document.getElementById("tax")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" })); }} aidPct={aidPct} chartKeys={chartKeys} chartSummary={chartSummary} computed={computed} endLabelDy={endLabelDy} fee={fee} focus={focus} goalCrossings={goalCrossings} heroContext={heroContext} heroGoal={heroGoal} heroGoalMet={heroGoalMet} heroGoalPct={heroGoalPct} heroInterest={heroInterest} heroShare={heroShare} heroTotal={heroTotal} insight={insight} isExampleNumbers={isExampleNumbers} liveText={liveText} lossView={lossView} merged={merged} minShownAge={minShownAge} multi={multi} rate={netRate} realDollars={realDollars} scrub={scrub} setFocus={switchFocus} setScrub={setScrub} shown={shown} singleView={singleView} yTickVals={yTickVals} yTop={yTop} />
            <div className="u-College-21">
              {computed.map((c) => (
                <ChildCard key={c.i} name={c.displayName} color={c.color} textColor={c.textColor} age={c.age} end={c.end} goal={c.goal} monthly={c.effMonthly} need={c.need} lossLabel={netRate < 0 ? "Market loss" : "Loss after inflation"} />
              ))}
            </div>

            <div className="no-print tap-tail chart-meta">
              <span className="chart-meta-note">Educational estimate, not financial or tax advice. <a href="/about/#college" target="_blank" rel="noopener noreferrer" className="tap-inline chart-meta-link">About &amp; FAQ →</a></span>
            </div>

            <SectionGroup label="Inputs and data">
            <AssumptionsCard fee={fee} feeDrag={feeDrag} inflation={inflation} rate={rate} rr={rr} setFee={setFee} setInflation={setInflation} setRate={setRate} setShowAdvanced={setShowAdvanced} setTaxDraft={setTaxDraft} setTaxJoint={setTaxJoint} setTaxOpen={setTaxOpen} setTaxRate={setTaxRate} setTaxState={setTaxState} showAdvanced={showAdvanced} taxContribTotal={taxContribTotal} taxDraft={taxDraft} taxInfo={taxInfo} taxJoint={taxJoint} taxOpen={taxOpen} taxRate={taxRate} taxSavingLife={taxSavingLife} taxSavingYr={taxSavingYr} taxState={taxState} />
            </SectionGroup>
          </main>
        </div>

        <HowItWorks />

        <AboutSection />
      </div>

      <PrintReport
        goalPct={printGoalPct} computed={computed} merged={merged} qr={qr} planUrl={planUrl}
        totalWealth={totalWealth} totalPrincipal={totalPrincipal} totalInterest={totalInterest}
        rate={rate} fee={fee} inflation={inflation} rr={rr} realDollars={realDollars} schoolType={schoolType} aidPct={aidPct}
        taxInfo={taxInfo} taxState={taxState} taxJoint={taxJoint} taxSavingYr={taxSavingYr} taxSavingLife={taxSavingLife}
      />
      <UndoToast message={undoSnap ? "Plan reset to example numbers." : null} onUndo={undoReset} onDismiss={() => { clearTimeout(undoTimer.current); setUndoSnap(null); }} />
    </>
  );
}