import { C, F, SectionLabel } from "../../ui.jsx";

export function AboutSection({  }) {
  return (
    <section id="about" style={{ marginTop: 56, scrollMarginTop: 20, paddingBottom: 20 }}>
          <SectionLabel color={C.jadeInk}>About</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 22 }} className="grid">
            <div className="panel-card" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "24px 26px" }}>
              <p style={{ margin: "0 0 14px", fontSize: 15, color: C.ink, lineHeight: 1.65 }}>
                Fundly helps parents plan for college by making compound growth something you can actually see.
              </p>
              <p style={{ margin: "0 0 16px", fontSize: 14, color: C.sub, lineHeight: 1.65 }}>
                It models a 529 plan or index-fund account with monthly contributions and monthly compounding, and lets you compare up to four children side by side.
                Unlike a regular taxable investment account, a 529’s growth is federal-tax-free when used for qualified education expenses.
              </p>
              <p style={{ margin: 0, fontSize: 14, color: C.sub, lineHeight: 1.65, paddingTop: 16, borderTop: `1px solid ${C.panelEdge}` }}>
                Questions or feedback? Reach us at{" "}
                <a href="mailto:fundlysavings@gmail.com" style={{ color: C.goldInk, textDecoration: "none", fontWeight: 500 }}>fundlysavings@gmail.com</a>.
              </p>
            </div>
            <div className="panel-card no-print" style={{ background: C.panel, border: `1px solid ${C.panelEdge}`, borderRadius: 14, padding: "24px 26px" }}>
              <div style={{ fontFamily: F.sans, fontSize: 12, color: C.sub, marginBottom: 14, fontWeight: 600 }}>Good to know</div>
              <p style={{ margin: "0 0 12px", fontSize: 13.5, color: C.sub, lineHeight: 1.6 }}>
                Projections assume one steady return every year. Real markets don’t move in straight lines, and
                many 529s shift toward bonds as the child nears college, so treat this as a long-run guide rather than a guarantee.
              </p>
              <p style={{ margin: "0 0 12px", fontSize: 13.5, color: C.sub, lineHeight: 1.6 }}>
                Cost estimates are rough national ballparks. This is an educational tool, not financial, investment, tax, or legal advice.
              </p>
              <p style={{ margin: 0, fontSize: 13.5, color: C.ink, lineHeight: 1.6 }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.goldInk} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-1px", marginRight: 5 }}><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                Your numbers stay in your browser and are never sent to a server or seen by anyone, including us. <span style={{ color: C.sub }}>Your plan lives in the page link, which is how sharing works (including anonymized and blank-template links). We count page visits with cookieless Cloudflare Web Analytics, and it never sees anything you enter.{" "}<a href="/legal/#privacy" style={{ color: C.goldInk, textDecoration: "none", fontWeight: 500 }}>Privacy details →</a></span>
              </p>
            </div>
          </div>
          <p className="no-print" style={{ margin: "28px 0 0", textAlign: "center", fontSize: 12, color: C.sub, fontFamily: F.sans }}>
            Sources:{" "}
            <a href="https://research.collegeboard.org/trends/college-pricing" target="_blank" rel="noopener noreferrer" style={{ color: C.sub }}>College Board, Trends in College Pricing 2026</a> ·{" "}
            <a href="/529-tax-deduction/" style={{ color: C.sub }}>50-state 529 tax rules (2026)</a>{" "}
            (<a href="https://www.savingforcollege.com/article/how-much-is-your-state-s-529-plan-tax-deduction-really-worth" target="_blank" rel="noopener noreferrer" style={{ color: C.sub }}>Saving for College</a>,{" "}
            <a href="https://taxfoundation.org/data/all/state/state-income-tax-rates/" target="_blank" rel="noopener noreferrer" style={{ color: C.sub }}>Tax Foundation</a>) ·{" "}
            <a href="/legal/" style={{ color: C.sub }}>Terms &amp; Privacy</a> ·{" "}
            <a href="/licenses.txt" style={{ color: C.sub }}>Licenses</a>
          </p>
          <p className="no-print" style={{ margin: "10px auto 0", maxWidth: 780, textAlign: "center", fontSize: 12, lineHeight: 1.55, color: C.sub, fontFamily: F.sans }}>
            Fundly produces hypothetical estimates for educational use only. Nothing here is financial, investment, tax, or legal advice, and using the site does not create an advisory or fiduciary relationship. Tax laws, benefit formulas, and costs change over time, and all results are provided “as is” with no guarantee of accuracy, so check your numbers with a qualified professional before making financial decisions.
          </p>
        </section>
  );
}
