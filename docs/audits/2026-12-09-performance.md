# Performance audit — whole repository (2026-12-09)

Skill: `static-audit performance`. Measured in headless Chromium on the sandbox (numbers are relative).

| Workload | Where | Cost | Result |
| --- | --- | --- | --- |
| Projection + 3 withdrawal orders + break-even spend on every edit | main thread, `useDeferredValue` | slider frames 26–57 ms | Smooth |
| Market odds, 500 paths | worker, 350 ms after edits settle | ~200 ms | Off the main thread |
| 85%-odds solvers (saving, retirement age per person, spending) | worker, second message | ~0.5–2 s | Off the main thread; UI shows "checking…" |
| Retirement code | lazy chunk | 90 kB (29 kB gzip) + 11 kB worker | College visitors don't download it |

**Findings: none above Low.**
- Low (pre-existing): the main bundle is 660 kB (188 kB gzip), mostly Recharts; Vite warns above 500 kB.
- Low: browsers without module workers compute odds in place (~0.5–2 s of main-thread work after each settled
  edit). Rare (Firefox before 114); accepted.
