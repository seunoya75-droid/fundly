# Independent review, rounds 8 to 15 (2026-12-27 and 28)

Reviewer: fresh headless Claude Code session in a clean worktree, read-only, code only, on the Pro subscription. Same family as the builder, and it could read earlier audit notes, so not blind. Browser limits on address changes are from the reviewer's knowledge and were not reproduced.

| Round | Under review | Outcome |
|---|---|---|
| 8 | goal wording (`5859e68`) | 9 findings; 3 introduced misleading claims. Fixed in `b41e45f` and `9d9fead` |
| 9 | `5859e68..9d9fead` | 10 findings (PDF printed two percentages, logo stopped going home from guide pages). Fixed in `6c67eee` |
| 10 | `9d9fead..6c67eee` | 6 findings, returned after `6c67eee` had shipped. Fixed in `ecc5c61` and `65ecaa4` |
| 11 | `6c67eee..65ecaa4` | 8 findings, mostly the address retry. Fixed in `073f120` |
| 12 | `65ecaa4..073f120` | 4 findings and 3 cosmetic. Fixed in `d8c5b05` |
| 13 | `073f120..d8c5b05` | 6 findings. Three fixed in `e40db4b` and kept; #3 and #4 reverted after round 14; #5 recorded below |
| 14 | `d8c5b05..e40db4b` | 7 findings, 3 introduced by the fixes for round 13 #3 and #4. Those two fixes were removed |
| 15 | the removal (`26468c4`) | Nothing introduced blocks. Shipped before it returned. New items recorded below |

