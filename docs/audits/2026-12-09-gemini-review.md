# Gemini review of the college planner: triage (2026-12-09)

An external review (Gemini) of the college planner, apparently written against the old single-file `App.jsx`.
Each item was checked against the current code.

| Item | Verdict | Action |
| --- | --- | --- |
| Negative return breaks chart geometry and y-scale | Real (y-scale from age-18 balance only; stacked negative growth) | `chartPeak` scale; dashed contributions line in loss view; "market loss" hero with a real minus sign. Unit + e2e tests (e2e fails on the old build) |
| Unclamped state tax rate | Real | `clampTaxRate` (0–15%) in the input and in `stateTaxSaving` |
| Share links / print QR drop state tax | Real | `ts`/`tj`/`tr` in the link (only when a state is set; old links and the default URL unchanged); `sanitizeBoot` validates them; panel opens on load |
| Reset leaves stale state | Real | Reset clears focus, scrub, tax fields and drawers |
| % vs totals mismatch in Today's $ (2+ kids) | By design (nominal %, CLAUDE.md) but confusing | One-line note under the bar |
| No growth after 18 undisclosed | Real (disclosure) | Stated in How it works |
| Missing ARIA states, menu keyboard, chart keyboard, live region | Real | `aria-pressed`, `switch`, `aria-expanded`, menu roles + arrows + Escape focus return (both planners), chart as keyboard slider, polite live region |
| Slider thumb jump | Real when dragging down past a step | Range frozen while the slider is in use |
| SW caches unhashed files forever | Real | `/assets/*` cache-first, others stale-while-revalidate; cache v2 |
| Dead code (`Metric`, `ChartTip`, "Already 18") | Real | Removed |
| Single-file monolith, zero tests | Outdated (already split; retirement had 32 tests) — college math untested | `collegeMath.js` + 34 unit tests + 8 UI tests |
| Retirement planner missing | Outdated | — |
| Module-level mutable theme | Not an issue in practice (set once per render before children read it) | Documented |
| Canonical/OG URL vs workers.dev | Not an issue (workers.dev is the preview; canonical is production) | — |
| Default 8% return aggressive | Product decision | Left to the owner |

Mutation check: reverting each fix (reset focus, reset tax, rate clamp, tax in links, chart peak, menu focus,
switch ARIA, minus sign, CSV guard) makes at least one test fail.
