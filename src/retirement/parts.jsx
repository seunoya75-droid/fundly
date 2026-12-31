import { C, Chevron, F, SectionGroup, arrowNav, fmt } from "../ui.jsx";
import React, { useLayoutEffect, useRef, useState } from "react";

export function Stat({ label, value, sub, color, title }) {
  return (
    <div title={title} className="u-retirement-parts-1">
      <div className="stat-label u-retirement-parts-2" >{label}</div>
      <div className="stat-val u-retirement-parts-3" style={{ color }}>{value}</div>
      {sub && <div className="stat-sub u-retirement-parts-4" >{sub}</div>}
    </div>
  );
}

export function PanelGroup({ label, children }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <SectionGroup label={label}>
      <div className="panel-card u-retirement-parts-5" >
        {items.map((child, idx) => (
          <div key={child.props.id || idx} style={idx > 0 ? { borderTop: `1px solid ${C.panelEdge}` } : undefined}>
            {React.cloneElement(child, { grouped: true })}
          </div>
        ))}
      </div>
    </SectionGroup>
  );
}

export function Panel({ id, title, summary, summaryColor, open, onToggle, grouped, children }) {
  return (
    <div id={id} className={grouped ? undefined : "panel-card no-print"} style={grouped
      ? { scrollMarginTop: 80, padding: open ? "17px 22px 20px" : "15px 22px" }
      : { marginTop: 16, scrollMarginTop: 80, background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: open ? "18px 22px 20px" : "16px 22px" }}>
      <h3 className="panel-h">
      <button onClick={onToggle} aria-expanded={open} className="panel-head u-retirement-parts-6" >
        <span className="u-retirement-parts-7">{title}</span>
        <span className="panel-sum u-retirement-parts-8" >
          {!open && summary && <span className="u-retirement-parts-9" style={{ color: summaryColor || C.sub }}>{summary}</span>}
          <Chevron open={open} />
        </span>
      </button>
      </h3>
      {open && <div className="u-retirement-parts-10">{children}</div>}
    </div>
  );
}

// A Setup group folded to one summary row ("Saving from now  $1,250/mo  v"). Open state lives in the caller; `onTouch` pins it open
// when the visitor edits something inside, so a field never disappears under their cursor.
const canAnimate = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Open and close a block of fields with a short height and fade animation, so folding a group on the first edit is a glide, not a snap.
// The content stays mounted only while it closes. With reduced motion, or where the Web Animations API is missing (jsdom), it is instant.
export function Collapse({ open, children, ...rest }) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const ref = useRef(null), anim = useRef(null), prevOpen = useRef(open), wasMounted = useRef(open);
  useLayoutEffect(() => {
    const changed = prevOpen.current !== open;
    const justMounted = !wasMounted.current;
    prevOpen.current = open; wasMounted.current = mounted;
    if (!changed) return;
    const el = ref.current;
    if (el) el.inert = !open;
    if (!el || typeof el.animate !== "function" || !canAnimate()) { if (!open) setMounted(false); return; }
    const from = justMounted ? 0 : el.getBoundingClientRect().height;
    anim.current?.cancel();
    el.style.overflow = "hidden";
    if (open) {
      const to = el.scrollHeight;
      anim.current = el.animate([{ height: `${from}px`, opacity: from ? 1 : 0 }, { height: `${to}px`, opacity: 1 }], { duration: 180, easing: "cubic-bezier(.4,0,.2,1)" });
      anim.current.onfinish = anim.current.oncancel = () => { el.style.overflow = ""; };
    } else {
      anim.current = el.animate([{ height: `${from}px`, opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 160, easing: "ease-out", fill: "forwards" });
      anim.current.onfinish = () => setMounted(false);
    }
  }, [open, mounted]);
  if (!mounted) return null;
  return <div ref={ref} style={{ display: "flow-root" }} {...rest}>{children}</div>;
}

export function SetupToggle({ id, label, summary, note, open, onToggle, ariaSuffix, dot, nested }) {
  return (
    <button type="button" data-row={id} className={`tap setup-toggle${nested ? " nested" : ""}`} aria-expanded={open} aria-controls={open ? id : undefined}
      aria-label={`${label} ${summary}${note ? `, ${note}` : ""}${ariaSuffix ? `, ${ariaSuffix}` : ""}`} onClick={onToggle}>
      <span className="setup-label">{dot && <span className="setup-dot" style={{ background: dot }} />}{label}</span>{" "}
      <span className="setup-sum">
        <span className="setup-sum-text"><strong>{summary}</strong>{note && <small>{note}</small>}</span>
        {!open && !nested && <span className="setup-edit" aria-hidden="true" />}
        <Chevron open={open} />
      </span>
    </button>
  );
}

