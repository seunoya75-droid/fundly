# Independent review, rounds 8 to 14 (2026-12-27 and 28)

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
| 15 | the removal | PENDING |

The "recorded, not fixed" items of rounds 4 to 7 (#2 to #7) are all fixed in this series.

## Recorded, not fixed

The first six below share one cause: the tab remembers one plan per planner and overwrites it with whatever a planner loads, before any edit. Patching single paths drew new findings in rounds 12 to 14, so fix it as one change.

| Finding | Level | Revisit |
|---|---|---|
| Comparing two state guide pages in one tab replaces the typed college plan with the second state's sample (round 14 #7) | Medium | Next navigation change, first |
| Reloading a plain `/` can open the planner last used in another tab and drop this tab's plan for the first (round 14 #6) | Medium | Same change |
| Viewing a shared plan replaces the remembered plan (round 14 #4) | Low | Same change |
| Back to a plain `/` can show sample numbers for a plan opened from a link (round 13 #3) | Low | Same change |
| Opening `/#how` by address, then reloading, shows sample numbers (round 13 #4, round 14 #1) | Low | Same change |
| Opening someone else's link in the same tab replaces that planner's remembered plan (round 13 #5). Changing it would make switching planners show something other than what was on screen. Back still has the old plan | Low | If a visitor reports it |
| Children removed with the count buttons are forgotten on reload or planner switch (round 9 #4) | Low | Next college change |
| Back after an in-page link can leave the site | Low | Next navigation change |
