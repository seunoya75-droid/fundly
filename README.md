# Fundly — free, private savings planner

Fundly is a fast, visual savings calculator that runs entirely in your browser. A segmented switcher beside the brand
(`College | Retirement`) switches between two planners:

- **College** — a 529 planner for 1–4 children side by side, each compounding toward their own college bill
  by age 18.
- **Retirement** — a planner for one person or a couple: saving, Social Security, withdrawals, taxes,
  healthcare and market odds.

Live: https://fundlysavings.com

> Educational tool, not financial or tax advice. Projections use steady returns (plus simulated markets for
> retirement odds) and published national averages and tax rules. Treat them as a long-run guide, not a
> guarantee.

## College planner

- **1–4 children, compared.** Each child gets a name, age, starting balance and monthly contribution, drawn
  on one chart. With more than two children the cards collapse to keep the page short.
- **Per-child goals from one choice.** Pick in-state public, out-of-state public or private once. Each
  child's goal is their own full four-year cost in the years they attend (College Board 2026–27 all-in
  costs, grown ~5% a year), net of any expected aid you set. Any goal can be edited.
- **Lock to goal.** A switch on each child solves, live and in closed form, for the monthly amount that
  reaches that child's goal at 18.
- **Future $ vs Today's $.** A display lens: Today's $ divides each balance and goal back by inflation (and discounts each monthly deposit from the month it is made, keeping today's starting balance un-deflated). The
  plan, the monthly deposit and the funding % never change between views.
- **State tax benefit.** An estimate of your state's 529 deduction or credit (all 50 states and DC), with
  caps, per-child vs per-return rules and an editable marginal rate.
- **Scrub the chart** with a mouse, finger or the arrow keys; the headline follows. Negative returns are
  shown honestly (balance under contributions, "market loss").

## Retirement planner

- **One person or a couple**, each with salary, balances (pre-tax, Roth, taxable), 401(k) contribution, match,
  other saving, retirement age, Social Security (estimated from salary or typed from ssa.gov) and pensions.
  People who are already retired or already collecting are supported (with a 3-tile retiree summary and direct SSA check entry).
- **The engine** models 2027 tax rules indexed for inflation: federal brackets, standard and senior
  deductions, taxation of Social Security, capital gains stacking, the 3.8% net investment income tax, a flat
  state rate, FICA, contribution limits, RMDs, the 10% early-withdrawal penalty, healthcare costs including
  Medicare income-related surcharges (IRMAA), and three withdrawal orders.
- **Surviving-spouse test** (couples): an off-by-default what-if where one partner dies at an age you choose.
  The survivor keeps the larger Social Security check (a survivor benefit claimed once, from age 60 at a locked reduction of up to 28.5%, or at 67 in full), files as a single filer and spends less; a deceased spouse's pension stops unless you set a share that continues. The planner
  shows what that does to the odds. Known simplifications: couple accounts are pooled by type (so RMDs use the pooled pre-tax balance and the older living spouse's age), and Traditional IRA "other saving" is modeled as deductible up to the annual IRA limit without workplace-plan MAGI phase-outs. A state preset applies that state's main retirement exclusion and Social Security rule, simplified. Not modelled: long-term care, Roth conversions, government-pension rules and most state credits.
- **Verdict and odds.** A steady-return projection plus 500 simulated markets (in a Web Worker). 85%+ is on
  track, 70–84% borderline, under 70% at risk.
- **What would it take for 85% odds.** Solvers for the monthly saving you need (shown in dollars and as a
  share of pay, split into 401(k) first and then other saving), the earliest retirement age and the spending
  that reach 85%, each with an **Apply** button. **Lock to goal** keeps your saving at the answer as you
  change other inputs.
- **Views:** Savings by account, Income sources, Taxes (with a note when tax jumps, and why) and Market
  odds bands. Plus panels for readiness checkpoints (Fidelity's guidelines), withdrawal strategy (with the
  lowest-tax order marked), Social Security timing (one-click claim ages) and a year-by-year table.
- **Pin a baseline** to see what each change does to savings, odds and sustainable spending.
- **Today's $ by default** (retirement spans decades); Future $ is a display lens, as in college.

## Both planners

- **Share a plan (3 modes):** copy a full plan link (`/s/plan/#p=…` or `/s/plan/#r=…`, for a partner or advisor), an anonymized link (`/s/anon/…`, strips names while keeping numbers for forums or peer review), or a blank template (`/s/template/…`, strips names, balances, salaries, and pensions while keeping setup and assumptions). Printed PDF QR codes route through `/s/qr/…`, and recipients can click **Start your own plan** (`/start/from-share/`). Plans stay strictly in the URL hash (never stored on a server), while the `/s/*` paths let cookieless Cloudflare Web Analytics count shared-link visits.
- **Save / Export (`Print / Save PDF`, `Download CSV`):** a dedicated one-page PDF report with a QR code back to the plan, and an RFC-4180 CSV export (BOM + formula-injection guard).
- **Dedicated SEO landing pages:** 51 state 529 tax pages (`/529-tax-deduction/<state>/`), a 50-state comparison directory (`/529-tax-deduction/`), and 4 focused retirement guides (surviving spouse, Medicare IRMAA, Rule of 55, Social Security claiming), generated at build time with a 57-URL `sitemap.xml`.
- **Switching goals** keeps what you typed in each planner.
- **Light and dark themes**, mobile layouts, keyboard and screen-reader support (WCAG AA colors, labeled
  controls, live announcements).
- **Installable (PWA)** with offline support.
- **Stale-data guard.** Tax and cost tables are for a stated year; once that year has passed the planner
  says "Numbers may be out of date" until the annual refresh (and a failing test reminds the maintainer).

## Privacy

Everything runs in the browser: no backend, no database, no accounts. Your numbers are never sent anywhere.
Fonts are self-hosted. The only third-party request is cookieless Cloudflare Web Analytics, which counts
visits and never sees what you enter.

## Tech stack

- React 18 + Vite 6 (static single-page app)
- Recharts 2 for charts; `qrcode-generator` (lazy-loaded) for the print QR code
- Fontsource self-hosted fonts: Fraunces (headings), Geist (UI), IBM Plex Mono (figures)
- Inline styles plus one shared stylesheet (`baseCss()` in `src/ui.jsx`); no CSS framework
- Vitest + React Testing Library and `node:test` for tests; Playwright for a browser check
- Hosted on Cloudflare Workers (static assets)

## Run it locally

Requires Node.js (LTS).

```bash
npm install
npm run dev        # dev server with hot reload
npm run build      # static build into dist/
npm run preview    # serve the build (e.g. --port 4789 --strictPort)
```

## Tests

```bash
npm test           # engine + cross-checks (node:test) + college/retirement unit and UI tests (Vitest)
npm run gate       # build, then all tests
npm run e2e        # real-browser checks: college chart scale + app shell (needs `npx vite preview --port 4789 --strictPort` running)
```

## Deploy

`wrangler.jsonc` configures a Cloudflare Worker named `fundly` that serves `./dist`. A push to `main` builds
and deploys production (`npx wrangler deploy`). Other branches get a preview build (`npx wrangler preview`)
at `https://<branch>-fundly.<account>.workers.dev`.

## Project structure

```
fundly/
├── index.html               # meta/OG tags, theme-flash script, service worker registration (analytics auto-injected by Cloudflare)
├── wrangler.jsonc           # Cloudflare Worker + static assets config
├── vite.config.js / vitest.config.js
├── public/                  # manifest, sw.js, _headers (CSP + security headers), licenses.txt, icons, og.png, thumbnails, robots.txt
├── scripts/
│   └── generate-seo.mjs     # post-build generator for 51 state 529 pages, hub, 4 retirement guides, and dist/sitemap.xml
├── src/
│   ├── main.jsx             # mounts the app, imports fonts
│   ├── App.jsx              # shell: theme, goal picker, route presets, which planner is shown, plan memory across goals
│   ├── ui.jsx               # shared design system: themes, formatters, inputs, menus, baseCss()
│   ├── College.jsx          # college planner UI + College Board costs
│   ├── stateTax.js          # 50 states + DC 529 tax rules (shared by College UI and SEO generator)
│   ├── seoRoutes.js         # route-to-preset mapping for state 529 and retirement guide pages
│   ├── collegeMath.js       # pure college math, share-link encoding, CSV cell guard
│   ├── Retirement.jsx       # retirement planner UI
│   ├── RetirementPrint.jsx  # one-page retirement print report
│   ├── retireEngine.js      # pure retirement engine: tax/SS/RMD/IRMAA rules, simulate, Monte Carlo, solvers
│   ├── dataFreshness.js     # which year the hand-maintained tables cover; drives the out-of-date notice
│   └── oddsWorker.js        # runs market odds and solvers off the main thread
├── tests/
│   ├── retireEngine.test.mjs        # engine tests (node:test)
│   ├── crosscheck.test.mjs          # independent-arithmetic and published-table checks, stale-data guard
│   ├── college/                     # collegeMath unit tests + College UI tests (Vitest/RTL)
│   ├── ui/                          # shell, retirement smoke, SEO routes, out-of-date notice (Vitest/RTL)
│   ├── pwa/                         # service worker caching tests (Vitest)
│   └── e2e/                         # browser checks (Playwright): college-chart, shell
└── docs/                    # audits, release notes, validation (cross-check), user-test script, external-review guide (docs/review/)
```

## How the math works

**College.** Each fund grows at a constant annual rate, credited monthly: every month the balance grows by
`(1 + return)^(1/12) - 1`, then the contribution is added. Contributions plus the starting balance are "invested";
the rest is compound growth (or a market loss with a negative return). Goals are the full inflated
four-year cost in nominal dollars, saved by age 18 (growth during the college years isn't counted, which
errs on the safe side). Because the balance at 18 is linear in the monthly deposit, the goal solver is
closed-form.

**Retirement.** One canonical plan in nominal dollars, stepped yearly until the younger person reaches the
plan age. Each year it adds contributions (within limits) while people work, then covers lifestyle
spending, healthcare and tax from Social Security, pensions and withdrawals in the chosen order, with RMDs
taken first. Roth contributions come out free at any age, and Roth earnings taken before 59½ are taxed and
penalized. Qualified dividends (capital-gains rates) and interest (ordinary income) in taxable accounts are taxed each year. A state preset fills in an
estimated average rate on $60,000 of single-filer retirement income (`src/stateBrackets.js`). Market odds rerun the same plan over 500 seeded random return paths. Every solver is checked
against those same paths, so the solver answers and the odds shown agree.

**Data.** College costs come from the College Board's *Trends in College Pricing 2026*. State 529 rules and
the 2027 federal tax and Social Security figures are hand-maintained and refreshed yearly. Sources are
listed in each planner's About section.