export function SetupGroup({ id, label, summary, note, open, onToggle, onTouch, ariaSuffix, dot, nested, children }) {
  return (
    <>
      <SetupToggle id={id} label={label} summary={summary} note={note} open={open} onToggle={onToggle} ariaSuffix={ariaSuffix} dot={dot} nested={nested} />
      <Collapse open={open} id={id} onChangeCapture={onTouch} onClickCapture={onTouch}>{children}</Collapse>
    </>
  );
}

export function Seg({ options, value, onChange, label, accent = C.ink, ink = C.ink, tint = C.neutralTint }) {
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={arrowNav} className="u-retirement-parts-11">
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

function tipAgeHeading(row, label, couple) {
  const age = row?.age ?? label;
  const ageStr = couple && row?.age2 != null ? `Ages ${age} / ${row.age2}` : `Age ${age}`;
  return row?.year ? `${ageStr} · ${row.year}` : ageStr;
}

export function RTip({ active, payload, label, total, outflowKey, couple = false }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  const items = payload.filter((p) => p.value != null && p.name && !String(p.name).startsWith("_") && Math.abs(p.value) > 0.5);
  const sum = total ? items.reduce((a, p) => a + (p.dataKey === "gap" ? 0 : p.value), 0) : null; // an unfunded gap is not income
  const outflow = outflowKey && row && row[outflowKey] > 0.5 ? row[outflowKey] : null;
  return (
    <div className="chart-tip">
      <div className="chart-tip-head">{tipAgeHeading(row, label, couple)}</div>
      {[...items].reverse().map((p) => (
        <div key={p.dataKey} className="chart-tip-row">
          <span className="chart-tip-swatch" style={{ background: p.color || p.stroke }} />
          <span className="chart-tip-name">{p.name}</span><span className="chart-tip-val">{fmt(p.value)}</span>
        </div>
      ))}
      {total && sum != null && <div className="chart-tip-total"><span className="chart-tip-name">{total}</span><span>{fmt(sum)}</span></div>}
      {outflow != null && <div className="chart-tip-sub"><span>Total outflow</span><span>{fmt(outflow)}</span></div>}
    </div>
  );
}

export function MTip({ active, payload, couple = false, crashLabel = null }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const rows = [
    ["Lucky markets (top 10%)", d.base + d.lo + d.hi, null],
    ["Typical (middle)", d.p50, null],
    ["Unlucky markets (bottom 10%)", d.base, null],
    ...(crashLabel && d.crash != null ? [[crashLabel, d.crash, C.roseInk]] : []),
  ];
  return (
    <div className="chart-tip">
      <div className="chart-tip-head">{tipAgeHeading(d, d.age, couple)}</div>
      {rows.map(([k, v, col]) => (
        <div key={k} className="u-retirement-parts-20" style={col ? { color: col } : undefined}>
          <span className="u-retirement-parts-19" style={col ? { color: col } : undefined}>{k}</span>
          <span>{fmt(v)}</span>
        </div>
      ))}
    </div>
  );
}

export function WhatRow({ label, value, note, pending, onApply, applyLabel }) {
  return (
    <div className="u-retirement-parts-21">
      <span className="u-retirement-parts-22">{label}</span>
      <span className="u-retirement-parts-23">
        <span className="u-retirement-parts-24">{pending ? "checking…" : note}</span>
        <span className="u-retirement-parts-25">{pending ? "…" : value}</span>
        {/* One click turns the answer into the plan (the odds then re-check). */}
        <span className="u-retirement-parts-26">
          {!pending && onApply && <button className="tap u-retirement-parts-27" onClick={onApply} aria-label={applyLabel}
            >Apply</button>}
        </span>
      </span>
    </div>
  );
}

export function Check({ label, value, guide, position, good, detail }) {
  // No red and no score: amber only means "worth a look". The word beside the value carries it without colour.
  const col = good ? C.jadeInk : C.warnInk;
  return (
    <div className="u-retirement-parts-28">
      <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: "50%", border: `1.5px solid ${col}`, color: col, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>{good ? "✓" : "≈"}</span>
      <div className="u-retirement-parts-29">
        <div className="u-retirement-parts-30">
          <span className="u-retirement-parts-31">{label}</span>
          <span className="u-retirement-parts-32" style={{ color: col }}>{value} <span className="u-retirement-parts-34">{position}</span></span>
        </div>
        <div className="u-retirement-parts-33">{guide}{detail ? <> {detail}</> : null}</div>
      </div>
    </div>
  );
}
