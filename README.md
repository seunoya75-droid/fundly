# Fundly — College Fund Growth Visualizer

A visual compound-interest planner for 1–4 children's college funds (529 / index-fund style),
showing projected growth to age 18, principal vs. compound growth, tuition goals, real-return
(inflation-adjusted) mode, a live goal solver, CSV export, and a print-to-PDF summary.

## Run it locally

You need Node.js installed (https://nodejs.org — the LTS version is fine).

```bash
npm install      # installs React + recharts (first time only)
npm run dev      # starts the dev server
```

Open the URL it prints (usually http://localhost:5173). Edits to `src/App.jsx`
hot-reload instantly.

## Build for hosting

```bash
npm run build    # outputs static files into dist/
npm run preview  # optional: preview the production build locally
```

## Deploy free + put it on your phone

**Netlify (drag & drop):** run `npm run build`, then drag the `dist/` folder onto
https://app.netlify.com/drop — you get an instant public URL like
https://your-app.netlify.app. Open that URL on your phone.

**Add to home screen** (gives it the Fundly icon, opens full-screen, no browser bars):
- iPhone (Safari): Share → Add to Home Screen
- Android (Chrome): ⋮ menu → Add to Home screen

The app icon, name, and full-screen behavior come from `public/manifest.webmanifest`
and the meta tags in `index.html`.

**Other free hosts:** Vercel (`npm i -g vercel`, then `vercel`), or GitHub Pages
(set `base` in `vite.config.js`).

## Project structure

```
fundly/
├── index.html         # page shell + install meta tags (icon, manifest, theme)
├── package.json       # dependencies + scripts
├── vite.config.js
├── .gitignore
├── public/            # copied to the site root at build
│   ├── icon.svg            # vector app icon
│   ├── icon-192.png        # PWA icon
│   ├── icon-512.png        # PWA icon
│   ├── apple-touch-icon.png # iOS home-screen icon (180x180)
│   ├── favicon-32.png
│   └── manifest.webmanifest # app name, colors, icons for install
└── src/
    ├── App.jsx         # the entire app
    └── main.jsx        # mounts App; intentionally imports no demo CSS
```
