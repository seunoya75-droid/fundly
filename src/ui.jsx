import React, { useState, useEffect, useRef } from "react";
import { sharedCss } from "./styles/shared.css.js";
import { collegeCss } from "./styles/college.css.js";
import { retirementCss } from "./styles/retirement.css.js";

// Shared design system for every Fundly planner: themes, type, money formatting and UI atoms.
// Two themes. Series palettes are each validated colorblind-safe for their surface
// (dark on #161B22, light on #FFFFFF): normal-vision ΔE≥16, CVD ΔE≥8, contrast ≥3:1.
export const DARK = {
  bg: "#0E1116", panel: "#161B22", panelEdge: "#222A35", controlEdge: "#5E6B7E",
  ink: "#F4F1EA", sub: "#9AA3B3",
  gold: "#E5B567", jade: "#4FC2A3", steel: "#7C8698", rose: "#D98C96", warn: "#F09B42",
  goldInk: "#E5B567", jadeInk: "#4FC2A3", steelInk: "#7C8698", roseInk: "#D98C96", warnInk: "#F09B42",
  goldTint: "#2B2418", jadeTint: "#142923", roseTint: "#2D1D20", neutralTint: "rgba(120,130,150,.12)",
  goalTrack: "#0B0E14", goalThumb: "#232B3A",
  tipBg: "#0B0E12", barBg: "rgba(14,17,22,.82)",
  cardShadow: "0 1px 3px rgba(0,0,0,.22)", menuShadow: "0 12px 30px rgba(0,0,0,.45)", tipShadow: "0 8px 24px rgba(0,0,0,.38)",
  palette: ["#E5B567", "#3FB596", "#D05B46", "#6468DC"],
  palInk: ["#E5B567", "#3FB596", "#E0735F", "#8A8EEC"],
  glow: "radial-gradient(1200px 500px at 80% -10%, rgba(229,181,103,.08), transparent 60%), radial-gradient(900px 400px at -10% 110%, rgba(95,180,156,.07), transparent 60%)",
};
export const LIGHT = {
  bg: "#F6F4EF", panel: "#FFFFFF", panelEdge: "#E7E2D7", controlEdge: "#85827A",
  ink: "#1C1E24", sub: "#5F6672",
  gold: "#B5801A", jade: "#17876B", steel: "#6B7483", rose: "#C65F6E", warn: "#C45A0A",
  // Text-safe (WCAG AA, >=4.5:1 on bg, panel, and tints) twins of the accents; fills/lines keep the brighter tokens.
  goldInk: "#895F12", jadeInk: "#127159", steelInk: "#666F7D", roseInk: "#B53F51", warnInk: "#A84900",
  goldTint: "#FCF6ED", jadeTint: "#EBF6F2", roseTint: "#FAF0F1", neutralTint: "rgba(120,130,150,.12)",
  goalTrack: "rgba(23,22,20,.055)", goalThumb: "#FFFFFF",
  tipBg: "#FFFFFF", barBg: "rgba(246,244,239,.85)",
  cardShadow: "0 1px 2px rgba(28,30,36,.04)", menuShadow: "0 10px 28px rgba(28,30,36,.14)", tipShadow: "0 6px 20px rgba(28,30,36,.12)",
  // Series colours step down in lightness (L .66 / .58 / .50 / .44 light) so they stay apart without hue.
  palette: ["#C0871E", "#1A8F72", "#B03020", "#4535B8"],
  palInk: ["#906617", "#197C63", "#C3412E", "#6A5AE0"],
  glow: "radial-gradient(1200px 500px at 80% -10%, rgba(197,139,46,.07), transparent 60%), radial-gradient(900px 400px at -10% 110%, rgba(31,156,125,.06), transparent 60%)",
};
// Reassigned at the top of <App> render from theme state; module-level so the
// shared leaf components below read the active theme without prop/context plumbing.
export let C = DARK;
// Self-hosted via Fontsource (imported in main.jsx) — no third-party font request.
export const F = {
  serif: "'Fraunces Variable', 'Fraunces', serif",
  sans: "'Geist Variable', system-ui, sans-serif",
  mono: "'IBM Plex Mono', monospace",
};
export function setActiveTheme(name) { C = name === "light" ? LIGHT : DARK; }