The "recorded, not fixed" items of rounds 4 to 7 (#2 to #7) are all fixed in this series.

## Recorded, not fixed

Most navigation items below share one cause: the tab remembers one plan per planner and overwrites it with whatever a planner loads, before any edit. The two `#` address items also come from an address with no plan not saying which planner or plan to open. Patching single paths drew new findings in rounds 12 to 14, so fix it as one change.

| Finding | Level | Revisit |
|---|---|---|
| Comparing two state guide pages in one tab replaces the typed college plan with the second state's sample (round 14 #7) | Medium | Next navigation change, first |
| Reloading a plain `/` can open the planner last used in another tab and drop this tab's plan for the first (round 14 #6) | Medium | Same change |
| Viewing a shared plan replaces the remembered plan (round 14 #4). If both planners were used, Back and Forward no longer hold the visitor's own plan (round 15 #6) | Medium | Same change |
| Back to a plain `/` can show sample numbers for a plan opened from a link (round 13 #3) | Low | Same change |
| Opening `/#how` by address, then reloading, shows sample numbers (round 13 #4, round 14 #1) | Low | Same change |
| Opening someone else's link in the same tab replaces that planner's remembered plan (round 13 #5). Back does not always hold the old one (round 15 #6) | Medium | Same change |
| Children removed with the count buttons are forgotten on reload or planner switch (round 9 #4) | Low | Next college change |
| Back after an in-page link can leave the site | Low | Next navigation change |
| The logo on `/529-tax-deduction/` pages replaces a typed plan with the sample (round 15 #7) | Medium | Same change |
| A partner's details are forgotten after "Just me" then a reload or planner switch (round 15 #3) | Low | With the removed-children item |
| A damaged share link shows sample numbers under "Shared plan." (round 15 #4) | Low | Next share-link change |
| Retirement PDF and CSV print one state tax rate where brackets were used (round 15 #5) | Low | Next export change |
| A typed 2.7% California rate is read as an old preset after a reload (round 15 #2) | Low | Next data refresh |

## Analytics check

2026-12-28: passed on the live site. The claim on `/legal/` that the plan is not sent to analytics holds (result in `docs/release/ship-checklist.md`).

## Round 16 (`26468c4..15e7192`, shipped before the review returned)

Two introduced plan losses (#5 logo on a guide address, #9 on-screen plan lost on reload) and the privacy wording (#2) were fixed afterwards. That fix has not been reviewed. Navigation items above marked "Same change" are addressed by `15e7192` unless listed here.

| Recorded, not fixed | Level | Revisit |
|---|---|---|
| #1 A lock the app releases by itself counts as an edit | Low | Next retirement change |
| #3 Back can stay on a pasted link's plan when nothing was remembered before | Low | Next navigation change |
| #4 A page restored from browser memory can write older stored plans (not reproduced) | Low | Next navigation change |
| #6 Reset on a guide or shared plan can clear the visitor's stored plan | Low | Next navigation change |
| #7 After a guide or shared page, no control leads back to the typed plan | Low | If a visitor reports it |
| #8 Toggling Today's $ on a default sample counts as an edit | Low | Next navigation change |
| #10 Typing on a second state guide replaces the first guide's plan | Medium | With carrying numbers between state guides |

## Round 17 (15e7192..8fc3f4a)

Verdict: the round 16 fix should not have shipped. Findings 1, 2, 3, 4 (round 16's #8, wrongly rated Low) and 5 were
reproduced in a real browser: a typed plan replaced by a guide's sample or an older plan.

Fixed together by dropping the second remembered copy: one saved plan per planner, written only when the visitor
changes it. This also covers the recorded items #1 (lock release counted as an edit), #6 (Reset on a guide clearing the
saved plan), #7 (no way back to the typed plan) and #8. #10 (typing on a second state guide replaces the first
guide's numbers) stays: that is a real edit. Known trade-off: after Back to an older plan, the logo opens the newest
saved one. This change had not been independently reviewed when it shipped.

## Round 18 (8fc3f4a..6ca64e0)

All nine findings addressed: the test timeout (1), a self-released lock (2), a home page restored by Back (3), a
bookmarked guide address (4), the dollar view on a shared plan (5), a Back entry before the saved plan replaces
another (6), Reset then Undo (7), plans nobody typed being saved (8), retirement Reset after a reload (9). Added a
random-journey test of the rule; it found one more case the review missed (Reset then Undo on a shared plan after
resetting your own), fixed too.

## Round 19 (6ca64e0..5dc59ee)

Fixed before release: a tab the browser closed and brought back did not keep its plan (5); Reset did not hold on a
plan saved by the previous version in a tab left open (4).

Recorded, not fixed (older than this change, each needs an uncommon sequence):
- switching calculators before the retirement planner has loaded can drop a plan that was never saved (1);
- a lock the planner releases by itself on a shared link removes the shared banner (2);
- editing a second state guide replaces the first guide's plan with no way back (3).

## Round 20 (0da121a..66b7693, retirement Savings legend)

Nothing blocking. Recorded, not fixed:
- Windows high-contrast mode hides every legend swatch (`forced-color-adjust: none` on `.u-ui-41` and `.chart-tip-swatch`); Low.
- Two stale comments about band labels (`college/sections/ResultCard.jsx`, `ui.jsx`); the CLAUDE.md contradiction is fixed.
- Older: on Income, Taxes and Good vs. bad markets, a screen reader hears the last age with the amount at retirement (`Retirement.jsx` scrub default); Medium, fix next.
- Older, not checked by hand: Undo after Apply also reverts later edits to the same fields; the Income summary names the wrong year for early retirees.

## Rounds 21 to 23 (input-discovery tips and the combined-total note)

Round 21 (8 findings acted on) and round 22 (link targets, saving rows for retired and locked savers) were fixed before release. Round 23, on `869e94b`, found nothing serious. Accepted as Low, to fix in the next batch:

- The tip's close button is about 25px wide on touch: `.ret-nudge-x{min-width:24px}` beats the 44px rule. Put it under `(pointer: fine)` and have the touch check edit a value first (introduced in round 23's commit).
- On phones a second-line tip link overlaps the lower half of a first-line one.
- "spending" puts the caret in a filled field without selecting it.
- Couples: "monthly saving" and "Social Security" drop off once either partner's values change.
- "Compare" scrolls to the strategy panel without moving focus.

**Time-bound (older code):** from 00:00 UTC on 1 January 2027 the out-of-date note sits outside a landmark, so the axe check in CI fails on state pages. Refresh the state tables and move the note inside a landmark.
