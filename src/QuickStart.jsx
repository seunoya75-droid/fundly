// Phone-only shortcut: the few inputs that matter most, above the result. Closed by default so the
// headline number stays on the first screen; the full set of inputs stays where it was.
import { useState } from "react";
import { C, F, jumpTo } from "./ui.jsx";

export function QuickStart({ isExample, moreLabel, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mobile-only no-print m-quick">
      <div style={{ width: "100%" }}>
        <button type="button" className="m-banner" aria-expanded={open} onClick={() => setOpen((o) => !o)} style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "9px 14px",
          borderRadius: 8, border: `1.5px solid ${C.gold}`, background: C.goldTint, color: C.ink, cursor: "pointer",
          fontFamily: F.sans, fontSize: 13.5, fontWeight: 600,
        }}>
          <span>{isExample ? "Enter your own numbers" : "Adjust your numbers"}</span>
          <span aria-hidden="true" style={{ color: C.goldInk, fontSize: 18 }}>{open ? "↑" : "↓"}</span>
        </button>
        {open && (
          <div style={{ marginTop: 8, padding: "12px 14px", border: `1px solid ${C.panelEdge}`, borderRadius: 8, display: "grid", gap: 10 }}>
            {children}
            {moreLabel
              ? <a href="#controls" onClick={jumpTo} className="tap" style={{ display: "block", textAlign: "center", textDecoration: "none", padding: "11px 14px", borderRadius: 8, border: `1px solid ${C.controlEdge}`, color: C.ink, fontFamily: F.sans, fontSize: 13.5, fontWeight: 600 }}>{moreLabel} ↓</a>
              : <a href="#controls" onClick={jumpTo} className="tap-inline" style={{ color: C.goldInk, fontFamily: F.sans, fontSize: 13.5, fontWeight: 600 }}>All inputs ↓</a>}
          </div>
        )}
      </div>
    </div>
  );
}
