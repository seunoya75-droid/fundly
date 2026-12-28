# Independent review, rounds 4 to 7 (2026-12-27)

Reviewer: fresh headless Claude Code session in a clean worktree, read-only, code only. Same family as the builder, and it could read earlier audit notes, so not blind.

- **Rounds 4 and 5** did not run (API credit too low; Codex out of usage). Not clean rounds.
- **Round 6** (`main..691a7c2`, Pro subscription): nothing blocking, 3 introduced Lows. Fixed: the shared assumptions row's margin reset lost to later styles (retirement chart sat 12px low); the state tax link vanished when a goal was cleared. "Edit" moved beside the return it opens.
- **Round 7** (`691a7c2..8b35317`): **clean.** No introduced finding above Low; nothing changed in code after it.

## Recorded, not fixed (all but #1 are older than this range and already live)

| # | Finding | Level | Checked | Revisit |
|---|---|---|---|---|
| 1 | `CLAUDE.md` omits that the state tax link shows alone when no goal is set | Low | Yes | Next docs edit |
| 2 | "all goals reached" compares summed balances with summed goals, so it can show while one child is far short (`College.jsx:310-311`). The child cards still show the shortfall | Medium | Code | Next batch, first |
| 3 | A custom goal is labelled "sticker" or "after aid" (hero and PDF) | Medium | Code | Next batch |
| 4 | A $0 custom goal reverts to the estimate on reload (`collegeMath.js:186`) | Low | Code | Next college change |
| 5 | A cleared goal on a locked child leaves Monthly contribution disabled with no switch | Low | Not checked | Next college change |
| 6 | The combined % counts the balance of a child whose goal was cleared | Low | Code | With #2 |
| 7 | Safari may refuse rapid `replaceState`, leaving an older plan in the URL | Unknown | Not reproduced | Try on an iPhone |
