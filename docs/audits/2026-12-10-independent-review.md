# Independent review, 2026-12-10 (three fresh read-only reviewers, baseline d7b32c0 → fa94535)

Scope: A engine math and solver; B retirement UI, wording and charts (with browser runs); C college planner, app shell,
docs accuracy, constants, and test quality (with mutation checks). No High findings in A or C; B had three High wording/consistency issues.

## Fixed (with tests where the behavior is testable)
- **SS PIA bend points were the 2026 values** ($1,286 / $7,749); now the 2027 ones ($1,340 / $8,077), per SSA's Federal Register notice.
- IRMAA surcharge dollars were not inflated with the brackets that set them (22% low at t=10); now grown by inflation and premiums.
- IRMAA top tier is "$500,000 or more" (single) / "$750,000 or more" (joint); the boundary now matches CMS.
- Saving solver reported "can't get there" when success is not monotone in saving (retired partner drawing); it now scans a coarse grid first.
- 401(k) % in the saving split rounds down so the split never exceeds the stated saving.
- Shared links: only one lock is kept; stress needs a real person and an age not already past.
- "You's saving needed / You retires / Age You dies" for unnamed couples; survivor banner shows both ages; verdict says the survivor test is on.
- What-if row while locked ("locked in" instead of the unlocked amount), 401(k) limit warning uses the shown value, a lock whose answer becomes unreachable is cleared.
- "Tax averages" no longer includes the end-of-plan row; Income tooltip total excludes the unfunded gap.
- Healthcare note and sources: IRMAA now mentioned, CMS 2027 premiums linked.
- College: tax-rate box can be cleared and retyped; credit states show the rate and cap; state notes read as sentences; the insight no longer
  contradicts itself (lump sums, negative returns); "100% there" no longer shows while a goal is unmet.
- App shell: a plan link pasted into a tab already showing that planner now loads; arrow-key goal switching keeps keyboard focus; the service worker never caches an error page as the offline shell.
- Privacy copy no longer says plans are "never stored" (the plan lives in the page link).
- Tests added: NIIT joint threshold, IRMAA growth and top tier, sanitizePlan hardening, non-monotone solver, tax-rate box, COLLEGE_INFL pin.

## Not fixed (listed honestly)
- Chart/legend wording polish (e.g. Income legend vs tooltip names, two similar greys), print caption wording, "Saved pre/Roth/tax" in print.
- Print verdict bar shows steady-return funding while the screen shows odds.
- Scrubbing the college chart with children of different ages reports a combined % that mixes ages.
- Survivor model simplifications (survivor benefit starts at own claim age; pension stops), flat state tax, NIIT on realized gains only.
- Mutation survivors in college tests (Today's $ deflator, aid netting, funding % basis, lifetime tax loop) and no tests for App.jsx goal switching or sw.js.
- Whether the analytics beacon sees the page URL could not be verified.
