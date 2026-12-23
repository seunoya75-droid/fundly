import { C, MenuItem, ShareMenu, menuKeys, preloadQr } from "../../ui.jsx";

export function PageHeader({ anonUrl, exportCSV, handleInstall, installPrompt, isExampleNumbers, menuBtnRef, menuOpen, planUrl, setMenuOpen, setQrRequested, templateUrl, beforeActions }) {
  return (
    <section id="calculator" aria-label="Calculator" className="m-head u-college-sections-PageHeader-1" >
          <div className="u-college-sections-PageHeader-2">
            <div className="hide-narrow u-college-sections-PageHeader-3" >Long-term growth projection</div>
            <h1 className="m-title u-college-sections-PageHeader-4" >
              The College Fund, <span className="u-college-sections-PageHeader-5">compounding</span>.
            </h1>
            <p className="hide-narrow u-college-sections-PageHeader-6" >
              Compare 1 to 4 children’s 529 plans side by side, in future or today’s dollars.
            </p>
          </div>
          {beforeActions}
          <div className="no-print head-actions">
            <div className="u-college-sections-PageHeader-7">
              {/* Share modes: full plan, anonymized (numbers only), or blank template */}
              <ShareMenu exactUrl={planUrl} anonUrl={anonUrl} templateUrl={templateUrl} shareTitle="My Fundly college plan" primary={!isExampleNumbers} />
              {/* Everything else folds into one menu */}
              <div data-menu className="u-college-sections-PageHeader-8">
                <button ref={menuBtnRef} className="tap-ctrl u-college-sections-PageHeader-9" onMouseEnter={() => setQrRequested(true)} onFocus={() => setQrRequested(true)} onClick={() => { setQrRequested(true); setMenuOpen((o) => !o); }} aria-expanded={menuOpen} aria-haspopup="menu" >Save / Export ▾</button>
                {menuOpen && (
                  <div role="menu" aria-label="Export" className="drop-menu u-college-sections-PageHeader-10" onKeyDown={(e) => menuKeys(e, () => setMenuOpen(false))} >
                    <MenuItem onClick={async () => { setMenuOpen(false); setQrRequested(true); await preloadQr(); requestAnimationFrame(() => requestAnimationFrame(() => window.print())); }}>⎙&nbsp;&nbsp;Print / Save PDF</MenuItem>
                    <MenuItem onClick={() => { setMenuOpen(false); exportCSV(); }}>↓&nbsp;&nbsp;Download CSV</MenuItem>
                    {installPrompt && <MenuItem onClick={() => { setMenuOpen(false); handleInstall(); }} accent={C.jadeInk}>⬇&nbsp;&nbsp;Install app</MenuItem>}
                  </div>
                )}
              </div>
            </div>
            <div className="head-privacy u-college-sections-PageHeader-11" >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={C.sub} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="u-college-sections-PageHeader-12"><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              <span className="hide-narrow">Runs locally in your browser · shared links carry your plan.</span>
              <span className="show-narrow">Nothing is stored on a server.</span>
            </div>
          </div>
        </section>
  );
}
