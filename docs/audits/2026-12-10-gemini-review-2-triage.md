# Triage of the second Gemini review (docs/audits/2026-12-10-gemini-review-2.md)

Every finding was reproduced (or read against the exact lines) before any change. "Reproduced" means I ran it and saw the
reported numbers. Each fix has a test; where a test guards it, I broke the code in a copy to confirm the test fails.

| # | Finding | Verdict | Fix / test |
|---|---|---|---|
| H1 | IRMAA after a death tested joint MAGI against single thresholds | **Reproduced** ($2,989 charged at t=3, expected $0) | Lookback uses the filing status of the year it looks back to (`row.joint`). `crosscheck`: "IRMAA after a death uses the filing status…" |
| H2 | Monte Carlo and solvers ignored deaths in the return regime; earliest-retirement answer after death | **Reproduced** (median −30.6%; solver said 56 for someone who dies at 55) | `growth` can be a function `(t, retired)`, so `monteCarlo`/`successRate` follow `simulate`'s regime; a person who dies before retiring never counts as the first retiree; `earliestForOdds` stops at the death age. Tests: zero-volatility parity (stressed and ordinary couple), earliest ≤ death age |
| H3 | Live UI allowed a death age before the person's age (link would load differently) | **Reproduced** by reading `setP`, the Seg handler and the Field limits; verified in browser | Slider/typed minimum, the Who-dies picker and `setP` all clamp. RTL test (fails if the clamps are removed) |
| M4 | `needsKey` collision (`undefined` vs `null`) left an unreachable lock stuck | **Reproduced** in the browser (lock stayed true) | `needsKey` distinguishes the two. E2E: "unreachable saving clears the lock" |
| M5 | "You's / You retires / You is / You gets / You stops" for unnamed couples; hardcoded "your age" | **Reproduced** (rendered strings) | All six places use `poss`/`youI`/`own`. RTL tests scan the page text in a default couple and an insight-card couple (both fail on the old wording) |
| M6 | Apply raises saving and lowers odds for an on-track taxable saver | **Reproduced** (87% → 85.2% after Apply) | Apply hidden when the plan already reaches 85%. E2E check |
| M7 | Cross-check read `SS.bend`/`wageBase` from the engine | **Reproduced** (2026 bend points passed `npm test`) | Constants typed in the test; reverting them now fails 2 tests |
| M8 | Arrow-key focus lost when the lazy chunk loads slowly | **Reproduced** (focus ended on `BODY` with a 700 ms chunk) | The fallback's picker is ignored when restoring focus. E2E with a delayed chunk |
| M9 | Year-by-year "Saved" shows "—" while a partner still saves | **Reproduced** ($16,200 saved, "—" shown) | Column always shows saving ("—" only when zero). E2E check |
| L10 | $1–$7/mo of "other saving" spilled out of the 401(k) split | **Reproduced** ($3/mo on the default plan) | Under the 401(k) limit it all goes to the 401(k) at the nearest 0.1% of pay. Test |
| L11 | Spouse who dies before claiming passed on unearned delayed credits (124% of PIA) | **Reproduced** ($4,991 vs PIA $4,025) | Survivor gets PIA with no early cut and no unearned credits; the deceased's PIA stops at the death age. Test |
| L12 | React "unique key" warning in the insight list | **Reproduced** (code) | Fragments keyed. RTL test fails on any "unique key" warning |
| L13 | Top nav wraps to a second row at 390 px with a fine pointer | **Reproduced** (77 px → 38 px) | `nav.tapnav` gap 12 px at ≤600 px. E2E check |
| T506 | Odds chart aria-label contradicted the survivor test | Confirmed (code) | Uses the same "through the plan (… dies at …)" wording |
| T813 | "7% / 5% return" shown when everyone is already retired | Confirmed (code) | Shows "5% return" when all retired, otherwise "7% before / 5% after retirement" |
| T1196 | Table/hero don't say healthcare includes IRMAA | Confirmed | Added to the fine print under the chart (the Healthcare panel and About already said it) |
| SW | `CACHE` not bumped | Defensive | `fundly-v3` |
| C1, C2, C5, C6 | College and shell mutation survivors | **Reproduced** (C1 Today's $ deflator, C2 aid, C5 lifetime-tax loop, C6 hash-paste) | New tests pinned to hand-computed numbers (goal net of aid, FV and its deflated value, Ohio lifetime benefit); C6 covered by the shell e2e. Each mutation now fails a test |
| Stale comments | Two leftover "both-goals" comments | Confirmed | Removed |

## Not changed (judgement calls, listed so nothing is silently dropped)
- **Mobile first screen** (hero below the fold at 390 px): confirmed in a screenshot. Fixing it properly means restructuring the header
  and the Today's $/Future $ block for both planners, which changes the college default layout; not done without your say.
- **Repeated basis and privacy notes:** Gemini itself called them acceptable; kept.
- **8% default college return:** your call (unchanged).
- **Analytics beacon and URL hashes, print pagination on other browsers, live Cloudflare behaviour:** cannot be verified from here.

## Verified independently while triaging
- The Uniform Lifetime Table in `retireEngine.js` matches the published divisors for every age 72–120 (checked against the IRS table as reproduced by several sources).
