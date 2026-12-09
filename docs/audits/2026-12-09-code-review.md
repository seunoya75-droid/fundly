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
