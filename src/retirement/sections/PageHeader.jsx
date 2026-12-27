import { C, MenuItem, ShareMenu, menuKeys, preloadQr } from "../../ui.jsx";

export function PageHeader({ anonUrl, exportCSV, handleInstall, installPrompt, isExampleNumbers, menuBtnRef, menuOpen, planUrl, setMenuOpen, setQrRequested, templateUrl, beforeActions }) {
  return (
    <section id="calculator" aria-label="Calculator" className="m-head u-retirement-sections-PageHeader-1" >
          <div className="u-retirement-sections-PageHeader-2">
            <div className="hide-narrow u-retirement-sections-PageHeader-3" >Long-term retirement projection</div>
            <h1 className="m-title u-retirement-sections-PageHeader-4" >
              Retirement, <span className="u-retirement-sections-PageHeader-5">funded</span> to last.
            </h1>
            <p className="hide-narrow u-retirement-sections-PageHeader-6" >
              See what you’ll save, what Social Security pays, and whether your money lasts.
            </p>
          </div>
          {beforeActions}
          <div className="no-print head-actions">
            <div className="u-retirement-sections-PageHeader-7">
              <ShareMenu exactUrl={planUrl} anonUrl={anonUrl} templateUrl={templateUrl} shareTitle="My Fundly retirement plan" primary={!isExampleNumbers} />
              <div data-menu className="u-retirement-sections-PageHeader-8">
                <button ref={menuBtnRef} className="tap-ctrl u-retirement-sections-PageHeader-9" onMouseEnter={() => setQrRequested(true)} onFocus={() => setQrRequested(true)} onClick={() => { setQrRequested(true); setMenuOpen((o) => !o); }} aria-expanded={menuOpen} aria-haspopup="menu" >Save / Export ▾</button>
                {menuOpen && (
                  <div role="menu" aria-label="Export" className="drop-menu u-retirement-sections-PageHeader-10" onKeyDown={(e) => menuKeys(e, () => setMenuOpen(false))} >
                    <MenuItem onClick={async () => { setMenuOpen(false); setQrRequested(true); await preloadQr(); requestAnimationFrame(() => requestAnimationFrame(() => window.print())); }}>⎙&nbsp;&nbsp;Print / Save PDF</MenuItem>
                    <MenuItem onClick={() => { setMenuOpen(false); exportCSV(); }}>↓&nbsp;&nbsp;Download CSV</MenuItem>
                    {installPrompt && <MenuItem onClick={() => { setMenuOpen(false); handleInstall(); }} accent={C.jadeInk}>⬇&nbsp;&nbsp;Install app</MenuItem>}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
  );
}