export const fmt = (n) => { const r = Math.round(n); return (r < 0 ? "−$" : "$") + Math.abs(r).toLocaleString("en-US"); };
// Axis/compact money: millions get an M with one decimal only when needed ($2.2M, $1M),
// thousands get a k, below that the bare dollars — so axes never read "$2200k".
export const fmtK = (n) => {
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
export function niceTicks(max, count = 4) {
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

export const numIn = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

// Print/PDF reports use fixed, theme-independent colors.
export const P_INK = "#14110d", P_SUB = "#5d584f", P_RULE = "#d9d3c7", P_GOLD = "#a8741a", P_TINT = "#f6f2ea", P_TRACK = "#e6e0d3", P_PAPER = "#ffffff";
export const P_COLORS = LIGHT.palette;
export const P_DASH = [undefined, "7 3", "2 3", "11 3 2 3"];

// ── UI atoms ────────────────────────────────────────────
// ── UI atoms ────────────────────────────────────────────
export function Field({ who, label, hint, suffix, value, onChange, min, max, step, accent = C.gold, disabled, limits, warn, decimal = false }) {
  // With `limits`, the value is directly editable and may go beyond the slider's range
  // (the thumb simply pins at its end); the typed number is the source of truth.
  const [draft, setDraft] = useState(null);
  const [clampMsg, setClampMsg] = useState(null);
  const clampTimer = useRef(null);
  const justFocused = useRef(false);
  const cancelling = useRef(false);
  const original = useRef(value); // value when the current edit began, restored by Escape
  useEffect(() => () => clearTimeout(clampTimer.current), []);
  const allowDec = decimal || (typeof step === "number" && !Number.isInteger(step));
  const allowNeg = !!limits && limits[0] < 0;
  const pattern = allowNeg
    ? (allowDec ? /^-?\d{0,3}(\.\d{0,2})?$/ : /^-?\d{0,3}$/)
    : (allowDec ? /^\d{0,3}(\.\d{0,2})?$/ : /^\d{0,3}$/);
  const showClamp = (msg) => {
    clearTimeout(clampTimer.current);
    setClampMsg(msg);
    clampTimer.current = setTimeout(() => setClampMsg(null), 3500);
  };
  const commit = (raw, clamp) => {
    const n = parseFloat(raw);
    if (!Number.isFinite(n)) return;
    const r = allowDec ? Math.round(n * 100) / 100 : Math.round(n);
    // Never clamp partial input mid-typing (e.g. typing "4" on the way to "45" for an age field);
    // wait until blur/Enter to clamp out-of-range entries.
    if (!clamp && (r < limits[0] || r > limits[1])) return;
    const c = Math.min(limits[1], Math.max(limits[0], r));
    if (clamp && c !== r) {
      const unit = suffix === "$" ? "" : (suffix || "");
      showClamp(`Adjusted to ${suffix === "$" ? "$" + c.toLocaleString() : c + unit} (${r > limits[1] ? "max" : "min"}).`);
    } else if (clampMsg) {
      setClampMsg(null);
    }
    onChange(c);
  };
  const pct = max > min ? `${Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))}%` : "0%";
  const note = (warn ? warn(value) : null) || clampMsg;
  return (
    <div className="u-ui-1" style={{ opacity: disabled ? 0.55 : 1 }}>
      <div className="u-ui-2">
        <span className="u-ui-3">{label}</span>
        {hint && <span className="u-ui-4">{hint}</span>}
        {limits ? (
          <span className="u-ui-5">
            <input className="num-edit" type="text" inputMode={allowDec ? "decimal" : "numeric"} disabled={disabled}
              aria-label={`${who ? who + " — " : ""}${label} (type a value)`}
              value={draft ?? String(value)}
              onFocus={(e) => { cancelling.current = false; justFocused.current = true; e.target.select(); }}
              onMouseUp={(e) => { if (justFocused.current) { e.preventDefault(); justFocused.current = false; } }}
              onChange={(e) => {
                cancelling.current = false;
                if (draft === null) original.current = value; // an edit starts here; Escape returns to this
                const v = e.target.value;
                if (pattern.test(v)) {
                  setDraft(v);
                  if (v !== "" && v !== "-" && !v.endsWith(".")) commit(v, false);
                }
              }}
              onBlur={() => {
                justFocused.current = false;
                if (cancelling.current) { cancelling.current = false; setDraft(null); return; }
                if (draft !== null) commit(draft, true);
                setDraft(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.currentTarget.blur(); }
                else if (e.key === "Escape") {
                  setDraft(null); justFocused.current = false;
                  if (draft !== null && value !== original.current) onChange(original.current);
                  if (document.activeElement === e.currentTarget) { cancelling.current = true; e.currentTarget.blur(); }
                }
              }}
              style={{ width: `${Math.max(2.6, (draft ?? String(value)).length + 0.8)}ch` }} />{suffix}
          </span>
        ) : (
          <span className="u-ui-6">
            {suffix === "$" ? "$" + value.toLocaleString() : value + (suffix || "")}
          </span>
        )}
      </div>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled}
        aria-label={who ? `${who} — ${label}` : label}
        onChange={(e) => { setDraft(null); setClampMsg(null); onChange(Number(e.target.value)); }}
        className="u-ui-7" style={{ accentColor: accent, cursor: disabled ? "not-allowed" : "pointer", "--thumb": accent, "--pct": pct }} />
      {note && <div role="status" className="u-ui-8">{note}</div>}
    </div>
  );
}

export function CurrencyInput({ who, label, hint, value, onChange, accent = C.gold, base, step, disabled, noSlider }) {
  // The slider's range grows in steps of `base` to fit the value; while the slider is in use the range is
  // frozen, so dragging down past a step doesn't shrink it and jump the thumb under the finger.
  const [frozenMax, setFrozenMax] = useState(null);
  const sliderMax = frozenMax ?? Math.max(base, Math.ceil((value || 1) / base) * base);
  const ref = useRef(null);
  const [draft, setDraft] = useState(null); // what the user is typing (keeps a trailing "." and cents)
  // Accepts "1,200", "$99.50", "  12 " — whole dollars only count, cents are rounded; commas are
  // re-inserted live, and the caret is preserved across the reformat (fixes the mobile cursor jump).
  const applyRaw = (rawText, caretInRaw) => {
    const raw = rawText.replace(/[^0-9.]/g, "");
    const dot = raw.indexOf(".");
    const intDigits = (dot === -1 ? raw : raw.slice(0, dot)).replace(/^0+(?=\d)/, "");
    if (intDigits.length > 10) return; // cap at $9,999,999,999
    const dec = dot === -1 ? "" : raw.slice(dot + 1).replace(/\./g, "").slice(0, 2);
    const shown = (intDigits ? Number(intDigits).toLocaleString("en-US") : "") + (dot === -1 ? "" : "." + dec);
    setDraft(shown);
    setFrozenMax(null); // typing a value re-fits the slider's range
    onChange(Math.round(parseFloat((intDigits || "0") + (dec ? "." + dec : "")) || 0));
    requestAnimationFrame(() => {
      const node = ref.current;
      if (!node) return;
      // Place caret after the same count of non-comma characters as before reformatting.
      let seen = 0, pos = 0;
      for (; pos < node.value.length && seen < caretInRaw; pos++) {
        if (node.value[pos] !== ",") seen++;
      }
      try { node.setSelectionRange(pos, pos); } catch {}
    });
  };
  const handleType = (e) => {
    const el = e.target;
    const prevCaret = el.selectionStart ?? el.value.length;
    const nonCommaBeforeCaret = el.value.slice(0, prevCaret).replace(/[^0-9.]/g, "").length;
    applyRaw(el.value, nonCommaBeforeCaret);
  };
  const handleKeyDown = (e) => {
    if (e.key === "Escape") { setDraft(null); e.currentTarget.blur(); return; }
    const el = e.currentTarget;
    const start = el.selectionStart, end = el.selectionEnd;
    if (start == null || start !== end) return;
    const v = el.value;
    // Prevent Backspace/Delete from getting trapped on auto-inserted thousands commas.
    if (e.key === "Backspace" && start > 1 && v[start - 1] === ",") {
      e.preventDefault();
      const next = v.slice(0, start - 2) + v.slice(start);
      const nonCommaBefore = next.slice(0, start - 2).replace(/[^0-9.]/g, "").length;
      applyRaw(next, nonCommaBefore);
    } else if (e.key === "Delete" && start < v.length - 1 && v[start] === ",") {
      e.preventDefault();
      const next = v.slice(0, start) + v.slice(start + 2);
      const nonCommaBefore = next.slice(0, start).replace(/[^0-9.]/g, "").length;
      applyRaw(next, nonCommaBefore);
    }
  };
  return (
    <div className="u-ui-1" style={{ opacity: disabled ? 0.55 : 1 }}>
      <div className="u-ui-9">
        <span className="u-ui-3">{label}</span>
        {hint && <span className="u-ui-10">{hint}</span>}
      </div>
      <div className="u-ui-11" onClick={(e) => { const i = e.currentTarget.querySelector("input"); if (e.target !== i) i?.focus(); }}>
        <span className="u-ui-12">$</span>
        <input
          ref={ref} type="text" inputMode="decimal" disabled={disabled}
          aria-label={who ? `${who} — ${label}` : label}
          value={draft ?? (value ? value.toLocaleString("en-US") : "")} placeholder="0"
          onChange={handleType} onKeyDown={handleKeyDown} onBlur={() => setDraft(null)}
          className="u-ui-13"
        />
      </div>
      {!noSlider && <input type="range" min={0} max={sliderMax} step={step} value={Math.min(value, sliderMax)} disabled={disabled}
        aria-label={`${who ? who + " — " : ""}${label} (slider)`}
        onChange={(e) => { setDraft(null); onChange(Number(e.target.value)); }}
        onPointerDown={() => setFrozenMax(sliderMax)} onPointerUp={() => setFrozenMax(null)} onPointerCancel={() => setFrozenMax(null)}
        onFocus={() => setFrozenMax(sliderMax)} onBlur={() => setFrozenMax(null)}
        className="u-ui-14" style={{ accentColor: accent, cursor: disabled ? "not-allowed" : "pointer", "--thumb": accent, "--pct": `${sliderMax > 0 ? Math.min(100, Math.max(0, (Math.min(value, sliderMax) / sliderMax) * 100)) : 0}%` }} />}
    </div>
  );
}

export function LockRow({ on, color, need, onClick, disabled, text }) {
  const label = text ? text : disabled
    ? "no saving years left"
    : on
      ? `✓ locked (${fmt(need)}/mo hits this goal)`
      : `lock to hit goal · needs ${fmt(need)}/mo`;
  return (
    <button className="tap-ctrl u-ui-15" onClick={onClick} disabled={disabled} role="switch" aria-checked={!!on} style={{ cursor: disabled ? "not-allowed" : "pointer", color: disabled ? C.sub : (on ? color : C.sub), opacity: disabled ? 0.5 : 1 }}>
      <span className="sw-track" style={{ width: 32, height: 18, borderRadius: 999, background: on ? color : C.panelEdge, border: `1px solid ${on ? color : C.controlEdge}`, position: "relative", transition: ".2s", flexShrink: 0, boxSizing: "border-box" }}>
        <span className="sw-knob" style={{ position: "absolute", top: 2, left: on ? 16 : 2, width: 12, height: 12, borderRadius: "50%", background: on ? C.bg : C.ink, border: "1px solid transparent", transition: ".2s", boxSizing: "border-box" }} />
      </span>
      {label}
    </button>
  );
}

export function ShareMenu({ exactUrl, anonUrl, templateUrl, shareTitle = "My Fundly plan", primary = true }) {
  const [open, setOpen] = useState(false);
  const [copiedMode, setCopiedMode] = useState(null); // "exact" | "anon" | "template" | null
  const btnRef = useRef(null);
  const wrapRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") { setOpen(false); btnRef.current?.focus(); } };
    requestAnimationFrame(() => wrapRef.current?.querySelector('[role="menuitem"]')?.focus());
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const copyUrl = async (url, mode) => {
    setOpen(false);
    btnRef.current?.focus();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setCopiedMode(mode);
        setTimeout(() => setCopiedMode((m) => (m === mode ? null : m)), 2200);
        return;
      }
    } catch { /* fall through to Web Share */ }
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, url });
        return;
      }
    } catch { /* cancelled or unavailable */ }
    setCopiedMode("failed");
    setTimeout(() => setCopiedMode((m) => (m === "failed" ? null : m)), 2600);
  };
  const label = copiedMode === "exact" ? "✓ Link copied"
    : copiedMode === "anon" ? "✓ Anon link copied"
    : copiedMode === "template" ? "✓ Template copied"
    : copiedMode === "failed" ? "Copy unavailable"
    : "↗ Share plan ▾";
  const filled = (!!copiedMode && copiedMode !== "failed") || primary;
  const itemStyle = { width: "100%", textAlign: "left", background: "transparent", border: "none", color: C.ink, cursor: "pointer", fontFamily: F.sans, padding: "10px 12px", borderRadius: 8, display: "block" };
  return (
    <div ref={wrapRef} data-share-menu className="u-ui-16">
      <button ref={btnRef} className="tap-ctrl" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu"
        style={{ background: copiedMode && copiedMode !== "failed" ? C.jadeInk : filled ? C.goldTint : "transparent", border: `1px solid ${copiedMode && copiedMode !== "failed" ? C.jadeInk : filled ? C.gold : C.controlEdge}`, color: copiedMode && copiedMode !== "failed" ? C.bg : filled ? C.goldInk : C.ink, borderRadius: 8, padding: "9px 14px", cursor: "pointer", fontWeight: 600, fontFamily: F.sans, fontSize: 13, whiteSpace: "nowrap", transition: ".15s" }}>
        {label}
      </button>
      {open && (
        <div role="menu" aria-label="Share options" className="drop-menu u-ui-17" onKeyDown={(e) => menuKeys(e, () => setOpen(false))}
          >
          <button role="menuitem" tabIndex={-1} onClick={() => copyUrl(exactUrl, "exact")} style={itemStyle} className="menu-item">
            <span className="u-ui-18">Copy full plan link</span>
            <span className="u-ui-19">For a partner or advisor · includes names &amp; numbers</span>
          </button>
          <button role="menuitem" tabIndex={-1} onClick={() => copyUrl(anonUrl, "anon")} style={itemStyle} className="menu-item">
            <span className="u-ui-18">Copy anonymized link</span>
            <span className="u-ui-19">For forums or peers · strips names, keeps numbers</span>
          </button>
          <button role="menuitem" tabIndex={-1} onClick={() => copyUrl(templateUrl, "template")} style={itemStyle} className="menu-item">
            <span className="u-ui-18">Copy blank template</span>
            <span className="u-ui-19">Strips names, balances &amp; income · keeps setup only</span>
          </button>
          <div className="u-ui-20">
            Your plan lives in the link itself, not on our servers. Anyone with the link can see the figures inside it.
          </div>
        </div>
      )}
    </div>
  );
}

