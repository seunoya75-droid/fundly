# Fundly — College Fund Growth Visualizer

A fast, private, visual compound-interest planner for parents saving toward college.
Model **1–4 children side by side**, each with their own age, contributions, and goal,
and watch how compound growth fills each fund by age 18.

Live demo: https://merry-youtiao-28d0bd.netlify.app

> Educational tool, not financial advice. Projections assume a steady annual return and
> rough national cost estimates — treat them as a long-run guide, not a guarantee.

## What it does

- **1–4 children, compared** — each child gets a name, current age, a one-time starting
  balance, and a monthly contribution, plotted together on one overlapping growth chart.
- **Per-child goals from one choice** — pick a college plan (in-state public,
  out-of-state public, or private) once, and each child's goal is set to *their own*
  projected 4-year cost at the year *they* turn 18 (inflated ~5%/yr). Any child's goal
  can be overridden manually.
- **Live "lock to hit goal"** — flip a lock on any child and the app solves, in real time,
  for the exact monthly contribution that lands on that child's goal at 18.
- **Future $ vs. Today's $** — switch between future dollars and inflation-adjusted
  present-day purchasing power, using the true real rate `(1 + return) ÷ (1 + inflation) − 1`.
- **Clear breakdown** — headline metrics for principal invested vs. wealth from compounding,
  plus per-child cards showing balance, contributions, compound gains, and goal progress.
- **Export & share** — one-click CSV of the full year-by-year projection, and a
  print-to-PDF summary styled for paper.
- **Installable (PWA)** — add to a phone home screen for a full-screen, app-like experience.

## Privacy

Fundly runs **entirely in the visitor's browser**. There is no backend, no database, and
no account. No numbers are sent anywhere, stored, or logged — not even to the author.
Fonts are self-hosted (bundled into the build), so there are no third-party requests either.

## Tech stack

- **React 18** + **Vite** (static single-page app, no server)
- **Recharts** for the growth chart
- **Fontsource** self-hosted fonts: Fraunces (display), Geist (UI), IBM Plex Mono (figures)
- All styling is inline / injected — no CSS framework

## Run it locally

Requires [Node.js](https://nodejs.org) (LTS is fine).

```bash
npm install      # install dependencies (first time only)
npm run dev      # start the dev server
```

Open the URL it prints (usually http://localhost:5173). Edits to `src/App.jsx` hot-reload
instantly.

## Build & preview

```bash
npm run build    # outputs static files into dist/
npm run preview  # serve the production build locally to check it
```

## Deploy

This repo is set up for **continuous deploy on Netlify**: pushing to `main` triggers a
build (`npm run build`) that publishes the `dist/` folder.

- **Build command:** `npm run build`
- **Publish directory:** `dist`

To deploy manually instead, run `npm run build` and drag the `dist/` folder onto
https://app.netlify.com/drop. Other static hosts (Vercel, GitHub Pages, Cloudflare Pages)
work too; for GitHub Pages set `base` in `vite.config.js`.

### Put it on a phone

Open the site and use **Add to Home Screen** (iPhone: Share menu; Android: ⋮ menu). The
icon, name, and full-screen behavior come from `public/manifest.webmanifest` and the meta
tags in `index.html`.

## Project structure

```
fundly/
├── index.html              # page shell + PWA/install meta tags (icon, manifest, theme)
├── package.json            # dependencies + scripts
├── vite.config.js
├── public/                 # copied to the site root at build
│   ├── icon.svg                # vector app icon
│   ├── icon-192.png            # PWA icon
│   ├── icon-512.png            # PWA icon
│   ├── apple-touch-icon.png    # iOS home-screen icon (180×180)
│   ├── favicon-32.png
│   └── manifest.webmanifest    # app name, colors, icons for install
└── src/
    ├── App.jsx             # the entire app (UI, projection math, chart)
    └── main.jsx            # mounts App; imports the self-hosted fonts
```

## How the projection works

Each fund compounds monthly: every month the balance earns `return / 12`, then the monthly
contribution is added. "Principal" is the sum of the starting balance plus all contributions;
"compound gains" is whatever the balance exceeds that principal. In Today's-$ mode the whole
projection is driven by the real (inflation-adjusted) return instead of the nominal one, so
balances read in present-day purchasing power. The goal solver uses the fact that the final
balance is linear in the monthly contribution, so it finds the exact amount in closed form.

Cost figures are 2025–26 all-in national averages (tuition, fees, housing, food, books &
living) from the College Board's *Trends in College Pricing*, inflated at ~5%/yr.
