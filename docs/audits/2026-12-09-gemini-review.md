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

## Round 2–4 (retirement planner and shared UI)

| Item | Verdict | Action |
| --- | --- | --- |
| Full bar under a "Borderline" verdict | Real | Bar is now the market odds with an 85% tick; steady-return support shown as text |
| First-year tax hides the later jump | Real ($2,424 → ~$9,400) | Hero/panel show average tax when well above year one; Taxes chart marks the first jump and explains why |
| College and retirement siloed | Real | Tried a combined monthly total in the goal picker, then removed it at the owner's request (it only summed two numbers and couldn't say whether the total was affordable). Revisit with a budget field |
| Sticky bar covers the sidebar | Real | Sidebar offsets below the bar |
| Hero too dense | Partly | Fine print moved under the chart |
| Unify default dollar basis | Not adopted: college goals are real future bills; retirement spans decades | Shortened the basis note instead |
| One-click levers | Real | Apply buttons in "What would it take" |
| Uneven age ticks | Real | Round decades (5s on short spans) plus ends |
| Low-affordance chevrons | Real | 16px chevron icon in both planners |
| "Tax-smart" costs the most in the default plan | Real (verified: $281.5k vs $273.4k conv vs $250.0k prop); filling to 12% instead is still worse than proportional | Renamed "Pre-tax first (to 22%)"; copy points to the "lowest tax" badge |
| Year-by-year table buried | Real | Retirement-years/All toggle (retirement first) and a scroll fade |
| SS timing lacks current-row indicator | Real | "✓ current" row and "Use" buttons; inline note on why the earliest start is later than 62 |
| Dark-mode radio ring invisible | Real | Ring uses the sub-text token (≥ 3:1) |
| Dark-mode taxable band faint | Real | Stronger stroke/fill in dark |
| Sidebar can't scroll | Retirement already scrolled; college didn't, and the new offset needed accounting | Shared rule in `baseCss`, border-box, below the bar |
| Privacy copy understates share links | Real | Says the link carries the whole plan |
| 18% vs 10% confusion | Real | Hero splits "you + employer match"; lever says "(401(k) only)" |
| Fidelity 45% misframed | Real (Fidelity: savings replace ~45% of pre-tax, pre-retirement pay) | Checkpoint renamed "Savings replace", measured against pre-retirement pay, pensions included |
| Baseline/compare | Real (P3) | "Pin this plan as a baseline" with deltas (value, odds, supported spending); no ghost line |

## Independent review of the retirement changes (fresh read-only session, 49c0cac)

No High. Fixed all 3 Medium and 8 Low:
- Couples: the SS "current" row now requires every deciding person to match.
- Apply buttons are hidden while answers are re-solving (no stale apply).
- Year-by-year table no longer jumps to the top on every edit; the fade re-measures when the rows change.
- Average tax and the tax-jump note use only years when everyone is retired.
- Tax-jump cause checks RMDs first.
- Retirement-age Apply is never offered at today's age; 401(k) Apply only up to the 40% field max.
- The SS "earliest start" note only appears when the reason really is the retirement age.
- The both-goals line is hidden when either plan saves $0/mo.
- Pinning is disabled while the odds are stale, and the pinned spending keeps its own year's dollars.
- The odds bar reads "checking" to screen readers while loading.
- Re-review of db02762: one Low (SS note shown for fixed claim-age steps, not working) and one pre-existing nit (no "current" row after merged rows). Both fixed: rows carry their nominal start; single-person "current" matches the actual start. Browser-verified for retired-at-65, working-to-69 and retire-66/claim-65 cases.
- Final narrow review of 32cb820: the note's condition missed retire-at-65/67 and could name the wrong earliest start; rows weren't ordered; couples could lose the current row. Rebuilt: rows sorted by start, note from all scenarios, merged rows keep the one matching the plan (the plan's own claim age first), current = all benefit starts match. Verified in 7 browser cases.
- Last review (d7b32c0): no correctness bugs; one Low (no note when retiring after 70) and wording nits fixed (note uses min(70, retAge); 'claiming before 67 starts benefits at X'). Verified in 8 browser cases. Review loop closed.
