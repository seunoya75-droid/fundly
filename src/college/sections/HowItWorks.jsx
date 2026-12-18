import { C, F, SectionLabel, Step } from "../../ui.jsx";

export function HowItWorks({  }) {
  return (
    <section id="how" style={{ marginTop: 64, scrollMarginTop: 20 }}>
          <SectionLabel color={C.goldInk}>How it works</SectionLabel>
          <h2 style={{ fontFamily: F.serif, fontWeight: 600, fontSize: "clamp(24px,3.5vw,34px)", margin: "4px 0 28px", letterSpacing: "-.01em" }}>One plan, a goal for each child.</h2>
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            <Step n="1" color={C.goldInk} title="Set each child up">
              Pick how many children you’re saving for, name them, and enter each one’s age, starting balance (a one-time
              amount already saved), and monthly contribution. Funds grow until age 18, and the goal is the full four-year cost saved by then. Growth during the college years isn’t counted, so it errs on the safe side.
            </Step>
            <Step n="2" color={C.goldInk} title="Choose a college plan">
              Pick a school type once. Each child gets their <em>own</em> goal based on their projected 4-year cost in the
              year they actually start college, so a 4-year-old’s target is higher than a 12-year-old’s. Fine-tune any
              child’s goal individually, then turn on the lock to auto-fill the monthly amount that hits it.
            </Step>
            <Step n="3" color={C.jadeInk} title="Read it in your dollars">
              Switch between <em>Future $</em> (what each balance will say when the child turns 18) and <em>Today’s $</em>{" "}
              (what it’s worth in purchasing power now). The gap above your contributions is growth you never paid in.
            </Step>
          </div>
          <details className="no-print" style={{ marginTop: 14, fontSize: 14, color: C.sub, lineHeight: 1.6 }}>
            <summary style={{ cursor: "pointer", color: C.goldInk, fontWeight: 600, fontSize: 13.5 }}>Future vs. today’s dollars: what’s the difference?</summary>
            <p style={{ margin: "10px 0 0", maxWidth: 760 }}>A $200k balance in 18 years
              buys far less than $200k today. “Today’s $” is a lens over the same plan: it discounts future
              balances, goals, and future monthly deposits back by inflation so every figure reflects today’s
              purchasing power. Your monthly deposit and funding % don’t change. Only the dollar amounts shrink to match today’s prices.</p>
          </details>
        </section>
  );
}
