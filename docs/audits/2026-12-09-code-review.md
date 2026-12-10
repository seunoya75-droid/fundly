# Code review — retirement planner (2026-12-09)

Skill: `code-review` (phuryn/product-engineering @9026672), dimensions = correctness, security.
Scope: `origin/main..retirement-planner` (engine, worker, UI shell, retirement UI, print, config).
Baseline: `main` at `2811950`. Reviewer: the builder session (Claude Opus 5.5) — **not independent**; see the
release record for the independent-review gap.

## Findings

**[Medium] [Correctness] Market odds hang forever when the module worker can't load — fixed**
- Expectation: odds and solver answers always arrive (the worker is an optimisation; `computeOdds` exists as a fallback).
- Trigger: a browser where `new Worker(url, {type: "module"})` fires `error` instead of throwing (e.g. Firefox before 114).
- Defect: the fallback only ran when the constructor threw; no `onerror` handler, so no result ever came back.
- Evidence: `src/Retirement.jsx` odds effect (worker setup) ↔ `src/oddsWorker.js` (only answers on success).
- Impact: verdict stuck on "Lasts at a steady return… Checking how it holds up" with a green ✓; solver panel never fills.
- Refutation checked: no other path computes odds; `mcStale` never clears.
- Remedy: `onerror` terminates the worker, switches the visit to in-place computing, answers the current request.
- Verification: Playwright with a failing `Worker` stub — before: "still checking: true"; after: "Borderline… 79%".

**[Low] [Correctness] "Still working" can't apply to someone aged 80 or more** — retirement age is capped at 80
in both the UI and `sanitizePlan`, so the switch leaves them retired. Consistent on both sides; backlog.

**[Low] [Correctness] Collecting Social Security while still working ignores the earnings test** — a claim age at
or below today's age is paid in full even before full retirement age while working. Documented model limit; backlog.

**[Low] [Correctness] Brief stale lock value after an edit** — with the 401(k) lock on, the projection uses the
last solved deferral until the worker answers (~0.3–2 s); the UI marks it "updating…". Accepted.

## Unresolved (essential facts not visible from the code)

- **First production deploy reads `wrangler.jsonc`.** `main` has no Wrangler config today; this branch adds one
  (`name: "fundly"`, assets `./dist`, `previews: {}`). Whether the dashboard holds settings the file now
  overrides (custom domain routes for fundlysavings.com, not-found handling) can't be seen from the repo. Check the
  Worker's Settings → Domains & Routes before promoting, and verify the live site after (release record).

## Coverage

- Correctness: examined (engine ↔ UI ↔ worker agreements, URL hash ↔ sanitizer ↔ goal switching, lock/retired
  state, print/CSV models) — 1 supported Medium (fixed), 3 Low.
- Security: examined (see `2026-12-09-security.md`) — no supported findings above Low.
- Well built: one sanitizer on every load path; solver and displayed odds share the same seeded paths (tested);
  engine is pure and covered by `npm test`.
- Limits: static review plus targeted browser runs; not a fresh reviewer.

## Independent review, round 1 (fresh read-only Claude session; headless CLI unavailable — not signed in)

Reviewer read the whole range, diffed College against `main` (clean), ran `npm test` (28/28). Nine findings,
triaged by the builder against the code:

| # | Finding | Triage | Action |
| --- | --- | --- | --- |
| 1 | Goal switch loses a typed plan after any nav anchor (#about, #controls) overwrote the hash | Real, common (the mobile "Adjust" CTA is an anchor) | Fixed: planners report their hash via `onPlanHash`; verified in browser |
| 2 | Typed "check now" changes when "Started at" moves | Real, wrong income | Fixed: check held constant; verified |
| 3 | Lazy retirement chunk failure blanks the page | Real after a deploy for long-lived tabs | Fixed: `ChunkBoundary` with Reload; verified (service workers blocked) |
| 4 | First production deploy reads `wrangler.jsonc`; domain not stated in file | Unresolved, owner check | Kept as release precondition; CLAUDE.md stack lines corrected. `previews: {}` is required by `wrangler preview` (build log), not an error |
| 5 | Senior deduction phased out once for a couple instead of per person | Real, tax understated up to ~$1.4k/yr for 65+ couples at $150–250k | Fixed + regression tests (fail on old engine) |
| 6 | Spousal excess added on top of a typed total check | Real, income overstated | Fixed: typed check is the whole benefit; test |
| 7 | Claim-timing tip computed from claim age, not actual start age | Real, overstated gain (77% vs ~24%) | Fixed: uses `ssStart` |
| 8 | No-Worker fallback computes on the main thread (~0.2–2 s per settled edit) | Low: needs a browser without module workers (Firefox < 114) | Accepted, documented limit |
| 9 | Timelines over 90 years read past the random draws | Low: needs a hand-made link (age 18, plan age 110); odds shift < 1 point | Fixed (`Z_YEARS = 100`); test guards finiteness only |

## Independent review, round 2 (new fresh read-only session, scoped to 2ce133d)

No High or Medium findings; all seven round-1 fixes confirmed correct. Six Low items:
1. Back/forward to a bare `#retirement`/`#college` let the mounting planner overwrite the remembered plan → fixed (hashchange restores the saved hash first); verified in browser.
2. Rescaled typed check could exceed `sanitizePlan`'s 12,000 cap → fixed (capped).
3. ChunkBoundary called every crash "site updated" → fixed: chunk-load errors keep that message, other crashes offer Reload or "Start a fresh plan".
4. Rescale uses own-benefit factor on a total that may include a spousal part → accepted (small drift; typed check is documented as the total).
5. Claim tip and the Social Security timing panel could pick different people → fixed (panel uses the tip's rule).
6. Malformed `sessionStorage["fundly-hashes"]` could crash → fixed (object guard); verified.

## Independent review, round 3 (new fresh read-only session, scoped to 3e9fb60)

All five round-2 fixes confirmed correct, nothing introduced. Three Low gaps on adjacent paths, all fixed and browser-verified:
1. Typing the check directly could still exceed the 12,000 cap → capped.
2. A full page load of a bare `#retirement`/`#college` (Back without page cache) dropped the remembered plan → restored on load; "Start a fresh plan" clears the remembered retirement hash first.
3. Remembered hashes are now accepted only as `#p=`/`#r=` strings.

## Independent review, round 4 (new fresh read-only session, scoped to a4a356d)

No findings introduced. Two pre-existing Lows: (1) the "benefit at 67" box wrote uncapped values → capped at 12,000 (one line); (2) reloading after a nav anchor (#about, #controls) starts from the default plan → accepted: same on production `main` for college; fixing it would change college behaviour and anchor scrolling.

## Independent review, round 5 (scoped to 67ddc44)

Cap confirmed correct; nothing introduced. One accepted Low: a focused currency box shows the typed digits until blur (shared `CurrencyInput`, also used by College; changing it would touch college behaviour). Review loop closed: no open High/Medium findings.
