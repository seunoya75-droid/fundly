import { C, F, MenuItem, ShareMenu, menuKeys, preloadQr } from "../../ui.jsx";

export function PageHeader({ anonUrl, exportCSV, handleInstall, installPrompt, isExampleNumbers, menuBtnRef, menuOpen, planUrl, setMenuOpen, setQrRequested, templateUrl }) {
  return (
    <header id="calculator" className="m-head" style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "14px 24px", scrollMarginTop: 20 }}>
          <div style={{ flex: "1 1 420px", minWidth: 0 }}>
            <div className="hide-narrow" style={{ fontFamily: F.sans, fontSize: 12, letterSpacing: ".16em", color: C.goldInk, textTransform: "uppercase", fontWeight: 600 }}>Long-term growth projection</div>
            <h1 className="m-title" style={{ fontFamily: F.serif, fontWeight: 600, fontSize: "clamp(30px,4.4vw,46px)", margin: "6px 0 0", lineHeight: 1.06, letterSpacing: "-.02em" }}>
              The College Fund, <span style={{ fontStyle: "italic", color: C.goldInk }}>compounding</span>.
            </h1>
            <p className="hide-narrow" style={{ color: C.sub, margin: "8px 0 0", maxWidth: 560, fontSize: 14.5, lineHeight: 1.5 }}>
              Compare 1 to 4 children’s 529 plans side by side, in future or today’s dollars.
            </p>
          </div>
          <div className="no-print head-actions">
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {/* Share modes: full plan, anonymized (numbers only), or blank template */}
              <ShareMenu exactUrl={planUrl} anonUrl={anonUrl} templateUrl={templateUrl} shareTitle="My Fundly college plan" primary={!isExampleNumbers} />
              {/* Everything else folds into one menu */}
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
            <div className="head-privacy" style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: C.sub, fontFamily: F.sans }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={C.sub} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              <span className="hide-narrow">Runs locally in your browser · shared links carry your plan.</span>
              <span className="show-narrow">Nothing is stored on a server.</span>
            </div>
          </div>
        </header>
  );
}
