# Vendored agent skills

These skill folders are copied from [phuryn/product-engineering](https://github.com/phuryn/product-engineering)
(MIT; `static-audit` also carries its own Apache-2.0 notice). Two packs only:

- **agent-harness:** agent-instructions, flight-deck, guardrail-hooks, handover, retro, windows-agent-shell
- **ai-shipping:** code-review, derive-tests, document-app, independent-review, intended-vs-implemented,
  release-gate, ship-check, shipping-artifacts, static-audit, test-harness

Source commit: `9026672243b85fd064677feac588c1eeb023bf64` (copied 2026-12-09). Pinned on purpose: nothing
updates itself. To update, re-copy the two packs' `skills/` folders from a newer commit, read the diff, and
change the commit above.

Claude Code loads project skills from this folder, so a session opened in this repo can use them by name
(for example `/code-review`, `/release-gate`, `/handover`). Some skills mention skills from packs that are not
installed here (`delegation`, `ui-design`, `environments`, `propose`); treat those references as optional.

Fundly's own rules in `CLAUDE.md` come first wherever they and a skill disagree (for example, Fundly ships by
fast-forwarding `main` after the owner says "ship it"; there is no separate `-prod` branch).
