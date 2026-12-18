import { C } from "../../ui.jsx";

export function AboutSection() {
  return (
    <footer id="about" aria-label="About and resources" className="no-print site-foot">
      <div className="site-foot-bar">
        <p className="site-foot-priv">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={C.goldInk} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          <span><strong>Runs locally in your browser.</strong> Numbers are never sent to a server.</span>
        </p>
        <div className="site-foot-links">
          <a href="/about/#college" target="_blank" rel="noopener noreferrer" className="tap-inline site-foot-link">About &amp; FAQ →</a>
          <a href="/legal/" target="_blank" rel="noopener noreferrer" className="tap-inline site-foot-sub">Terms &amp; Privacy</a>
          <a href="mailto:fundlysavings@gmail.com" className="tap-inline site-foot-sub">Contact</a>
        </div>
      </div>
      <p className="src-list u-college-sections-AboutSection-13">
        <span className="src-label">Sources:</span>{" "}
        <a href="https://research.collegeboard.org/trends/college-pricing" target="_blank" rel="noopener noreferrer" className="u-college-sections-AboutSection-12">College Board 2026</a> ·{" "}
        <a href="/529-tax-deduction/" target="_blank" rel="noopener noreferrer" className="u-college-sections-AboutSection-12">50-state 529 tax rules (2026)</a>{" "}
        (<a href="https://www.savingforcollege.com/article/how-much-is-your-state-s-529-plan-tax-deduction-really-worth" target="_blank" rel="noopener noreferrer" className="u-college-sections-AboutSection-12">Saving for College</a>,{" "}
        <a href="https://taxfoundation.org/data/all/state/state-income-tax-rates/" target="_blank" rel="noopener noreferrer" className="u-college-sections-AboutSection-12">Tax Foundation</a>) ·{" "}
        <a href="/licenses.txt" target="_blank" rel="noopener noreferrer" className="u-college-sections-AboutSection-12">Licenses</a>
      </p>
      <p className="no-print u-college-sections-AboutSection-14">
        Fundly produces hypothetical estimates for educational use only. Nothing here is financial, investment, tax, or legal advice, and using the site does not create an advisory or fiduciary relationship. Tax laws, benefit formulas, and costs change over time, and all results are provided “as is” with no guarantee of accuracy, so check your numbers with a qualified professional before making financial decisions.
      </p>
    </footer>
  );
}
