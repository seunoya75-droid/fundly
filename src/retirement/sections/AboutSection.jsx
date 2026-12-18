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
          <a href="/about/#retirement" target="_blank" rel="noopener noreferrer" className="tap-inline site-foot-link">About &amp; FAQ →</a>
          <a href="/legal/" target="_blank" rel="noopener noreferrer" className="tap-inline site-foot-sub">Terms &amp; Privacy</a>
          <a href="mailto:fundlysavings@gmail.com" className="tap-inline site-foot-sub">Contact</a>
        </div>
      </div>
      <p className="src-list u-retirement-sections-AboutSection-13">
        <span className="src-label">Sources (Dec 2026):</span>{" "}
        <a href="https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">IRS 2027 limits</a> ·{" "}
        <a href="https://www.ssa.gov/news/en/cola/factsheets/2027.html" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">SSA 2027</a> ·{" "}
        <a href="https://www.cms.gov/newsroom/fact-sheets/2027-medicare-parts-b-premiums-deductibles" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">CMS Medicare</a> ·{" "}
        <a href="https://www.irs.gov/publications/p590b" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">IRS Pub. 590-B</a> ·{" "}
        <a href="https://www.fidelity.com/viewpoints/retirement/how-much-do-i-need-to-retire" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Fidelity guidelines</a> ·{" "}
        <a href="/licenses.txt" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Licenses</a>
      </p>
      <p className="src-list u-retirement-sections-AboutSection-14">
        <span className="src-label">Guides:</span>{" "}
        <a href="/social-security-claiming-age-calculator/" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Social Security claiming</a> ·{" "}
        <a href="/irmaa-retirement-calculator/" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Medicare IRMAA</a> ·{" "}
        <a href="/early-retirement-rule-of-55/" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Rule of 55</a> ·{" "}
        <a href="/surviving-spouse-retirement-calculator/" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Surviving spouse</a> ·{" "}
        <a href="/529-tax-deduction/" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">50-state 529 rules</a>
      </p>
      <p className="no-print u-retirement-sections-AboutSection-15">
        Fundly produces hypothetical estimates for educational use only. Nothing here is financial, investment, tax, or legal advice, and using the site does not create an advisory or fiduciary relationship. Tax laws, benefit formulas, and costs change over time, and all results are provided “as is” with no guarantee of accuracy, so check your numbers with a qualified professional before making financial decisions.
      </p>
    </footer>
  );
}
