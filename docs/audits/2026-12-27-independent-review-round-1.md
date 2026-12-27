# Independent review, round 1 (2026-12-27)

Range `2c37cd2..HEAD` (Setup redesign, chart quieting, chip, aria-controls). Reviewer: fresh headless Claude Code session (Codex was out of usage until 2027-01-11). Read-only, code only; nothing run.

**Isolation caveat:** the reviewer reported that its context included `CLAUDE.md`, the agent system prompt, a git status snapshot and a summary of the earlier part of the building session. It is therefore a same-family reviewer that was not fully blind to the build. Treat a clean later round on a different reviewer as stronger evidence.

| # | Finding | Verdict | What happened |
|---|---|---|---|
| 1 | "What you added" panel could stay open with no button | Confirmed, Low | Fixed (panel only opens while the button exists) |
| 2 | Rule-of-55 note stays hidden after a manual fold, then retire age moves to 55 to 59 | Confirmed, Low | Not fixed. Needs a manual fold plus a retire-age change; the row still shows the total. Revisit if testers miss the Rule-of-55 note. |
| 3 | Roth / Pre-tax end labels overprint when savings run out early, no legend | Confirmed, introduced by `dde6e30` | Fixed (legend returns when no band can be labelled inside; end labels only otherwise, stacked 13px apart) |
| 4 | Retired visitors see "% of today's pay" and presets from a salary the plan ignores | Confirmed, pre-existing | Fixed (`workingIncome`) |
| 5 | Focus can land in a field being removed if Tab is pressed within 160ms of folding a row | Confirmed, Low | Not fixed. Needs two actions inside 160ms. Revisit if a keyboard tester reports it (fix: `inert` while closing). |
| 6 | Retyping the pre-tax balance cut the Rule-of-55 amount to the first typed digits | Confirmed, pre-existing | Fixed (no trim on balance typing, field shows the capped value) |
| 7 | In-page links (How it works, Adjust) reset the plan to the example | Confirmed in a real browser, pre-existing, High | Fixed (`onPop` ignores in-page anchors) |