export function MenuItem({ children, onClick, accent }) {
  return (
    <button role="menuitem" tabIndex={-1} onClick={onClick} className="menu-item" style={{
      width: "100%", textAlign: "left", background: "transparent", border: "none",
      color: accent || C.ink, cursor: "pointer", fontFamily: F.sans, fontSize: 13.5,
      padding: "10px 12px", borderRadius: 8, whiteSpace: "nowrap",
    }}>{children}</button>
  );
}

export function UndoToast({ message, onUndo, onDismiss }) {
  if (!message) return null;
  return (
    <div role="status" className="no-print undo-toast">
      <span className="undo-toast-msg">{message}</span>
      <button type="button" className="tap-ctrl undo-toast-btn" onClick={onUndo}>Undo</button>
      <button type="button" className="tap-inline undo-toast-close" onClick={onDismiss} aria-label="Dismiss notice">✕</button>
    </div>
  );
}

// Arrow-key movement for radio groups and tab lists (WAI-ARIA pattern): attach to the group's onKeyDown and
// give the selected item tabIndex 0, the rest -1. Moving also selects, as native radios do.
// Export menu keyboard: arrows/Home/End move between items, Tab closes it. (Escape is handled by the planner,
// which also returns focus to the menu button.)
export function menuKeys(e, close) {
  const items = [...e.currentTarget.querySelectorAll('[role="menuitem"]')];
  const i = items.indexOf(document.activeElement);
  if (e.key === "Tab") { close(); return; }
  const j = e.key === "ArrowDown" ? (i + 1) % items.length : e.key === "ArrowUp" ? (i - 1 + items.length) % items.length
    : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
  if (j == null || !items.length) return;
  e.preventDefault(); items[j].focus();
}

