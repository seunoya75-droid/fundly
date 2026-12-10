# Release record — retirement planner (go/no-go)

Skill: `release-gate`. Fundly mapping: product branch = `retirement-planner` (Cloudflare Preview:
https://retirement-planner-fundly.seunoya75.workers.dev), production = `main` (fast-forward only, after the
owner's "ship it" in chat; the push asks through `.claude/hooks/guard_one_way_doors.py`).

## Gate (run by the builder session on the branch tip)

| Check | Result |
| --- | --- |
| `npm run build` | exit 0 |
| `npm test` (28 engine tests) | 28 pass, exit 0; the regression tests fail on the pre-fix engine as required |
| Browser flows (Playwright): lock → 85%, retired switch, goal round trip, worker failure fallback | pass, no console errors |
| Accessibility (axe): retirement light/dark/mobile, college light/dark | 0 violations |
| College regression: screenshot diff vs `main` (5 scenarios, picker hidden) | 0 changed pixels |
| Print: one Letter page (single, long-name couple, retired couple) | pass |
| CSV: BOM, CRLF, formula guard | pass |
| Static audits: security, performance, legal (`docs/audits/2026-12-09-*.md`) | none above Low |
| Code review (`docs/audits/2026-12-09-code-review.md`) | 1 Medium fixed, 3 Low, 1 unresolved (below) |

## Not run

- **Independent review (required by `release-gate` before a deploying push).** No reviewer CLI (Codex, Grok) is
  installed in this sandbox, and the code review above was done by the session that built the change, so it does
  not count. Per the skill: no eligible fresh reviewer → stop the release. Ways to clear it: run
  `/independent-review` from a machine with Codex or Grok installed, or approve a fresh, read-only Claude session
  as the reviewer.
- Real-browser coverage beyond Chromium (Safari/Firefox) — not available in the sandbox.

## Preconditions for promotion

1. Independent review round with no introduced finding above Low.
2. Owner check of the `fundly` Worker's Settings → Domains & Routes: `wrangler.jsonc` governs the first production
   deploy from `main`. Confirm fundlysavings.com stays attached.
3. Owner's go in chat ("ship it").
4. After promotion: prove the new build serves — the live page title reads "Fundly — College & Retirement Savings
   Planner" (added) and `#retirement` opens the planner; the old title "College Fund Growth Visualizer" is gone
   (removed).

## Decision

**NO-GO today** — only because of the missing independent review and the unchecked domain settings. Everything
the builder can verify passed.

## Update: independent review completed

Five rounds by fresh read-only reviewer sessions (no builder context): round 1 on the full range (9 findings, 7 fixed, 1 owner check, 1 accepted),
rounds 2–5 each on the previous fix commit until no High/Medium remained. Details in `docs/audits/2026-12-09-code-review.md`.
Gate re-run after the last fix: 32/32 unit tests, build OK, axe 0 violations (retirement light/dark/mobile, college light/dark),
college screenshots pixel-identical to `main` (5 scenarios), couple print report one Letter page, no console errors.

**Verdict: GO pending owner** — two items only the owner can do:
1. Confirm in the Cloudflare dashboard that the `fundly` Worker serves fundlysavings.com (first production deploy that reads `wrangler.jsonc`).
2. Say "ship it" (CLAUDE.md: never push or merge to `main` without explicit approval).
