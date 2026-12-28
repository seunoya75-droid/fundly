# Independent review, round 3 (2026-12-27)

Range `3f66c80^!` (the round 2 fixes; the only commit not on `origin/main`). Reviewer: fresh headless Claude Code session in a clean worktree (`--restricted`, read-only tools). Read code only; nothing run. Same family as the builder, and not blind to earlier findings: it reported seeing a git status snapshot and the round 1 and 2 audit notes.

**Result: clean. No introduced finding above Low, nothing High. No code was changed after the round.**

| # | Finding | Verdict | What happened | Revisit when |
|---|---|---|---|---|
| 1 | `CLAUDE.md` still describes the old legend and goal-label rules; the `onPop` comment in `App.jsx` is partly stale | Confirmed, Low, docs only | Deferred | Next chart or navigation change |
| 2 | "Adjust" and "All inputs" move focus to `aside#controls`, which has no accessible name | Confirmed in code, Low, introduced; not tried with a screen reader | Deferred (fix: `aria-label="Setup"`) | Next accessibility batch |
| 3 | In-page links still scroll smoothly with reduced motion on (`html { scroll-behavior: smooth }` overrides `"auto"`) | Confirmed in a real browser, Low, pre-existing motion | Deferred (fix: pass `"instant"`) | Next accessibility batch |
| 4 | College goal names can overprint: the step-down uses fixed pixels, the closeness test a share of the y-range. Four children aged 4, 5, 6, 8 with Child 1 locked overprints "Child 3 goal" and "Child 4 goal" | Confirmed in a real browser, Low, introduced for some four-child plans | Deferred (fix: lay all names out in one pass in pixels) | Next college chart change |
| 5 | Back after an in-page link now leaves the site | Low, follows from the no-history rule; reasoned, not tried on a device. The plan stays in the URL | Accepted | A tester loses a plan this way |

Also seen in the screenshots, not from the reviewer: on phones the "✓ age" goal-hit markers overprint when several goals are nearly equal (Low, older than this range). Revisit with #4.

Checks on `3f66c80`: lint (excluding the untracked `.claude/` and `.impeccable/` folders), build, `npm test`, `npm run e2e` with installed Chrome, and light, dark and 390px screenshots with no console errors.