export const CONTACT_EMAIL = "fundlysavings@gmail.com";
// Contact link: opens the mail app when one is registered. Many desktop browsers have no mailto handler,
// so a click also shows the address with a Copy button (it never touches the clipboard by itself).
// The screen-reader announcement lives in one always-mounted status region.
export function ContactLink() {
  const [shown, setShown] = useState(false);
  const [state, setState] = useState("idle"); // idle | copied | manual
  const [announce, setAnnounce] = useState("");
  const addrRef = useRef(null);
  const selectAddress = () => {
    const el = addrRef.current, sel = window.getSelection?.();
    if (el && sel) { sel.removeAllRanges(); const r = document.createRange(); r.selectNodeContents(el); sel.addRange(r); }
  };
  const onClick = () => { setShown(true); setState("idle"); setAnnounce(`Email address: ${CONTACT_EMAIL}`); };
  const copy = () => {
    const fail = () => { selectAddress(); setState("manual"); setAnnounce("Could not copy. The address is selected: press Ctrl+C to copy it."); };
    try {
      if (!navigator.clipboard?.writeText) return fail();
      navigator.clipboard.writeText(CONTACT_EMAIL).then(() => { setState("copied"); setAnnounce("Email address copied"); }, fail);
    } catch { fail(); }
  };
  return (
    <>
      <a href={`mailto:${CONTACT_EMAIL}`} onClick={onClick} className="tap-inline site-foot-sub">Contact</a>
      <span role="status" className="sr-only">{announce}</span>
      {shown && (
        <span className="site-foot-note">
          <span ref={addrRef} style={{ userSelect: "all" }}>{CONTACT_EMAIL}</span>
          <button type="button" className="tap-inline scrub-reset" aria-label="Copy email address" onClick={copy}>
            {state === "copied" ? "Copied" : state === "manual" ? "Press Ctrl+C" : "Copy"}
          </button>
        </span>
      )}
    </>
  );
}

