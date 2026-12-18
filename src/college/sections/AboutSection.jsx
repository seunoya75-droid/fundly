import { C, F, SectionLabel } from "../../ui.jsx";

export function AboutSection({  }) {
  return (
    <section id="about" aria-label="About" className="u-college-sections-AboutSection-1">
          <SectionLabel color={C.jadeInk}>About</SectionLabel>
          <div  className="grid u-college-sections-AboutSection-2">
            <div className="panel-card u-college-sections-AboutSection-3" >
              <p className="u-college-sections-AboutSection-4">
                Fundly helps parents plan for college by making compound growth something you can actually see.
              </p>
              <p className="u-college-sections-AboutSection-5">
                It models a 529 plan or index-fund account with monthly contributions and monthly compounding, and lets you compare up to four children side by side.
                Unlike a regular taxable investment account, a 529’s growth is federal-tax-free when used for qualified education expenses.
              </p>
              <p className="u-college-sections-AboutSection-6">
                Questions or feedback? Reach us at{" "}
                <a href="mailto:fundlysavings@gmail.com" className="tap-inline u-college-sections-AboutSection-7">fundlysavings@gmail.com</a>.
              </p>
            </div>
            <div className="panel-card no-print u-college-sections-AboutSection-3" >
              <div className="u-college-sections-AboutSection-8">Good to know</div>
              <p className="u-college-sections-AboutSection-9">
                Projections assume one steady return every year. Real markets don’t move in straight lines, and
                many 529s shift toward bonds as the child nears college, so treat this as a long-run guide rather than a guarantee.
              </p>
              <p className="u-college-sections-AboutSection-9">
                Cost estimates are rough national ballparks. This is an educational tool, not financial, investment, tax, or legal advice.
              </p>
              <p className="u-college-sections-AboutSection-10">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.goldInk} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="u-college-sections-AboutSection-11"><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                Your numbers stay in your browser and are never sent to a server or seen by anyone, including us. <span className="u-college-sections-AboutSection-12">Your plan lives in the page link, which is how sharing works (including anonymized and blank-template links). We count page visits with cookieless Cloudflare Web Analytics, and it never sees anything you enter.{" "}<a href="/legal/#privacy" target="_blank" rel="noopener noreferrer" className="tap-inline u-college-sections-AboutSection-7">Privacy details →</a></span>
              </p>
            </div>
          </div>
          <p className="no-print src-list u-college-sections-AboutSection-13" >
            <span className="src-label">Sources:</span>{" "}
            <a href="https://research.collegeboard.org/trends/college-pricing" target="_blank" rel="noopener noreferrer" className="u-college-sections-AboutSection-12">College Board, Trends in College Pricing 2026</a> ·{" "}
            <a href="/529-tax-deduction/" target="_blank" rel="noopener noreferrer" className="u-college-sections-AboutSection-12">50-state 529 tax rules (2026)</a>{" "}
            (<a href="https://www.savingforcollege.com/article/how-much-is-your-state-s-529-plan-tax-deduction-really-worth" target="_blank" rel="noopener noreferrer" className="u-college-sections-AboutSection-12">Saving for College</a>,{" "}
            <a href="https://taxfoundation.org/data/all/state/state-income-tax-rates/" target="_blank" rel="noopener noreferrer" className="u-college-sections-AboutSection-12">Tax Foundation</a>) ·{" "}
            <a href="/legal/" target="_blank" rel="noopener noreferrer" className="u-college-sections-AboutSection-12">Terms &amp; Privacy</a> ·{" "}
            <a href="/licenses.txt" target="_blank" rel="noopener noreferrer" className="u-college-sections-AboutSection-12">Licenses</a>
          </p>
          <p className="no-print u-college-sections-AboutSection-14" >
            Fundly produces hypothetical estimates for educational use only. Nothing here is financial, investment, tax, or legal advice, and using the site does not create an advisory or fiduciary relationship. Tax laws, benefit formulas, and costs change over time, and all results are provided “as is” with no guarantee of accuracy, so check your numbers with a qualified professional before making financial decisions.
          </p>
        </section>
  );
}
