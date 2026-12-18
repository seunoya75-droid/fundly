import { C, F, SectionLabel, Step } from "../../ui.jsx";

export function HowItWorks({  }) {
  return (
    <section id="how" aria-label="How it works" className="u-college-sections-HowItWorks-1">
          <SectionLabel color={C.goldInk}>How it works</SectionLabel>
          <h2 className="u-college-sections-HowItWorks-2">One plan, a goal for each child.</h2>
          <div className="u-college-sections-HowItWorks-3">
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
          <details className="no-print u-college-sections-HowItWorks-4" >
            <summary className="u-college-sections-HowItWorks-5">Future vs. today’s dollars: what’s the difference?</summary>
            <p className="u-college-sections-HowItWorks-6">A $200k balance in 18 years
              buys far less than $200k today. “Today’s $” is a lens over the same plan: it discounts future
              balances, goals, and future monthly deposits back by inflation so every figure reflects today’s
              purchasing power. Your monthly deposit and funding % don’t change. Only the dollar amounts shrink to match today’s prices.</p>
          </details>
        </section>
  );
}