// Disclosure chevron for collapsible panels: points down when closed, up when open.
export function Chevron({ open }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      className="u-ui-21" style={{ transform: open ? "rotate(180deg)" : "none" }}><path d="M6 9l6 6 6-6" /></svg>
  );
}

export function arrowNav(e) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step && e.key !== "Home" && e.key !== "End") return;
  const items = [...e.currentTarget.querySelectorAll('[role="radio"],[role="tab"]')].filter((b) => !b.disabled);
  const i = items.indexOf(document.activeElement);
  if (i < 0) return;
  e.preventDefault();
  const j = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (i + step + items.length) % items.length;
  items[j].focus(); items[j].click();
}

export function BasisToggle({ real, onChange, futureSub = "at age 18" }) {
  const opt = (label, sub, active, onClick) => (
    <button className="basis-opt" onClick={onClick} aria-pressed={active} style={{
      padding: "4px 10px", borderRadius: 8, border: `1px solid ${active ? C.gold : "transparent"}`, cursor: "pointer",
      background: active ? C.goldTint : "transparent", color: active ? C.goldInk : C.sub,
      fontFamily: F.sans, transition: ".15s", display: "flex", flexDirection: "column",
      alignItems: "center", gap: 1, lineHeight: 1.15,
    }}>
      <span className="u-ui-22" style={{ fontWeight: active ? 600 : 500 }}>{label}</span>
      <span className="u-ui-23" style={{ opacity: 1 }}>{sub}</span>
    </button>
  );
  return (
    <div className="basis-toggle u-ui-24" >
      {opt("Future $", futureSub, !real, () => onChange(false))}
      {opt("Today’s $", "today’s value", real, () => onChange(true))}
    </div>
  );
}

export function SectionGroup({ label, children, className = "" }) {
  return (
    <section className={`no-print ${className}`.trim()} style={{ marginTop: 26 }}>
      <div className="group-label u-ui-25" >{label}</div>
      {children}
    </section>
  );
}

export function HeroContext({ children }) {
  return <div className="u-ui-26">{children}</div>;
}

export function ChartTabs({ ariaLabel, options, value, onChange, right }) {
  return (
    <div className="u-ui-27">
      {options && options.length > 0 && (
        <div role="tablist" aria-label={ariaLabel} onKeyDown={arrowNav} className="u-ui-29">
          {options.map((option) => {
            const active = value === option.value;
            return (
              <button key={String(option.value)} type="button" role="tab" aria-selected={active} tabIndex={active ? 0 : -1}
                onClick={() => onChange(option.value)} className="seg-btn"
                style={{ display: "inline-flex", alignItems: "center", gap: 7, fontFamily: F.sans, fontSize: 13, fontWeight: active ? 600 : 500,
                  color: active ? C.goldInk : C.sub, background: active ? C.goldTint : "transparent",
                  border: `1px solid ${active ? C.gold : "transparent"}`,
                  borderRadius: 6, padding: "6px 12px", cursor: "pointer", transition: "background .15s, color .15s, border-color .15s" }}>
                {option.color && <span aria-hidden="true" className="u-ui-30" style={{ background: option.color }} />}
                {option.label}
              </button>
            );
          })}
        </div>
      )}
      {right}
    </div>
  );
}

export function BarStat({ color, ink = color, label, value, strong }) {
  return (
    <span className="u-ui-31">
      <span className="u-ui-32" style={{ background: color }} />
      <span className="u-ui-33">{label}</span>
      <span className="u-ui-34" style={{ color: strong ? C.ink : ink, fontWeight: strong ? 600 : 500 }}>{value}</span>
    </span>
  );
}

export function Step({ n, color, title, children }) {
  return (
    <div className="panel-card u-ui-35" >
      <div className="u-ui-36">
        <span style={{ width: 32, height: 32, borderRadius: "50%", border: `1.5px solid ${color}`, color, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.mono, fontSize: 14, fontWeight: 600, flexShrink: 0 }}>{n}</span>
        <span className="u-ui-37">{title}</span>
      </div>
      <p className="u-ui-38">{children}</p>
    </div>
  );
}

export function SectionLabel({ children, color }) {
  return <div className="u-ui-39" style={{ color }}>{children}</div>;
}

