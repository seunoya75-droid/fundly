import { C, F, SectionLabel, Step } from "../../ui.jsx";

export function HowItWorks({  }) {
  return (
    <section id="how" style={{ marginTop: 64, scrollMarginTop: 20 }}>
          <SectionLabel color={C.goldInk}>How it works</SectionLabel>
          <h2 style={{ fontFamily: F.serif, fontWeight: 600, fontSize: "clamp(24px,3.5vw,34px)", margin: "4px 0 28px", letterSpacing: "-.01em" }}>See if your savings last through retirement.</h2>
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            <Step n="1" color={C.goldInk} title="Enter what you have and save">
              Add each person’s age, pay, and balances in pre-tax, Roth and taxable accounts, plus 401(k) saving, employer match and any other monthly saving. Contribution limits and the Roth IRA income limit are applied for you.
            </Step>
            <Step n="2" color={C.goldInk} title="Tell it how you’ll retire">
              Choose when each of you retires, when to claim Social Security, any pension, and what you’ll spend. Healthcare, taxes, required minimum distributions and the early-withdrawal penalty are worked out year by year.
            </Step>
            <Step n="3" color={C.jadeInk} title="Test the plan and tune it">
              See whether the money reaches your plan age, how it holds up across 500 simulated markets, the earliest you could retire and the least you must save. Compare withdrawal orders and claim ages.
            </Step>
          </div>
          <details className="no-print" style={{ marginTop: 14, fontSize: 14, color: C.sub, lineHeight: 1.6 }}>
            <summary style={{ cursor: "pointer", color: C.goldInk, fontWeight: 600, fontSize: 13.5 }}>Future vs. today’s dollars: what’s the difference?</summary>
            <p style={{ margin: "10px 0 0", maxWidth: 760 }}>Retirement spans decades, so a figure in 2060 is hard to judge. “Today’s $” is only a lens over the same plan: it divides each future amount back by inflation so you can read everything in today’s purchasing power. Your underlying plan (savings rate, taxes, and chance of lasting) doesn’t change between views.</p>
          </details>
        </section>
  );
}
