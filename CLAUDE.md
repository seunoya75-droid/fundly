# Fundly — project context for Claude

Fundly is a free, private college-savings calculator (live at https://fundlysavings.com).
Parents model 1–4 children side by side and see how monthly contributions compound by
age 18, with expected-aid and state-tax estimates. Everything runs in the browser.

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
Static site: no backend, no database, no framework CSS. Styling is inline plus one embedded
stylesheet in `App.jsx`. Hosted on Cloudflare (auto-deploy from GitHub `main`, static
`dist/`, no wrangler/CI files) with cookieless Cloudflare Web Analytics.

Commands: `npm run dev`, `npm run build`, `npm run preview` (use `--port 4789 --strictPort`
when testing).

## Layout

- `src/App.jsx` — the whole app (~1,600 lines): constants and cost/tax data at the top,
  projection math, state-in-URL sharing, components, print report, CSS.
- `public/` — manifest, `sw.js` service worker, icons, `og.png` (link preview, 1200×630),
  `thumbnail.png` (16:9) and `thumbnail-43.png` (4:3) for directory listings,
  `robots.txt`, `sitemap.xml`.
- `index.html` — meta/OG tags, theme-flash script, service worker registration, analytics.
- `/mnt/user-data/outputs/CollegeFundVisualizer.jsx` may exist as a synced copy of
  `App.jsx` from past sessions; the repo is the source of truth.

## Key behavior to preserve

- **Model:** one canonical plan, always in nominal (future) dollars: monthly contributions,
  monthly compounding at a constant rate, full inflated 4-year cost (`COLLEGE_INFL`, 5%/yr)
  net of expected aid; the "lock to goal" solver is closed-form. Custom goals are stored
  nominal. State-tax benefit uses the nominal contribution amount.
- **Dollar basis:** Future $ vs Today's $ is a pure **display lens** (PR #2): Today's $
  deflates each balance and goal by `(1 + inflation)^(years out)`; it never changes the
  plan, so the monthly deposit and funding % are identical in both views. Don't reintroduce
  a separate real-rate projection. The hero number is each child at age 18, so the combined
  total mixes years; the UI says so.
- **Theme:** module-level mutable theme object `C` (LIGHT/DARK). The print report uses
  fixed colors (`P_*`), independent of the theme.
- **State in the URL:** the plan lives in `#p=<base64 JSON>` (keys c/s/r/i/d/a). New links
  are compact (plain-ASCII JSON → base64); old URI-escaped links must keep decoding. Shared
  rates are clamped on load (return −5…30%, inflation 0…20%).
- **Shared-link sanitizing:** `sanitizeBoot` clamps everything decoded from the hash (age 0–17, money 0–1e9, aid 0–80, names ≤ `NAME_MAX` 24, goal override > 0). Keep it in the load path.
- **Currency inputs** accept decimals (rounded to whole dollars) via a local `draft` string; don't revert to digit-only parsing.
- **Funding %** (hero and print) is computed on the nominal basis so it is identical in Future $ and Today's $.
- **Text colors:** light-mode text uses the AA-contrast `…Ink` tokens (`goldInk`, `jadeInk`, `steelInk`, `roseInk`, `palInk`); base accents are for fills/marks only. Re-run axe after color changes.
- **Touch targets:** `.tap` gives 44px on `pointer: coarse` (nav uses `.tapnav` to stay on one line); add it to new small links/buttons.
- **Assumption inputs** accept typed values beyond the slider range (slider pins at its
  end) with soft what-if warnings.
- **Print/PDF:** a dedicated one-page `PrintReport` (hidden on screen, the screen UI is
  hidden in print). `@page` margin is 0 so browsers don't add their own header/footer;
  spacing comes from `.print-report` padding. The saved filename is set via
  `beforeprint`. Charts inside it use fixed pixel sizes (no ResponsiveContainer).
- **CSV:** RFC-4180 style, CRLF, BOM, `#` metadata lines, formula-injection guard on
  user-typed names, local-date filename.
- **Kid cards:** with more than 2 children they collapse (`display:none`, kept in the DOM
  so print still works).
- **PWA:** `sw.js` has a fetch handler (required for Chrome's `beforeinstallprompt`);
  navigations are network-first, same-origin static assets cache-first, cross-origin
  untouched. After a deploy, a first reload may still serve the old page.
- **Accessibility:** every input/slider has an `aria-label`; keep that when adding fields.

## Gotchas when testing

- Playwright is at `/opt/npm-tools/node_modules/playwright/index.js`. The sandbox proxy
  blocks the Cloudflare beacon, which stalls `load`/`networkidle`: use
  `waitUntil: "domcontentloaded"` and `page.route("**cloudflareinsights**", r => r.abort())`.
- The live site is not reachable from the sandbox; review a local `npm run build` of `main`.
- A preview server started in one turn may be dead in the next; restart it.

## Data refresh

College-cost figures (College Board) and state 529 tax rules are hand-maintained
constants in `App.jsx`. A scheduled annual task opens a PR to update them; review the diff
and merge only on the owner's approval, like any other change.

## Roadmap notes

- **Return-sensitivity band** (±2% cone behind each line, combined view): prototyped and
  deliberately held. Revisit only if users ask for it or a usability test shows it helps.
- Optional idea: 529-vs-taxable after-tax comparison (needs a scoping conversation).