export function Legend({ color, label, dashed, soft }) {
  return (
    <span className="u-ui-40">
      <span className="u-ui-41" style={soft
        ? { background: color, opacity: 0.28, height: 8, borderRadius: 2 }
        : { background: dashed ? "transparent" : color, borderTop: dashed ? `2px dashed ${color}` : "none" }} />
      {label}
    </span>
  );
}

export function Row({ label, value, color, bold }) {
  return (
    <div className="u-ui-42">
      <span className="u-ui-43">{label}</span>
      <span className="u-ui-44" style={{ color, fontWeight: bold ? 600 : 400 }}>{value}</span>
    </div>
  );
}

// ── Shell pieces shared by every planner ─────────────────
export function TopNav({ theme, setTheme, goalPicker, aboutHref = "/about/" }) {
  return (
    <header className="no-print topbar u-ui-45" >
      <a className="tap brand-link u-ui-46" href="/" aria-label="Fundly home" >◆ FUNDLY</a>
      {goalPicker && <span className="nav-sep u-ui-47" aria-hidden="true"  />}
      {goalPicker}
      <nav className="tapnav u-ui-48" >
        <a className="tap u-ui-49" href="#how" >How it works</a>
        <a className="tap u-ui-49" href={aboutHref} target="_blank" rel="noopener noreferrer" >About</a>
        <button className="theme-btn u-ui-50" onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
          aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
          title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
          >
          {theme === "light" ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4.2" /><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" /></svg>
          )}
        </button>
      </nav>
    </header>
  );
}

