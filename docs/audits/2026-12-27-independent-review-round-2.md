# Independent review, round 2 (2026-12-27)

Range `dde6e30..HEAD` (round-1 fixes, chart unification, goal-line labels, scrubbing footer, button spacing). Reviewer: fresh headless Claude Code session (Codex was out of usage until 2027-01-11). Read-only, code only; nothing run. Same isolation caveat as round 1: it loaded `CLAUDE.md` and a git status snapshot, so it is a same-family reviewer. It reported no problems in the scrubbed footer maths, the pay-based spending presets, or print, CSV and share.

| # | Finding | Verdict | What happened |
|---|---|---|---|
| 1 | Three or more close college goal lines print their names on the same spot | Confirmed, Low, introduced | Fixed (names step down by rank among close goals) |
| 2 | An older child's Growth band can go unnamed (one label hides the legend that names both) | Confirmed, Low, introduced | Fixed (legend returns unless both bands are labelled) |
| 3 | Rule-of-55 amount can rise to a figure nobody typed (lower pre-tax below it, then raise it) | Confirmed, Low, introduced | **Accepted limit, not fixed.** Needs three edits in a specific order and the penalty difference is small. The suggested fix (trim on blur) would bring back round-1 #6 (typing a pre-tax figure digit by digit trims the eligible amount). Revisit if a tester reports a wrong penalty. |
| 4 | After an in-page link, a reload shows the example and overwrites the remembered plan | Confirmed in a real browser (age 47 became 40), pre-existing, Medium | Fixed (in-page links scroll without touching history) |
| 5 | Back after an in-page link undoes edits made since the tap (or shows the example) | Confirmed in a real browser (52 became 47), pre-existing | Fixed (same change as #4) |

Tests: `Shell.test.jsx` (link click leaves URL and history alone; fails without the fix) and `shell.e2e.mjs` (types a value, clicks "How it works" in both planners, asserts no history entry, hash intact, focus on the target, reload keeps the value).
