import { C, F, SectionLabel } from "../../ui.jsx";

export function AboutSection({  }) {
  return (
    <section id="about" aria-label="About" className="u-retirement-sections-AboutSection-1">
          <SectionLabel color={C.jadeInk}>About</SectionLabel>
          <div  className="grid u-retirement-sections-AboutSection-2">
            <div className="panel-card u-retirement-sections-AboutSection-3" >
              <p className="u-retirement-sections-AboutSection-4">
                The retirement planner follows your household from today until the plan age: saving while you work, then drawing down in the order you choose.
              </p>
              <p className="u-retirement-sections-AboutSection-5">
                It uses the announced 2027 contribution limits, federal tax brackets, deductions (including the 2025 to 2028 senior deduction), capital-gains thresholds, Social Security formula, and IRS life-expectancy table for required withdrawals, all indexed for inflation. Employer contributions can be set as a deferral-dependent match (capped by your 401(k) contribution) or an automatic non-elective % of pay. The optional Saver’s Match estimate uses projected modified AGI and modeled retirement contributions; it assumes you meet the eligibility rules and does not reduce contributions for recent account distributions. We pool accounts by type (pre-tax, Roth, and taxable, combining joint and individual brokerage accounts for couples), so required minimum distributions apply to the pooled pre-tax balance using the older living spouse’s age. Before 59½, the Rule of 55 applies only to the eligible current-employer 401(k) or 403(b) balance you identify for the person who retires at 55 or later; traditional IRAs and a spouse’s accounts do not qualify through them. It also models the 3.8% net investment income tax and Medicare income-related surcharges (IRMAA, based on income two years earlier and counted with healthcare). Both partners are assumed to live to the plan age unless you turn on the surviving-spouse test (which also models common-law or community-property cost-basis step-up on taxable brokerage accounts at death), and state tax is one flat rate.
              </p>
              <p className="u-retirement-sections-AboutSection-5">
                The model leaves out long-term care costs (plan for them inside your healthcare and spending assumptions), Roth conversions, traditional IRA workplace-plan deductibility phase-outs (traditional IRA contributions under “other saving” are treated as deductible up to the annual IRA limit), state-specific tax rules, taxable interest and dividends, home equity, and part-time work. The surviving-spouse test is a single what-if, not a probability.
              </p>
              <p className="u-retirement-sections-AboutSection-6">
                Questions or feedback? Reach us at{" "}
                <a href="mailto:fundlysavings@gmail.com" className="tap-inline u-retirement-sections-AboutSection-7">fundlysavings@gmail.com</a>.
              </p>
            </div>
            <div className="panel-card no-print u-retirement-sections-AboutSection-3" >
              <div className="u-retirement-sections-AboutSection-8">Good to know</div>
              <p className="u-retirement-sections-AboutSection-9">
                The main projection uses one steady return. The “Good vs. bad markets” view and “Chance money lasts” score add year-to-year swings, because the order of good and bad years matters most just before and after you retire.
              </p>
              <p className="u-retirement-sections-AboutSection-9">
                Social Security is estimated from today’s pay and your covered-work years, not your SSA earnings record. Enter the age-67 amount from ssa.gov for a closer estimate. This is an educational tool, not financial, investment, tax, or legal advice.
              </p>
              <p className="u-retirement-sections-AboutSection-10">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.goldInk} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="u-retirement-sections-AboutSection-11"><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                Your numbers stay in your browser and are never sent to a server or seen by anyone, including us. <span className="u-retirement-sections-AboutSection-12">Your plan lives in the page link, which is how sharing works (including anonymized and blank-template links). We count page visits with cookieless Cloudflare Web Analytics, and it never sees anything you enter.{" "}<a href="/legal/#privacy" target="_blank" rel="noopener noreferrer" className="tap-inline u-retirement-sections-AboutSection-7">Privacy details →</a></span>
              </p>
            </div>
          </div>
          <p className="no-print src-list u-retirement-sections-AboutSection-13" >
            <span className="src-label">Sources (as of Dec 2026):</span>{" "}
            <a href="https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">IRS 2027 limits (Nov 2026)</a> ·{" "}
            <a href="https://www.ssa.gov/news/en/cola/factsheets/2027.html" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">SSA 2027 fact sheet (Oct 2026)</a> ·{" "}
            <a href="https://www.cms.gov/newsroom/fact-sheets/2027-medicare-parts-b-premiums-deductibles" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">CMS 2027 Medicare premiums (Nov 2026)</a> ·{" "}
            <a href="https://www.irs.gov/publications/p590b" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">IRS Pub. 590-B (RMDs)</a> ·{" "}
            <a href="https://www.fidelity.com/viewpoints/retirement/how-much-do-i-need-to-retire" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Fidelity savings guidelines</a> ·{" "}
            <a href="/legal/" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Terms &amp; Privacy</a> ·{" "}
            <a href="/licenses.txt" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Licenses</a>
          </p>
          <p className="no-print src-list u-retirement-sections-AboutSection-14" >
            <span className="src-label">Guides:</span>{" "}
            <a href="/social-security-claiming-age-calculator/" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Social Security claiming</a> ·{" "}
            <a href="/irmaa-retirement-calculator/" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Medicare IRMAA</a> ·{" "}
            <a href="/early-retirement-rule-of-55/" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Rule of 55</a> ·{" "}
            <a href="/surviving-spouse-retirement-calculator/" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">Surviving spouse</a> ·{" "}
            <a href="/529-tax-deduction/" target="_blank" rel="noopener noreferrer" className="u-retirement-sections-AboutSection-12">50-state 529 tax rules</a>
          </p>
          <p className="no-print u-retirement-sections-AboutSection-15" >
            Fundly produces hypothetical estimates for educational use only. Nothing here is financial, investment, tax, or legal advice, and using the site does not create an advisory or fiduciary relationship. Tax laws, benefit formulas, and costs change over time, and all results are provided “as is” with no guarantee of accuracy, so check your numbers with a qualified professional before making financial decisions.
          </p>
        </section>
  );
}
