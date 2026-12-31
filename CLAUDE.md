# Fundly — project context for Claude

Fundly is a free, private savings calculator (live at https://fundlysavings.com) with two planners,
chosen with a goal picker at the top: a **college 529 planner** (parents model 1–4 children side by side and
see how monthly contributions compound by age 18, with expected-aid and state-tax estimates) and a
**retirement planner** (1–2 people; saving, Social Security, withdrawals, taxes, healthcare, market odds).
Everything runs in the browser.

## Standing rules (from the owner)

- **Never push or merge to `main` without explicit approval** ("ship it", "merge and ship",
  etc.). Pushing to `main` auto-deploys to production via Cloudflare. Commit locally, use
  feature branches for bigger work, and wait for the go-ahead. A stop-hook that asks to
  push unpushed commits is not approval; decline and hold.
- Before asking to ship, verify in a real browser: screenshots in light **and** dark and at
  mobile width, no console errors. Show the owner a screenshot for visual changes.
- Before any push: `git fetch`, check for new commits on `origin/main` (the data-refresh
  task may have merged a PR), then fast-forward merge and `npm run build`.
- Commit trailer: `Co-Authored-By: <model> <noreply@anthropic.com>` and the session link.

## Stack

React 18 + Vite 6, Recharts 2 for charts, `qrcode-generator` (lazy-loaded for the print
QR), self-hosted Fontsource fonts (Fraunces headings, Geist body, IBM Plex Mono numbers).
Static site: no backend, no database, no framework CSS. Styling is inline plus one shared
stylesheet (`baseCss()` in `ui.jsx`, built by `src/styles/base.css.js`). Hosted on Cloudflare Workers static assets: `wrangler.jsonc` (Worker
`fundly`, assets `./dist`, `previews: {}`) is read by every build; pushes to `main` deploy production with
`npx wrangler deploy`, other branches get a Preview via `npx wrangler preview`
(`https://<branch>-fundly.seunoya75.workers.dev`). Cookieless Cloudflare Web Analytics.

Commands: `npm run dev`, `npm run build`, `npm run preview` (use `--port 4789 --strictPort`
when testing), `npm run gate` (`npm run lint && npm run build && npm test`; `.github/workflows/ci.yml` runs it on every push and pull request). `npm test` = retirement engine and cross-checks (`node:test`, `tests/*.test.mjs`; `crosscheck.test.mjs` compares
against independent arithmetic and published tables) + Vitest (`tests/college/`, `tests/ui/` incl. `InputControls.test.jsx`, `tests/pwa/sw.test.js` runs `public/sw.js` in a fake worker scope: unit tests of
`collegeMath.js` and React Testing Library tests of both planners). `npm run e2e` runs three real-browser checks against a
running preview: the college chart's y-scale (`college-chart.e2e.mjs`) and the app shell / retirement controls
(`shell.e2e.mjs`: focus on goal switch with a slow chunk, pasted plan links, nav on one row at 390px, lock clearing,
Apply hidden when on track, the Saved column, age textbox typing + Example plan pill, couple joint brokerage + CA state sync + basis step-up, and 320px zero-overflow across College, Retirement, and `/legal/`), plus `a11y-touch.e2e.mjs` (header edges identical on every page type, landmarks, focus rings, 44px touch targets on a Pixel 7, and axe with zero violations in both themes). Run it after any colour, control or chrome change.

## Layout

- `src/App.jsx` — thin shell: theme state, the **goal picker** (one compact segmented control, College | Retirement,
  a radiogroup of two pills anchored beside `◆ FUNDLY`; the long description is the accessible name), and which planner is mounted. `RetirementPlanner` is `React.lazy` so college
  visitors never download the retirement engine. Goal comes from the URL (`#p=` → college, `#r=` →
  retirement, `#college` / `#retirement` pick a goal only), else `routePreset()` (SEO landing routes), else `localStorage["fundly-goal"]`, else college.
  Switching goals opens the other planner's saved plan (`sessionStorage["fundly-hashes"]`, below),
  so typed inputs survive a round trip.
- `src/ExamplePlanNote.jsx` — the shared Example plan pill (tooltip on desktop, short line on phones) used by both planners.
- `src/ui.jsx` — shared design system: `LIGHT`/`DARK` themes (incl. `jadeTint`, `goldTint`, `roseTint`, `neutralTint`), live-binding `C` (set via `setActiveTheme`),
  `F` fonts (Fraunces `standard.css` subset), formatters (`fmt` writes negatives as "−$"), `Field` (blur/Enter clamping, `justFocused` selection guard, Escape cancel), `CurrencyInput` (comma Backspace/Delete handling), `LockRow`, `ShareMenu` (3-mode copy: Exact / Anonymized / Blank template), `BasisToggle`, `Chevron`, `menuKeys`, `TopNav`,
  `useQr`/`preloadQr`, `encodeB64/decodeB64`, and `baseCss()` (the one shared stylesheet).
- `src/College.jsx` — the 529 planner UI and College Board cost table (`COLLEGE`); imports/re-exports `STATE_TAX` and `BIG` from `src/stateTax.js`. Since the Dec 2026
  review fixes it intentionally differs from the old site (negative-return chart, tax in links, a11y, and
  the corrected college math, so the default plan's figures differ too).
- `src/stateTax.js` — single source of truth for all 50 states + DC: 529 tax rules (`STATE_TAX`, `BIG`, slug helpers) plus retirement state income-tax metadata (`RETIREMENT_STATES`, `retirementStateInfo`, `NO_INCOME_TAX_STATES`, `RETIREMENT_EXEMPT_STATES`, `COMMUNITY_PROPERTY_STATES`, `SS_TAXING_STATES`, and 2026 rates for non-529 taxed states CA/HI/KY/NC), shared by `College.jsx`, `Retirement.jsx`, `retireEngine.js`, `seoRoutes.js`, and `scripts/generate-seo.mjs`.
- `src/seoRoutes.js` + `scripts/generate-seo.mjs` — maps clean SEO paths (`/529-tax-deduction/<state>/` and 4 niche retirement guides) to live planner presets, and runs post-build (`npm run build`) to emit 56 pre-rendered static HTML pages, 6 noindex/no-referrer share & activation entrypoints (`/s/`, `/s/plan/`, `/s/anon/`, `/s/template/`, `/s/qr/`, `/start/from-share/`), and the 58-URL `dist/sitemap.xml` (including `/legal/`).
- `src/collegeMath.js` — pure college math and share-link encoding (`project`, `solveMonthly`, `fourYrFuture`,
  `stateTaxSaving`, `clampTaxRate`, `encodeState`/`parseHash`/`sanitizeBoot`, `csvCell`, `chartPeak`). Unit-tested.
- `src/Retirement.jsx` + `src/RetirementPrint.jsx` — the retirement planner UI and its one-page print report.
- `src/retireRules.js` — tax/SS/RMD/IRMAA/NIIT constants and their functions (re-exported by the engine).
- `src/retireEngine.js` — pure retirement engine (no React): `simulate`, `monteCarlo`,
  solvers (`sustainableSpend`, `savingForOdds`, `earliestForOdds`, `spendForOdds`), `sanitizePlan`, `stripRetirementAnon`, `stripRetirementTemplate`.
- `public/` — manifest, `sw.js` service worker, `_headers` (CSP + security headers + `/s/*` & `/start/from-share/*` `no-referrer`/`noindex`), `legal/index.html` (humanized Terms of Use & Privacy Policy, zero inline scripts / strict CSP clean, linked from all app and SEO footers), `licenses.txt` (OFL-1.1 / MIT third-party notices), icons, `og.png` (link preview, 1200×630),
  `thumbnail.png` (16:9) and `thumbnail-43.png` (4:3) for directory listings,
  `robots.txt` (`dist/sitemap.xml` is generated at build time by `scripts/generate-seo.mjs`).
- `vite.config.js` — Vite build config with `react-vendor` and `charts-vendor` manual chunk splitting.
- `index.html` — meta/OG tags (title/description/`og.png` cover both planners), theme-flash script, service
  worker registration. Cloudflare Web Analytics is auto-injected at the edge for `fundlysavings.com`; do not hardcode a manual beacon token.
- `/mnt/user-data/outputs/CollegeFundVisualizer.jsx` may exist as a synced copy of an old monolithic
  `App.jsx`; it is stale since the split. The repo is the source of truth.

## Key behavior to preserve

- **Model:** one canonical plan, always in nominal (future) dollars: monthly contributions,
  a constant annual return credited monthly, full inflated 4-year cost (`COLLEGE_INFL`, 5%/yr)
  net of expected aid; the "lock to goal" solver is closed-form. Custom goals are stored
  nominal. State-tax benefit uses the nominal contribution amount.
- **Dollar basis:** Future $ vs Today's $ is a pure **display lens** (PR #2): Today's $
  deflates each balance and goal by `(1 + inflation)^(years out)` and discounts each monthly deposit from the month it is made (keeping today's starting balance un-deflated); it never changes the
  plan, so the monthly deposit and funding % are identical in both views. Don't reintroduce
  a separate real-rate projection. The hero number is each child at age 18, so the combined
  total mixes years; the UI says so.
- **Theme:** module-level mutable theme object `C` (LIGHT/DARK). The print report uses
  fixed colors (`P_*`), independent of the theme.
- **State in the URL:** the plan lives in `#p=<base64 JSON>` (keys c/s/r/i/d/a, plus ts/tj/tr — state tax
  code, joint filing, rate override — only when a state is chosen, so plans without one encode as before). New links
  are compact (plain-ASCII JSON → base64); old URI-escaped links must keep decoding. Shared
  rates are clamped on load (return −5…30%, inflation 0…20%).
- **Shared-link sanitizing:** `sanitizeBoot` clamps everything decoded from the hash (age 0–17, money 0–1e9, aid 0–80, names ≤ `NAME_MAX` 24, goal override ≥ 0, where 0 means the goal was cleared). Keep it in the load path.
- **Currency inputs** accept decimals (rounded to whole dollars) via a local `draft` string; don't revert to digit-only parsing.
- **Funding %** (hero and print) is computed on the nominal basis so it is identical in Future $ and Today's $;
  with 2+ children in Today's $ a one-line note says why the totals don't divide to it.
- **Goal wording** (`src/college/goalText.js`): "all goals reached" needs every child to reach their own goal; when only the total covers them the hero keeps the percentage (100%+) and adds "N child(ren) short" (PDF, CSV and the live region say so too). While scrubbing, children with no point at that age make it "goal reached for 1 of 2 children". A child with no goal is left out of both sides of every percentage, and the hero, PDF and CSV say so. Every funded percentage goes through `wholePct` (rounds down). A typed goal is labelled "custom goal" (or "includes a custom goal"), never sticker price or after aid.
- **Chart y-scale** covers every point's balance and contributions (`chartPeak`); with a loss in a single-child
  view, contributions are a dashed line over the balance (no stacked growth band) and the hero says "market loss".
- **College a11y:** segmented buttons use `aria-pressed`; `LockRow` is a `switch`; drawers have `aria-expanded`;
  the `Save / Export` menu (both planners: `Print / Save PDF` and `Download CSV`) is a `menu` with arrow keys and Escape back to the button; the chart is a
  keyboard `slider` over age; plan changes are announced in a polite live region.
- **Selected state is neutral:** pickers, tabs and toggles mark the choice with `neutralTint` + ink + `controlEdge`; gold is for actions and data.
- **Phone order:** `useNarrow()` moves `QuickStart` above Share/Export; static pages (`/legal/`, `404.html`, SEO) follow the theme via `/theme.js`. `/college/` and `/retirement/` redirect (`public/_redirects`).
- **Text colors & controls:** light-mode text uses the AA-contrast `…Ink` tokens (`goldInk`, `jadeInk`, `steelInk`, `roseInk`, `warnInk`, `palInk`); `warn`/`warnInk` stays distinct from brand `gold`/`goldInk` and `rose`/`roseInk`; interactive borders use `controlEdge` (≥3:1 non-text contrast); base accents are for fills/marks only. Re-run axe after color changes.
- **Touch targets:** `.tap`, `.tap-ctrl`, and `.tap-inline` give 44px on `pointer: coarse` (nav uses `.tapnav` to stay on one line); add them to new small links/buttons.
- **Assumption inputs** accept typed values beyond the slider range (slider pins at its
  end) with soft what-if warnings.
- **Mobile first screen (≤600px):** the subtitle, basis note and "Plan your real cost" row are `hide-narrow` (the eyebrow kickers above the headline and "How it works" were removed; both Assuming rows sit on the same line as the Show amounts toggle on desktop (`.basis-assume`, stacked at ≤880px): retirement shows the return rates plus Edit, college the return, Edit (it opens Assumptions, so it sits beside the return), then the plan type, and college's "State tax benefit →" sits beside "Set expected aid" in the hero, `hide-narrow`); the desktop "Runs locally" line under the header buttons was removed (About and the footer carry it); `.m-head/.m-title/.m-banner/.m-basis/.goal-wrap` tighten spacing (all in `baseCss`). The hero number must stay above the fold at 390x844 (`shell.e2e.mjs` checks both planners). Desktop is unchanged.
- **Print/PDF:** a dedicated one-page `PrintReport` (hidden on screen, the screen UI is
  hidden in print). `@page` margin is 0 so browsers don't add their own header/footer;
  spacing comes from `.print-report` padding. The saved filename is set via
  `beforeprint`. Charts inside it use fixed pixel sizes (no ResponsiveContainer).
- **CSV:** RFC-4180 style, CRLF, BOM, `#` metadata lines, formula-injection guard on
  user-typed names, local-date filename.
- **Kid cards:** with more than 2 children they collapse (`display:none`, kept in the DOM
  so print still works).
- **PWA:** `sw.js` has a fetch handler (required for Chrome's `beforeinstallprompt`);
  navigations are network-first (only `/` and `/index.html` refresh the offline root shell cache so SEO sub-routes never overwrite it), hashed `/assets/*` cache-first, other same-origin files
  stale-while-revalidate, cross-origin untouched. Bump `CACHE` when the strategy changes. After a deploy, a first reload may still serve the old page.
- **Accessibility:** every input/slider has an `aria-label`; keep that when adding fields. Scrollable table
  wrappers need `tabIndex={0}` + `role="region"` + `aria-label` (axe `scrollable-region-focusable`).

## Retirement planner — key behavior to preserve

- **Engine model:** one canonical plan in **nominal** dollars, annual steps (entered returns are annual effective
  rates, mid-year contribution timing), pooled pre-tax / Roth / taxable buckets (tracking joint `plan.jointTaxable` and per-person `people[i].taxable` sub-buckets & cost basis separately for IRC §1014 step-up while pooling withdrawals/growth), up
  to 2 people, timeline ends when the younger person reaches the plan age. Tax-year constants are the
  announced **2027** figures (t=0 ↔ 2027) indexed at the plan's inflation. Includes employer contribution modes (`p.matchMode`: `"match"` default capped by actual 401(k) deferral `min(def, matchPct% of pay)` vs `"auto"` non-elective `% of pay`), SS (PIA bend points,
  claim factors, spousal excess, start never before retirement if claiming < 67 — capped at FRA 67 when the earnings test ends), pensions, healthcare,
  RMDs (Uniform Lifetime Table; 73/75 by birth year; figured per person on their own pre-tax balance and age, and taken before other draws; past RMDs a couple’s withdrawal comes from penalty-free money first, shared in proportion, and state tax uses the same split), 10% early-withdrawal penalty (Rule-of-55 approx.; a late spouse's pre-tax money passes to the survivor and stays penalty-free at any age; both `conv` and `smart` avoid pre-tax while `penaltyOn`),
  federal tax with SS taxation + LTCG stacking + senior deduction (through 2028) + the 3.8% NIIT (on realized
  gains, dividends and interest; threshold not indexed), one state % (optionally prefilled from `plan.retState`, which
  also applies that state's retirement exclusion and Social Security rule from `src/stateRetirement.js`; a custom rate
  skips those rules), FICA, Medicare IRMAA (CMS 2027 tiers on income two years
  earlier, per retired person 65+, counted inside healthcare; for someone already retired at the start, years 0 and 1 use that year's own income as the lookback), three withdrawal orders (`conv` / `smart` /
  `prop`, with `smart` solving 22% bracket room via `federalTax`, re-trimmed if gains or Social Security push ordinary income over and drawing `Pfill → X → R → P` so Roth is used before >22% pre-tax). Not modelled (documented in About): LTC, Roth conversions, Traditional IRA workplace-plan MAGI deductibility phase-outs, government-pension rules and most state
  credits. Roth earnings before 59½ are taxed and penalized (`plan.rothBasisPct`, default 50);
  the survivor SS benefit has the 82.5% floor when the late spouse claimed early; qualified dividends (`plan.divYield`, default 1.5, capital-gains rates) and interest
  (`plan.intYield`, default 0.5, ordinary income) from taxable accounts are taxed yearly on the balance that stays invested; a chosen state is taxed with its brackets (single and joint, indexed at inflation) from
  `src/stateBrackets.js` unless the user types a different rate; the effective rate at $60k is only the preset marker.
- **Couples joint & individual brokerage (Option 1+):** In `Just me` mode (`hh=1`), `Taxable (brokerage, savings)` lives in your card. In `Me + partner` mode (`hh=2`), individual cards hold `Pre-tax` and `Roth`, followed by a `C.steel`-accented **`Joint & taxable savings`** card with `Joint brokerage` (`plan.jointTaxable`) up front and a 1-click **`Separate individual brokerages`** disclosure for `Your individual` and `Partner's individual` (`people[i].taxable`). Switching `1 → 2` on untouched defaults moves `$15k+$5k` into `$20k` joint; switching with edited balances preserves them and auto-expands individual brokerages; switching `2 → 1` carries `jointTaxable` into `people[0].taxable` so nothing typed is lost. `stripRetirementTemplate` strips `jointTaxable` to `0`.
- **Surviving-spouse test** (couples, off by default): `plan.stress = { who, age }` + `survivorSpend` (% of couple
  spending, default 75) + `basisStepUp` (`"common"` default: 50% joint, 100% deceased's individual, 0% survivor's individual; `"community"`: 100% across taxable accounts; `"none"`: 0% conservative; applied once at the start of the first widowed year). The person is alive through the year they reach `age`; from the next year the survivor
  keeps the larger SS check (the smaller stops, no spousal top-up; the survivor benefit is claimed once with its reduction locked (`survStart`/`survLock`, `survivorFactor`: 71.5% at 60 → 100% at 67): early from 60 only when the survivor's own check is the bigger one, otherwise at 67; never before a still-working survivor stops, if under 67), healthcare of the deceased stops and so does their pension unless `plan.pensionSurv` (% continuing, 0–100) is set,
  and the household files as single (`jointY`). It is a what-if, not a probability; the hero shows a banner while
  it's on and the print/CSV say so. Controls use the live `plan` (`pn()`), never the deferred `nm()`, because the
  deferred plan can lag a render behind `plan.hh`. The death age can never be before that person's age (`setP`, the
  Who-dies picker and `sanitizePlan` all clamp). A person who dies before their retirement age only worked until then
  (their PIA, and so the survivor's check, stop there) and never counts as the first retiree; one who dies before
  claiming leaves the survivor their PIA with no early-claiming cut and no delayed credits. IRMAA's two-year lookback
  uses the filing status of the year it looks back to (`row.joint`). `earliestForOdds` stops at the death age.
- **`State in retirement` (`plan.retState`):** 100% browser-local 50-state + DC dropdown synced between **Setup → Plan age & state** (`#ret-state`) and **Assumptions → State income tax** (`#assume-state`). Picking a state sets `stateTax` to its effective 2026 rate (which means "use the brackets") (`0%` for the 9 no-income-tax states and 4 retirement-exempt states `IL, IA, MS, PA`), syncs `basisStepUp` (`"community"` for `AZ, CA, ID, LA, NV, NM, TX, WA, WI`, `"common"` otherwise), preserves custom rate slider overrides while keeping the state selected, and shows concise contextual notes (retirement exemptions, Social Security taxation for `CO, CT, MN, MT, NM, RI, UT, VT`, community-property step-up). Kept independent from College's 529 state selector.
- **Lifestyle spending quick-fill chips:** Directly under the `Lifestyle spending per year` slider and its "About $X/mo" line, never folded into a group (when `totalIncome > 0`), three equal-width chips in a 3-column grid, name over amount (`Lean $45k` · `Typical $59k` · `Comfortable $72k`; 50 / 65 / 80% of gross pay, rounded to the nearest $1k; the percentage is in each chip's accessible name) prefill `plan.spend` while leaving exact typing/sliding open. The selected chip follows the neutral-selection rule (ink border + `neutralTint`, same recipe as `Seg`), never jade: green means "on track". A one-line note under the chips ("Healthcare and taxes are added on top.") keeps the spending definition in Setup; the longer wording lives under the chart ("How to read this"). `Plan age & state` holds only plan-to-age and the state.
- **Employer contribution mode (`p.matchMode`):** Inside `More saving options`, `Employer contribution` (`% of pay`) reveals a `Match | Automatic` toggle when `> 0%`, plus a live warning on `401(k) / 403(b) contribution` if `defPct < matchPct` in `Match` mode.
- **Locked saving breakdown:** When `Lock` is active (`lockedOn`), the lock label (`✓ locked at $X/mo · Y% of pay (hits 85% chance)`) shows the `401(k) + other saving` split below the toggle when overflow exists, and the greyed-out `Other saving` input displays the exact arithmetic caption (`$defMo + $otherMo = $total/mo`).
- **Withdrawal strategy cards:** Equal-height flex-column cards in `#strategy` with baseline-pinned `Tax in retirement` & `Left at <planTo>` rows, color-coded bucket draw-order strips (`Taxable → Pre-tax → Roth`, `Pre-tax ≤22% → Taxable → Roth`, `All buckets proportionally`), radio indicators, and a jade `Lowest tax` pill.
- **Example plan pill:** Shown on untouched sample numbers: the default plan, a guide page's preset, and (college) the sample with only a state chosen (`isExampleNumbers`, ignoring the Today's $/Future $ toggle) and hidden on first edit.
- **Legal & disclaimer copy:** All app footers, CSV metadata notes, `/legal/`, and generated SEO pages use humanized (zero em dashes, zero semicolons) educational / non-fiduciary / as-is disclaimers linked to `/legal/`.
- **Market-return regime:** `simulate` accepts `growth` as an array or a function `(t, retired) => multiplier`;
  `monteCarlo` and `successRate` pass the function so a path's returns switch from accumulation to retirement exactly
  when `simulate` does (a zero-volatility run matches `simulate`). Don't go back to a precomputed array keyed on retAge.
- **Dollar basis:** like college, Today's $ is a pure **display lens** (deflate by `(1+infl)^years`); it
  never changes the plan. **Default is Future $** in both planners (owner's choice, Dec 2026); links carry `d` so old ones keep their view. Spending input is always
  today's dollars. Don't add a separate real-rate projection.
- **Market odds + solvers run in a Web Worker** (`src/oddsWorker.js`), 350 ms after inputs settle; a stale run
  is cancelled by terminating the worker. It posts twice: odds first (`partial`), then the solvers. If `Worker`
  is unavailable, `computeOdds` runs in place. All use the same seeded 500 paths, so a solver's answer and the
  displayed odds agree exactly.
- **Solvers target `ODDS_BAR` (85%)**, never break-even: "saving needed" (`savingForOdds`), "earliest
  retirement" (`earliestForOdds`, person 1) and the spending in the insight (`spendForOdds`). Only one
  person's lock at a time. **Saving needed** is a person's own monthly saving (match excluded) in $10 steps,
  split by `splitSaving`: 401(k) first (up to the limit incl. catch-up, at most `MAX_DEFER_PCT` 40% of pay), the
  rest as "other saving" (the sim sends it to an IRA up to its limit, the overflow to taxable). `needs[k]` from
  the worker is `{ monthly, annual, defPct, otherMo, pctPay }`, `null` if even saving all of pay can't get there,
  `undefined` while solving. The lock (`withSaving`) overrides both `defPct` and `otherMo` (both inputs disable);
  the panel's Apply sets both and only shows when the answer is above what the person saves now. `deferralForOdds`
  (401(k) % only) is kept for tests but is no longer used by the UI. Memo keys use `needsKey` (JSON), never
  `needs.join`. The hero's "supports $X/yr" is still the deterministic break-even. Heavy derived
  values use `useDeferredValue(plan)`; iterate the deferred person count (`eff.hh`), never `plan.hh`.
- **Insight priority:** runs out → levers for 85%; fragile (<85%) → what reaches 85%; only a robust plan gets
  "retire earlier" or the claim-timing tip, and the claim tip skips anyone already collecting.
- **Already retired / already collecting:** `retAge <= age` means retired now (`isRetiredNow`); a working person card shows a small outlined "Already retired? →" button (one click switches); once retired it becomes the Still working / Already retired switch, auto-opens `Social Security & pension`, shows a direct `"Know your monthly Social Security check? Enter it instead →"` shortcut under `Final salary`, and hides saving and the lock;
  the hero stat strip switches to a balanced 3-tile retiree summary (`SS & pension` · `From savings` · `Total outflow`), and "at retirement" wording switches to "saved today". A claim age at or below today's age
  means already collecting at that age's factor (`ssStartAge`); manual mode then asks for the check received now.
- **Tax in retirement** (withdrawal-order cards, Taxes panel) counts retired years only, in the shown dollars;
  the "lowest tax" badge compares those same displayed numbers.
- **Insight strip** (inside the hero, below the chance-money-lasts bar once solvers settle) only carries the way out ("To reach an 85% chance, you could save more, retire later or spend less", "stop work as early as…", the
  claim tip) plus a "See options" button. The figures live only in the "What would it take" panel (the PDF still prints them); each Apply there shows an Undo toast. It is hidden while solving or when it would only repeat the hero's verdict.
- **Layout follows college's hero-first rule and its restraint:** the `College | Retirement` segmented switcher sits inline in the top bar beside `◆ FUNDLY` (elevated thumb with crisp dark-mode contrast) and `Share plan` + `Save / Export ▾` align right of the headline so the chart appears above the fold on desktop. The hero is the number, one verdict line, a unified 3-column hairline stat strip (`Stat`: total saving, total outflow, avg tax — or `SS & pension`, `From savings`, `Total outflow` when already retired; subtitles stay visible on mobile), the `Chance money lasts` bar (with `Pin to compare` on the same row) and the inline insight strip (explicitly noting `(excl. match)` when employer match is active). The steady-return "supports $X/yr" and plain-English explanation of bumpy markets + the 85%+ target live in the "How to read this" `<details>` under the chart. Panels are inset-grouped (`PanelGroup`) into three unified cards (`Strengthen your plan` / `Go deeper` — including the couple-only `If one partner dies early` survivor panel / `Inputs and data`) with hairline dividers and one metric per summary; `401(k) / 403(b) contribution` is primary and secondary saving fields (match, Roth share, other saving) sit under "More saving options", and person name inputs / inner cards only appear in couple mode. Basis toggle sub-labels (`with inflation` / `in today's money`) stay visible on mobile. Solver answers live in the
  collapsible "What would it take for an 85% chance" panel (each answer has an Apply button); rules of thumb in a
  "Compare to guidelines" panel that says Above / Near / Below / In range, each with a jade ✓ or an amber ≈ for "worth a look" (direction-aware: less covered by savings is good; no red, no
  "N of M on track": the hero's odds are the only verdict). "Pin to compare" was removed (Dec 2026).
  Tax: the hero adds "tax averages $X/yr" when it is well above year one; the Taxes chart notes the first big
  jump and why. Withdrawal order id `smart` is labelled "Pre-tax first (to 22%)" (not always cheapest; the
  "lowest tax" badge decides). Fine print (lifestyle definition, odds tiers) lives under the chart. The hero follows the Savings
  chart's pointer, like college's scrub. The Good vs. bad markets bands get direct labels (Savings uses a legend); series that are all zero are not drawn.
- **Setup groups fold into summary rows** (`SetupGroup`/`SetupToggle` in `parts.jsx`, `.setup-toggle`, `.nested` for second-level rows; state in `ssOpen`): `Saved so far · $155k`, `Saving from now · $1,250/mo` and `Social Security · $3,177/mo · 67` per person (`ss<i>bal`, `ss<i>sav`, `ss<i>`; a pension adds a small `+ $1,200 pension` line under the summary), `Joint & taxable · $20k` (`joint`, couples) and `Plan age & state · to 95 · CA` (`life`: presets, plan-to-age, state). **`Lifestyle spending per year` and its "About $X/mo" line are never folded**: spending is the input people reach for next. Every group starts folded, including on the untouched example (each row already shows its value, so the first screen fits without inner scroll). Any group stays open once the visitor opens or edits inside it (`onChangeCapture`/`onClickCapture` pin them). In a couple each person is also a row (`You  41 → 67 · $90k/yr`, key `ss<i>card`): you start open, the partner folded. The balances open by default only at retirement age 55 to 59 so the Rule-of-55 note shows. "More saving options" and "Separate individual brokerages" are `nested` rows (sentence case; a long summary wraps to its own line instead of being cut off). A row's accessible name starts with its visible text and the label and summary have a real space between them (axe `label-content-name-mismatch`). Opening and closing a group runs through `Collapse` (height and fade, about 170ms, Web Animations API; instant with `prefers-reduced-motion` and in jsdom), so the first-edit fold glides instead of snapping. In a couple the spending block sits in a titled `Life in retirement` card (a non-interactive `.setup-toggle.static` row). Measured: one person 782px (1280x900, untouched or edited), which fits the pinned panel at 900px tall (at 800px tall with the summary bar showing it scrolls about 24px inside itself); a couple is about 1,139px and flows with the page (below). Tests that reach into a folded group open it first (`openSetup()` from `tests/ui/openSetup.js`).
- **Finding the other inputs (owner request, Dec 2026):** testers missed Setup's folded rows. Top-level rows show "Edit" (no heading above them: it broke the 800px pinned-Setup budget), the phone quick-start ends in a full button, and `src/Nudge.jsx` (rules in `retirement/nudgeRules.js`) puts one quiet line under the chance bar once the numbers are the visitor's: first "Still to check:" naming the groups still partly at example values (retired and locked savers left out of saving), then, by name, a withdrawal order that saves at least $5k and 5% of lifetime tax without leaving less or leaving more of it pre-tax. One prompt at a time, each dismissible (`sessionStorage["fundly-nudge"]`). Keep it one quiet line. College (phones only, `college/nudgeRules.js`): the quick-start button names the rest of Setup, and the line lists untouched children, then college type and aid while a child is still untouched. `src/Nudge.jsx` is shared and must not import an engine.
- **Helper text is sparse:** a field gets a hint line only when the label can't carry it (return before retirement, volatility, state tax, gains share). Don't re-add hints for Inflation or Return in retirement, "plan runs until", or the Roth-vs-IRA destination when other saving is $0.
- **Exports carry the way out:** the retirement PDF shows the insight sentence (`rep.funded.way`, plain text via `nodeText`) under the hero and must still be one page for the long-name couple; the college PDF has a "To hit goal" ($/mo, `need`) column; college CSV metadata lines give funded % and needs/mo per child plus a combined line; the retirement CSV person line names where other saving goes. Saved-balance fields are typed only (`CurrencyInput noSlider`). The dollars explainer is a `<details>` under How it works; the phone "Enter your own numbers" bar is a slim pill.
- **Words:** "lifestyle spending" = the user's target (after tax, excludes healthcare and tax); "total outflow"
  = lifestyle + healthcare + tax. Couples: say whose age a figure uses (`untilTxt`, "{name}'s age").
- **Charts are quiet and shared:** both planners draw one faint horizontal gridline per y tick (`gridProps()` in `ui.jsx`, `C.ink` at 9%, no vertical lines, no axis line) and keep `END_LABEL_MARGIN` (74px) to the right of a plot that prints a line's name at its end, so the plots match. Main data lines are 2px in both (college's secondary Contributed line stays 1.5px); band/line fills top out near 0.25–0.30 (0.20 for single overlapping child curves, 0.28 for the growth band) and fade to 0.07–0.08. Retirement's Savings chart has a legend (Pre-tax, Roth, Taxable as filled squares, because the areas are stacked and a line swatch would read as that line's own value; only the series drawn), like its Income, Taxes and Good vs. bad markets views, and prints no names on the bands (owner's choice, Dec 2026). College's Savings chart still names its bands on the chart and has no legend: it labels a focused child's `Contributed` and `Growth` bands inside the chart. College's legend returns when the chart can't name its bands (a loss view, or either of the focused child's bands is too thin). A dashed goal line names itself at its left end in the child's colour ("Goal", or "Child 1 goal" with several; goal names and the "✓ age" markers are laid out together in pixels by `src/college/chartLabels.js`, so close ones step apart), so neither planner has a legend entry for it. An empty legend row is never rendered. The line under the tabs is a few words plus "Hover or drag to inspect any age." (retirement: "At a steady average return."; college: "Balance vs. contributions to age 18." / "Each child's balance to age 18."). Keep any new chart on `gridProps()`.
- **Chart footer breakdown:** under the Savings chart the line keeps two figures (`At retirement: Started with … · Growth … (68%)`; while the chart is scrubbed to an age before retirement it follows, `At age 55: …`, like college's `At age 12:`, and returns to the retirement figures once withdrawals mix in); a `What you added` link (`.ret-breakdown-toggle`, `aria-expanded`) opens `You saved` and `Employer match` below it. Don't put the five figures back on one line.
- **Guideline figures** (income replaced, savings replace — Fidelity's 45% of pre-retirement pay) are measured at the first year everyone is retired and
  collecting Social Security, so bridge years don't fail early retirees; positions compare rounded values.
- **Assumptions** show returns, inflation, pay raises and state tax; fees, volatility, `gainPct` (unrealized-gain share of today's taxable balance, default 25%), Roth basis, dividends, interest and legacy drift sit under a closed `Advanced assumptions` disclosure that says "using defaults" or "N changed". Add any new advanced key to that count.
- **Keyboard:** radio groups and tab lists use `arrowNav` (ui.jsx) with roving `tabIndex`; `BasisToggle`
  sets `aria-pressed`.
- **Odds tiers** (shown in the hero caption and Market odds note): 85%+ on track, 70–84% borderline, under 70%
  at risk (`ODDS_BAR`, `RISK_BAR`); a plan that runs out at a steady return is "Short of the goal".
- **Mobile (≤600px, shared CSS in `baseCss`):** compact two-up goal picker, `.hide-narrow` / `.show-narrow`
  (sticky bar drops labels and Chance it lasts; "Market range" tab reads "Range"), panel summaries wrap under their titles.
  The goal picker change affects both planners; college's own pixels are unchanged (diff hides the picker).
- **About sources** are linked and dated; update them with the annual data refresh.
- **Sticky controls:** `aside#controls` sits below the summary bar when it shows (`top` 72 vs 20,
  `--aside-top`) and scrolls on its own on desktop (`baseCss`). **Exception: a couple's Setup (`.ret-aside.ret-flow`, two people) is too long to pin, so on desktop it flows with the page (`position: static`, no inner scroll or fade mask) and the summary bar keeps the result in view; switching to a couple scrolls the page just enough to keep Setup's top visible, and the summary bar gets a `See chart ↑` link (`#results`, smooth scroll unless reduced motion) so a long Setup never strands the chart. One person stays pinned. College is unchanged.**
- **In-page links never rebuild a planner or touch history:** "How it works", "Adjust" and "All inputs" use `jumpTo` (`ui.jsx`): scroll, move focus to the target, no history entry, so a reload or Back never drops the plan in the URL (a real `#anchor` click used to replace it). Programmatic scrolls use `scrollBehavior()` (`ui.jsx`), which is instant under reduced motion. A bookmarked or modified-click `#how` still falls through to the browser, which fires `popstate` with a bare `#how` / `#controls` hash; `App.jsx` `onPop` returns early for any hash that is not `#p=`, `#r=`, `#college` or `#retirement`, otherwise the typed plan would be replaced by the example. Spending presets and "% of today's pay" use only the pay of people not already retired (`workingIncome`). Typing a pre-tax balance never trims the Rule-of-55 amount (the engine caps it, the field shows the capped value).
- **Nothing typed is lost by navigating:** on `/` the FUNDLY logo scrolls to the top instead of reloading (`toTop`; elsewhere the shell moves the address to `/` in place (`HomeContext`, never a reload); modified clicks still open a new tab), and college children removed by the count buttons come back when the count goes up again (until a reload or a planner switch; Reset forgets them, Undo restores them).
- **Address writes** go through `writeUrl` (`ui.jsx`): it checks the write landed (browsers throttle `replaceState`) and retries, and planners boot from `currentHash()` / `currentUrl()`, so a switch never reads a stale address, and an interrupted write is finished after a reload (`fundly-unwritten`; every storage key is listed on `/legal/`). The address is clean only when reloading it would give the same plan (a guide page loads its own sample).
- **Goal switching and the saved plan:** each planner reports, through `onPlanHash`, its address hash plus
  `{ key, sample, auto }`: `key` is its numbers in one fixed form without the dollar view (same before and after a
  reload: retirement runs `sanitizePlan` first), `sample` means example or guide numbers, `auto` a change the planner
  made itself (an unreachable lock released). Never compare address strings, and never read the plan back from
  `location.hash` at switch time (nav anchors overwrite it). The shell keeps **one** saved plan per planner in
  `sessionStorage["fundly-hashes"]` (`{college, retirement, keys}`), read fresh every time. The rule, at the top of
  `src/App.jsx`: follow the saved plan while it is the one on screen; another plan replaces it only when the visitor
  changes its numbers (not to sample numbers, not back to what the page opened with); with nothing saved, a plan opened
  by navigating to the visitor's own address is kept. A goal switch, the logo, an address with no plan and a home page
  restored by Back open the saved plan; with none saved, a switch brings back what was last shown (memory only). Before
  the saved plan takes the place of another typed or shared one, a history entry is pushed so Back returns to it.
  Don't add a second remembered copy (tried, review rounds 15–17). Any change here must pass
  `tests/ui/SavedPlanJourneys.test.jsx` with `JOURNEYS=800`: random visits checked against that rule.
  `ChunkBoundary` shows a Reload message if the lazy retirement chunk fails to load.
- **Already collecting + typed check:** the typed check is the whole benefit (no spousal top-up added) and stays
  fixed when the start age changes. Senior deduction: $6,000 per person, each phased out by 6% over the threshold.
- **State in the URL:** `#r=<base64 JSON {p: plan (people trimmed to hh), d: 1 if Today's $}>`;
  `sanitizePlan` clamps every field on load (keep it in the load path). Default plan keeps the URL clean.
- **Print/CSV:** `RetirementPrint` must stay one Letter page for 1 and 2 people (check with a long-name
  couple); CSV is RFC-4180 with BOM, CRLF, `#` metadata, formula guard on names (headers too).
- **Data refresh:** the retirement constants (`LIMITS`, `BRACKETS`, `STD_DED`, `LTCG`, `SS`, `IRMAA`, `NIIT`, ULT, FICA)
  are hand-maintained like the college data; the annual task should refresh both. 2028 changes the senior
  deduction (expires after 2028) — revisit. **Staleness guard:** `src/dataFreshness.js` holds the year each table
  set covers; `StaleNote` shows "Numbers may be out of date" in the planner once the year has passed, and
  `tests/crosscheck.test.mjs` fails (set `FUNDLY_ALLOW_STALE=1` to skip) until the tables and the year are bumped
  together. Cross-check results live in `docs/validation/`; `python3 scripts/households.py` taxes 30 households with a separate calculator (rerun after tax changes).

## Gotchas when testing

- Playwright is a dev dependency (`npx playwright install chromium` once, or set `BROWSER_EXECUTABLE` to a local Chrome). The sandbox proxy
  blocks the Cloudflare beacon, which stalls `load`/`networkidle`: use
  `waitUntil: "domcontentloaded"` and `page.route("**cloudflareinsights**", r => r.abort())`.
- The live site is not reachable from the sandbox; review a local `npm run build` of `main`.
- A preview server started in one turn may be dead in the next; restart it.

## Data refresh

Before changing any calculation, record `node scripts/golden.mjs before.json`; afterwards compare with
`node scripts/golden.mjs --diff before.json after.json` and account for every group that changed.

College-cost figures (College Board) live in `src/College.jsx` (`COLLEGE`), state 529 tax rules and retirement state exemptions (`STATE_TAX`, `RETIREMENT_EXEMPT_STATES`, `SS_TAXING_STATES`) live in `src/stateTax.js` (which also drives the 51 generated state SEO pages), the state income-tax brackets behind the retirement presets live in `src/stateBrackets.js`, state retirement
exclusions and Social Security rules live in `src/stateRetirement.js`, and the retirement constants live in `src/retireRules.js`. A scheduled annual task opens a PR to update them; review the diff
and merge only on the owner's approval, like any other change.

## Roadmap notes

- **Return-sensitivity band** (±2% cone behind each line, combined view): prototyped and
  deliberately held. Revisit only if users ask for it or a usability test shows it helps.
- Optional idea: 529-vs-taxable after-tax comparison (needs a scoping conversation).
