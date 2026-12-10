# STATUS — Fundly (rewrite in place; true as of 2026-12-09)

## RESUME
- Repo `seunoya75-droid/fundly`. Branches: `retirement-planner` (the release; Cloudflare Preview
  https://retirement-planner-fundly.seunoya75.workers.dev), `agent-skills` (= retirement-planner + vendored
  skills, guard hook, this flight deck). `main` = production, untouched at `2811950`.
- Coordinating session: claude.ai/code session_016Cc2BqJXS9ZPuJ6e3ozrJ6. Resume by reading this file first.

## HELD (finished, waiting on the owner)
- Retirement planner release → NO-GO until the items below clear (`docs/release/2026-12-09-retirement-planner.md`).

## AWAITING owner
- Independent review: run `/independent-review` where Codex or Grok is installed, or approve a fresh read-only
  Claude session as reviewer.
- Check the `fundly` Worker's Domains & Routes in Cloudflare (wrangler.jsonc governs the first `main` deploy).
- Whether to merge `agent-skills` into `retirement-planner` (or ship it separately later).
- "ship it" for the fast-forward of `main`.

## QUEUED (after the go)
1. `git fetch`; fast-forward `main` to the release tip; `npm run gate`; push (the guard hook asks — owner clicks).
2. Verify serving: new page title present, old one gone, `#retirement` opens; then tag.

## DONE
- Retirement planner built; review doc (21 fixes) all Done; worker-failure fallback fixed.
- `npm test` in repo (28 tests); audits and code review recorded in `docs/audits/`.
- Guard hook for pushes to main: 18/18 hook tests pass. Live canary not yet run in a real local session.

## EVIDENCE
- `npm test`: 28/28, exit 0. Old engine (fe63b6e): regression tests fail as required.
- axe: 0 violations ×5 views. College pixel diff vs main: 0 px ×5. Print: 1 page ×3 plans.

## STANDING RULES
- Never push or merge to `main` without the owner's "ship it" in chat (CLAUDE.md; held by the hook for Bash).

## Update 2026-12-09 (late)
- Independent review: done (5 rounds, clean). Release verdict: GO pending owner.
- Waiting on owner: Cloudflare domain check for the `fundly` Worker, then "ship it". Nothing is on `main`.