// QR code for the printed report: preloads during browser idle time after mount (so Ctrl/Cmd+P always
// has it ready without blocking FCP/LCP) and loads immediately when the Export menu is hovered/opened.
// Keyed by planUrl so a stale QR from an earlier edit can never print under "Scan to open this exact plan".
let qrModPromise = null;
let qrModLoaded = null;
export function preloadQr() {
  if (!qrModPromise) {
    qrModPromise = import("qrcode-generator")
      .then((m) => { qrModLoaded = m.default || m; return qrModLoaded; })
      .catch(() => { qrModPromise = null; return null; });
  }
  return qrModPromise;
}
function buildQr(gen, planUrl) {
  try {
    const q = gen(0, "L"); q.addData(planUrl); q.make();
    const n = q.getModuleCount(); let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c},${r}h1v1h-1z`;
    return { url: planUrl, d, n };
  } catch {
    return null;
  }
}
export function useQr(planUrl, urgent = false) {
  const [qr, setQr] = useState(null);
  useEffect(() => {
    let dead = false;
    const render = () => {
      if (qrModLoaded) {
        if (!dead) setQr(buildQr(qrModLoaded, planUrl));
        return;
      }
      preloadQr().then((gen) => {
        if (dead || !gen) return;
        setQr(buildQr(gen, planUrl));
      });
    };
    if (urgent) { render(); return () => { dead = true; }; }
    // Once the module is loaded, update quickly (150ms debounce during slider drags) so Ctrl+P stays current;
    // on initial mount before the chunk is fetched, wait for browser idle so FCP/LCP stay unblocked.
    if (qrModLoaded) {
      const t = setTimeout(render, 150);
      return () => { dead = true; clearTimeout(t); };
    }
    if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(render, { timeout: 1500 });
      return () => { dead = true; window.cancelIdleCallback?.(id); };
    }
    const t = setTimeout(render, 1200);
    return () => { dead = true; clearTimeout(t); };
  }, [planUrl, urgent]);
  return qr && qr.url === planUrl ? qr : null;
}

// Share links: plain-ASCII JSON → base64 (compact); anything else is URI-escaped first. The decoder
// accepts both, so older links keep working.
export function encodeB64(s) {
  try {
    const j = JSON.stringify(s);
    if (/^[\x20-\x7e]*$/.test(j) && !j.includes("%")) return btoa(j);
    return btoa(encodeURIComponent(j));
  } catch { return ""; }
}
export function decodeB64(str) {
  try {
    if (typeof str !== "string" || str.length > 8192) return null;
    return JSON.parse(decodeURIComponent(atob(str)));
  } catch { return null; }
}

export function baseCss() {
  return `
        html { scroll-behavior: smooth; overflow-x: clip; }
        body { overflow-x: clip; }
        .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
        .chart-wrap:focus-visible { outline: 2px solid ${C.goldInk}; outline-offset: 4px; border-radius: 8px; }
        nav a { transition: color .15s; }
        nav a:hover { color: ${C.ink} !important; }
        a[href="#controls"]:hover { color: ${C.ink} !important; border-color: ${C.gold} !important; }
        a[href^="mailto"]:hover { text-decoration: underline !important; }
        .app-root { overflow-wrap: anywhere; }
        input[type=range]{ -webkit-appearance:none; height:4px; background:linear-gradient(to right, var(--thumb,${C.gold}) 0 var(--pct,0%), ${C.controlEdge} var(--pct,0%) 100%); border-radius:999px; }
        input[type=range]::-webkit-slider-thumb{ -webkit-appearance:none; width:18px; height:18px; border-radius:50%; background:var(--thumb,${C.gold}); border:3px solid ${C.bg}; box-shadow:0 0 0 1px var(--thumb,${C.gold}); cursor:pointer; }
        .panel-card { box-shadow: ${C.cardShadow}; }
        @media (hover: hover) {
          .theme-btn:hover { background: ${C.bg} !important; border-color: ${C.gold} !important; color: ${C.goldInk} !important; }
          .menu-item:hover { background: ${C.bg} !important; }
          .panel-head:hover { opacity: 0.88; }
        }
        .chart-wrap { height: 468px; }
        @media (max-width: 600px) { nav.tapnav { gap: 12px !important; } }
        @media (pointer: coarse) {
          .tap { display: inline-flex; align-items: center; min-height: 44px; padding-left: 8px; padding-right: 8px; box-sizing: border-box; }
          .tap-ctrl, .theme-btn, .basis-opt, [role="tab"], summary, .panel-head { min-height: 44px !important; box-sizing: border-box; }
          .theme-btn { width: 44px !important; height: 44px !important; }
          /* Typed fields and menus reach 44px too (they measured 39-41px). The currency box is sized by its wrapper. */
          select, input[type="text"]:not(.u-ui-13), input[type="number"], .u-ui-11 { min-height: 44px; box-sizing: border-box; }
          .m-banner { min-height: 44px; box-sizing: border-box; }
          /* Sliders: the touch target is the thumb. Enlarge it to 28px (above WCAG 2.5.8's 24px) in a matching 28px block box with the 4px track as a background strip. The margins put the track where it was (centre 22px below a label row, 14px below a currency box, 21px below the aid slider), so the box never reaches the typed number above it; collapsing with neighbouring margins can shift later content by a few pixels. */
          input[type=range] { display: block; height: 28px; margin: 0 0 -7px; background: linear-gradient(to right, var(--thumb,${C.gold}) 0 var(--pct,0%), ${C.controlEdge} var(--pct,0%) 100%) center / 100% 4px no-repeat; }
          input[type=range].u-ui-7 { margin-top: 8px; }
          .u-ui-14 { margin-top: 0 !important; }
          #expected-aid { margin-top: 7px; }
          input[type=range]::-webkit-slider-thumb { width: 28px; height: 28px; box-sizing: border-box; }
          input[type="number"].u-college-sections-AssumptionsCard-24 { width: 80px; }
          .tap-inline { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; justify-content: center; margin: -10px -8px !important; padding: 10px 8px !important; box-sizing: border-box; vertical-align: baseline; }
          /* Sources and guides: the same run-in list, but each link is a 44px-tall flex item that wraps like text. The loose text between links (the · separators) is hidden because each link is its own padded, underlined box. */
          /* A .tap-inline link at the very end of a block would reach into the control below it; leave room so its 44px box never does. */
          .tap-tail { padding-bottom: 14px !important; }
          .src-list { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; font-size: 0 !important; line-height: 0 !important; }
          .src-list .src-label { font-size: 12px; line-height: 1.4; padding-right: 4px; }
          .src-list a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 6px; font-size: 12px; line-height: 1.4; box-sizing: border-box; }
          nav.tapnav { gap: 0 !important; } nav.tapnav .tap { padding-left: 6px; padding-right: 6px; }
        }
        .num-edit{ font: inherit; color: inherit; background: transparent; border: none; border-bottom: 1px dashed ${C.controlEdge}; padding: 0 1px; margin: 0; text-align: right; outline: none; border-radius: 0; }
        .num-edit:hover:not(:disabled){ border-bottom-color: currentColor; }
        .num-edit:focus{ border-bottom: 1px solid ${C.goldInk}; }
        /* Touch: a real 44x44 box. Negative block margin keeps the row height, and the dashed underline is redrawn as a background so it stays where it was. */
        @media (pointer: coarse){
          .num-edit{ box-sizing: border-box; min-height: 44px; min-width: 44px; margin: -6px 0; border-bottom: none; --ul: ${C.controlEdge}; background: repeating-linear-gradient(90deg, var(--ul) 0 3px, transparent 3px 5px) 0 calc(100% - 6px) / 100% 1px no-repeat; }
          .num-edit:hover:not(:disabled){ --ul: currentColor; }
          .num-edit:focus{ border-bottom: none; background: linear-gradient(${C.goldInk}, ${C.goldInk}) 0 calc(100% - 6px) / 100% 1px no-repeat; }
        }
        @media (hover: hover) and (pointer: fine) {
          .src-list a { display: inline-flex; align-items: center; min-height: 26px; }
        }
        @media (max-width: 880px){ .grid{ grid-template-columns: 1fr !important; } .grid aside{ position: static !important; order: 2; } .grid main{ order: 1; } .chart-wrap { height: 340px; } .basis-toggle{ display: flex !important; width: 100% !important; } .basis-opt{ flex: 1; padding: 10px 8px !important; } .basis-lead{ width: 100%; } }
        @media print {
          @page { size: letter; margin: 0; } /* 0 margin hides the browser's own date/URL header+footer; spacing comes from .print-report padding */
          html, body { background: #fff !important; }
          .screen-view, .no-print { display: none !important; }
          .app-root { background: #fff !important; background-image: none !important; padding: 0 !important; min-height: 0 !important; }
          .print-report { display: block !important; padding: 8mm; box-sizing: border-box; }
        }
        .print-report { display: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .mobile-only { display: none; }
        @media (max-width: 880px){ .mobile-only { display: flex; } }
        /* Desktop: the sticky controls column scrolls on its own, below the summary bar when it shows, with a subtle bottom scroll fade. */
        @media (min-width: 881px){
          aside#controls { box-sizing: border-box; max-height: calc(100vh - var(--aside-top, 20px) - 20px); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: ${C.controlEdge} transparent; mask-image: linear-gradient(to bottom, #000 0, #000 calc(100% - 20px), rgba(0,0,0,.55) 100%); -webkit-mask-image: linear-gradient(to bottom, #000 0, #000 calc(100% - 20px), rgba(0,0,0,.55) 100%); }
          aside#controls::-webkit-scrollbar { width: 6px; }
          aside#controls::-webkit-scrollbar-track { background: transparent; margin: 12px 0; }
          aside#controls::-webkit-scrollbar-thumb { background: ${C.controlEdge}; border-radius: 999px; }
        }
        @media (forced-colors: active) {
          [aria-checked="true"], [aria-pressed="true"], [aria-selected="true"] { border: 2px solid Highlight !important; forced-color-adjust: auto; }
          .sw-track { border: 1px solid CanvasText !important; }
          .sw-knob { border: 2px solid CanvasText !important; }
        }
        @keyframes bob { 0%,100%{ transform: translateY(0); } 50%{ transform: translateY(4px); } }
        .bob-arrow { animation: bob 1.3s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce){ .bob-arrow { animation: none; } .app-root *{ scroll-behavior: auto; } }
        :focus-visible { outline: 2px solid ${C.gold}; outline-offset: 2px; border-radius: 6px; }
        input::placeholder { color: ${C.sub}; opacity: 1; }
        input[type=range]:focus-visible { outline-offset: 6px; }
        .seg-btn:hover { color: ${C.ink} !important; }
        .goal-card { transition: background .15s, color .15s, box-shadow .15s; }
        .goal-card:not([aria-checked=true]):hover { color: ${C.ink} !important; }
        .show-narrow { display: none; }
        .head-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 7px; flex-shrink: 0; }
        @media (max-width: 880px){ .head-actions { align-items: flex-start; width: 100%; } }
        .stat-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 0; margin: 14px 10px 0; padding-top: 12px; border-top: 1px solid ${C.panelEdge}; }
        .stat-strip > div { background: transparent; padding: 2px 14px; border-left: 1px solid ${C.panelEdge}; }
        .stat-strip > div:first-child { padding-left: 0; border-left: none; }
        @media (max-width: 720px){
          .topbar { flex-wrap: wrap; gap: 10px 12px !important; }
          .topbar .brand-link { order: 1; }
          .topbar .nav-sep { display: none !important; }
          .topbar nav.tapnav { order: 2; gap: 14px !important; }
          .topbar .goal-wrap { order: 3; width: 100%; }
          .goal-grid { display: flex !important; width: 100%; }
          .goal-card { flex: 1; justify-content: center; padding: 8px 10px !important; }
        }
        @media (max-width: 600px){
          .hide-narrow{ display: none !important; }
          .basis-toggle{ display: flex !important; } .basis-opt{ flex: 1; padding: 6px 8px !important; }
          /* First screen on a phone: get to the hero number without scrolling past a wall of explanation. */
          .topbar{ margin-bottom: 10px !important; }
          .m-head{ margin-bottom: 10px !important; gap: 8px !important; }
          .m-title{ font-size: 25px !important; line-height: 1.12 !important; margin-top: 0 !important; }
          .m-banner{ margin-bottom: 8px !important; padding: 8px 12px !important; }
          .m-basis{ margin-bottom: 6px !important; }
          .m-head > div:last-child{ margin-top: 0 !important; }
          .head-actions{ flex-direction: row !important; align-items: center !important; justify-content: space-between; gap: 8px !important; }
          .head-privacy{ display: none !important; }
          .stat-strip{ grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)) !important; margin: 12px 10px 0 !important; }
          .stat-strip > div{ padding: 2px 8px !important; }
          .stat-strip > div:first-child{ padding-left: 0 !important; }
          .stat-strip .stat-label{ font-size: 12px !important; letter-spacing: -0.02em !important; }
          .stat-strip .stat-sub{ font-size: 12px !important; line-height: 1.25 !important; }
          .stat-strip .stat-val{ font-size: clamp(12.5px, 3.5vw, 14.5px) !important; }
          .show-narrow{ display: inline !important; }
          .panel-head{ flex-wrap: wrap; row-gap: 6px !important; }
          .panel-sum{ width: 100%; justify-content: space-between; text-align: left !important; }
        }
        @media (max-width: 720px){
          .drop-menu{ right: auto !important; left: 0 !important; }
        }
        @media (max-width: 360px){
          .app-root{ padding-left: 12px !important; padding-right: 12px !important; }
          .grid{ gap: 16px !important; }
          aside#controls, .panel-card{ padding: 16px !important; min-width: 0 !important; }
          .topbar{ gap: 8px !important; }
          .topbar nav.tapnav{ gap: 10px !important; font-size: 12px !important; }
          .stat-strip{ grid-template-columns: 1fr !important; gap: 10px !important; }
          .stat-strip > div{ border-left: none !important; padding: 0 !important; }
          .head-actions > div:first-child{ gap: 8px !important; }
        }
  ${sharedCss(C, F)}${collegeCss(C, F, { track: P_TRACK, paper: P_PAPER })}${retirementCss(C, F, { track: P_TRACK, paper: P_PAPER })}`;
}

// Shown when the hand-maintained tax or cost tables have outlived their year (see src/dataFreshness.js).
export function StaleNote({ stale, what, year }) {
  if (!stale) return null;
  return (
    <div role="note" className="no-print u-ui-51" >
      <strong>Numbers may be out of date.</strong> This calculator’s {what} are for {year}. Newer figures haven’t been loaded yet, so treat results as rough until they are.
    </div>
  );
}
