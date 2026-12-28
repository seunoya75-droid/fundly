# Claude UX review: declutter pass (2026-12-27)

Scope: the live retirement planner at https://fundlysavings.com/ (desktop, dark mode), compared with the source in this repo.
Not checked: mobile (Chrome would not resize to 390px), light mode, the College planner. Nothing has been changed. This is an independent review, to be merged with the Impeccable critique.

## What already works (keep)

- Hero: one big number, one verdict line, a 3-stat strip and the odds bar sit above the chart.
- Gold is reserved for actions and data. Only 5 distinct text colours on the page.
- Body text is 12 to 17px, with one 48px hero number. Nav is one row.
- Only 2 `<details>` are open by default. Page is about 2,500px tall.

## Findings, highest impact first

1. **Repeated "Example plan" strip.** The pill plus "Sample numbers loaded. Edit any input to model your own plan." sits on top of the hero number, and "Educational estimate, not financial or tax advice" repeats under the chart.
   Fix: merge into one smaller line, or keep only the pill and move the sentence to its tooltip.
   Files: `src/retirement/sections/ResultCard.jsx:20-21`, `src/college/sections/ResultCard.jsx:52-53`.

2. **Competing text lines under the hero number.** At 1280px, the "Assuming 7% / 5% ... Edit" row, the basis toggle, the verdict line, the "Why 85%?" caption and the odds bar sit within about 200px. "Why 85%?" is 11.5px, the smallest real text on the page.
   Fix: fold "Why 85%?" into the existing "How to read this" `<details>`.
   Files: `src/Retirement.jsx:774-778` (and `src/College.jsx:456-461`), `src/retirement/sections/ResultCard.jsx`.

3. **Two promos for the same action.** The Social Security tip (with the diamond marker) under the stat strip repeats what the "Social Security timing" panel already says.
   Fix: make it a quiet one-line link, or show it only when the plan is robust.
   File: `src/retirement/sections/ResultCard.jsx:238-241` (insight strip).

4. **Privacy line crowds the buttons.** "Runs locally in your browser · shared links carry your plan" sits under Share plan and Save / Export. About already says this, and the mobile layout already hides it.
   Fix: hide it on desktop too, or move it to the footer.
   Files: `src/retirement/sections/PageHeader.jsx:32`, `src/college/sections/PageHeader.jsx:34`.

5. **Many controls on the first screen.** 68 visible interactive elements at first scroll. Two toggle rows (Just me / Me + partner, Still working / Already retired) plus sliders with typed values.
   Suggestion (optional, lowest priority): reveal "Still working / Already retired" progressively.
   File: `src/retirement/sections/PersonCard.jsx`.

## Smaller items

- The diamond marker is 10px. It is decorative, so low priority.
- `Example plan`, `Show amounts in`, `Assuming` and the header copy are written separately per planner. Sharing them would keep the two pages from drifting.

## Constraints from CLAUDE.md to check before applying anything

- Hero-first, restrained layout is intentional. Selected state stays neutral, and gold is for actions and data.
- Helper text is sparse on purpose. Do not re-add removed hints. "Pin to compare" was removed deliberately.
- Mobile first screen: the hero number must stay above the fold at 390x844.
- Any colour, control or chrome change must pass `npm run e2e` (including `a11y-touch.e2e.mjs`, axe with zero violations in both themes, 44px touch targets).
- Verify in a real browser (light, dark, mobile width, no console errors) before asking to ship.
- Never push or merge to `main` without explicit approval. Use a feature branch.

## How to merge with the Impeccable critique

1. List each Impeccable finding as file path plus change.
2. Bucket every finding: both flagged it (do first), one reviewer only (read the reasoning), conflict (owner decides, `CLAUDE.md` breaks ties).
3. Apply a few at a time, run `npm run e2e`, and check light, dark and 390px screenshots after each batch.
