# LOG — Fundly (append only)

- 2026-12-09 — Installed agent-harness + ai-shipping from phuryn/product-engineering @9026672 by copying their
  skill folders into `.claude/skills/` (pinned, no auto-update) rather than a plugin marketplace entry, so updates
  are reviewed diffs. Read every script first: plain Python helpers; `independent-review/scripts/review.py` shells
  out to reviewer CLIs (Codex/Grok) only.
- 2026-12-09 — guardrail-hooks: chose a PreToolUse hook over a permission rule because a bare `git push` while
  `main` is checked out can't be recognised by prefix. Added a `.git/HEAD` branch check to the template. Mode
  `ask` (one-way door), `onFailure: block`. Look-alikes covered: `main-fix`, `feature/main`, fetch of main,
  wrangler `--dry-run`/`preview`, heredocs.
- 2026-12-09 — test-harness: moved the sandbox engine tests into `tests/` (`node --test`, no new deps). Proved the
  regressions fail on the pre-fix engine via `ENGINE=<old copy> npm test`.
- 2026-12-09 — code-review found the module-worker failure hang (Medium); fixed with an `onerror` fallback and
  verified with a failing-Worker stub. Ruled out: stale lock value (marked "updating…"), goal-hash restore (same
  sanitizers as share links).
- 2026-12-09 — release-gate: NO-GO pending an independent reviewer (none installed here) and a Cloudflare
  domain-settings check. Not substituting the builder's own review for the independent one.

## 2026-12-09 — independent review loop closed
- Five fresh read-only reviewer rounds (headless CLI not signed in → fresh Plan-agent sessions). Round 1: 9 findings (7 fixed, 1 owner check, 1 accepted). Rounds 2–5 on each fix commit; last round clean of High/Medium.
- Gate re-run: tests 32/32, build, axe, college pixel diff vs main, one-page print.
