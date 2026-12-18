import { C, Chevron, F, SectionGroup, arrowNav, fmt } from "../ui.jsx";
import React from "react";

export function Stat({ label, value, sub, color, title }) {
  return (
    <div title={title} style={{ padding: "10px 13px", minWidth: 0 }}>
      <div className="stat-label" style={{ fontFamily: F.sans, fontSize: 11, letterSpacing: ".07em", textTransform: "uppercase", color: C.sub, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</div>
      <div className="stat-val" style={{ fontFamily: F.mono, fontSize: 16.5, fontWeight: 600, color, marginTop: 3, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{value}</div>
      {sub && <div className="stat-sub" style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, marginTop: 2, lineHeight: 1.35 }}>{sub}</div>}
    </div>
  );
}

export function PanelGroup({ label, children }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <SectionGroup label={label}>
      <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, overflow: "hidden" }}>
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

export function Seg({ options, value, onChange, label, accent = C.gold, ink = C.goldInk, tint = C.goldTint }) {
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

export function RTip({ active, payload, label, total }) {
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

export function MTip({ active, payload }) {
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

export function WhatRow({ label, value, note, pending, onApply, applyLabel }) {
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

export function Check({ label, value, guide, status, detail }) {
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
