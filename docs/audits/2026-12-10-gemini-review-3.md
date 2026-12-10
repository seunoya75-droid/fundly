# Independent Re-Grade & Polish Review — Gemini (2026-12-10, Round 3)

**Scope:** Branch `retirement-planner` from `ddc4c3b` through `f230362` (`2174ffb`, `a896632`, `2a34e7b`, `f230362`), plus four minor polish fixes applied on top of `f230362`.  
**Method:** Independently verified all 13 findings from `docs/audits/2026-12-10-gemini-review-2.md`, audited newly added survivor-benefit (`survStart`/`survLock`, `SURV_MIN_AGE = 60`), joint-and-survivor pension (`pensionSurv`), mobile first-screen tightening, college 7% default, and `sw.js` unit tests; ran `npm run build`, `npm test`, 7 targeted mutation checks in an isolated copy, headless Edge CDP browser checks (`1280×900` and `390×844`, light and dark), and live Cloudflare Worker/domain inspection via Cloudflare MCP.

---

## Summary

**Overall grade: A** (up from **B-** at `ddc4c3b`)

Every High, Medium, and Low finding from the second Gemini review has been fixed and verified with automated tests and real-browser runs, and the newly added features (age-60 locked survivor benefits, optional `pensionSurv`, mobile hero-above-the-fold layout, 7% college default, `sw.js` unit test suite, and print market-odds bar) passed independent math, mutation, and browser checks with zero regressions. All **145** automated tests (`72` `node:test` + `73` Vitest) pass, all **7** targeted mutations (including every previously surviving mutation) are killed, all **8** rows of `docs/validation/2026-12-09-crosscheck.md` match the engine to the exact dollar, and live Cloudflare configuration confirms `fundlysavings.com` is bound directly to the `fundly` Worker with no legacy Pages project.

| Area | Before (`ddc4c3b`) | Now (`f230362` + polish) | Justification |
|---|---|---|---|
| **A. Retirement engine math** (`retireEngine.js`, `oddsWorker.js`, `dataFreshness.js`) | B- | **A** | Post-widowhood IRMAA lookback (`$0` at `t=3,4`), Monte Carlo/solver death regime (`$0.0000` diff at `vol=0`, `earliestForOdds <= death age`), `splitSaving` (no rounding dust under 401(k) cap across `$45k`–`$1M` incomes), early-death PIA cap, age-60 locked survivor benefits, and `pensionSurv` (0/50/100%) all verified cleanly with zero math errors. |
| **B. Retirement UI, wording & charts** (`Retirement.jsx`, `RetirementPrint.jsx`, `ui.jsx`) | C+ | **A** | Live-UI death-age clamping, `needsKey` unreachable-lock clearing, all 6 unnamed-couple grammar strings, on-track taxable `Apply` guard, staggered-retirement `Saved` column (`$16,200`), React `key` warning, single-row 390 px `TopNav` (`38px`), distinct earnings bar color, print odds bar, and already-retired odds caption / print `pensionSurv` note all clean; 0 console errors and 0 horizontal overflow across desktop & mobile light/dark. |
| **C. College planner** (`College.jsx`, `collegeMath.js`) | A | **A** | Lowered default return to `7%` (no stale `8%` copy; old links keep their explicit rate), fixed multi-child scrub goal matching over `heroRows`, kept mobile hero above the fold (`704px` at `390×844`), and killed all previously surviving college mutations. |
| **D. App shell & PWA** (`App.jsx`, `public/sw.js`, `index.html`) | B+ | **A** | Arrow-key focus retention fixed on slow lazy chunks (`data-fallback`), SW cache bumped to `fundly-v3`, 9 SW unit tests added (`tests/pwa/sw.test.js`), and Cloudflare MCP confirmed `fundlysavings.com` is attached directly to the `fundly` Worker (`production`, enabled; no Pages conflict). |
| **E. Tests & docs** (`tests/`, `README.md`, `CLAUDE.md`, `docs/`) | B | **A** | 145/145 automated tests pass (`72` `node:test` + `73` Vitest) plus `tests/e2e/shell.e2e.mjs`; `SS.bend`/`SS.wageBase` hardcoded from published 2027 notices; 7/7 targeted mutations killed; all 8 validation-sheet rows verified exact; `README.md` and `CLAUDE.md` synced with `tests/pwa/` and current solver names. |
| **F. Product & trust** | B- | **A** | Mobile hero numbers appear above the fold on both planners (`667px` retirement, `704px` college at `390×844`), IRMAA is disclosed in the chart fine print, misleading levers and `$3/mo` rounding dust are eliminated, and `docs/release/ship-checklist.md` tracks the remaining live/human checks honestly. |

---

## Findings (most severe first)

No **High** or **Medium** findings remain.

### [Low — Fixed in this pass] Four minor polish nits on top of `f230362`
1. **Already-retired Market odds caption (`src/Retirement.jsx:971`):** Still displayed `your 7%/5%` when everyone was already retired; updated to display `{eff.rRet}% return` when all people are retired (matching the header summary at line 818).
2. **Print notes for continuing survivor pension (`src/Retirement.jsx:607`):** Omitted `pensionSurv` when `eff.pensionSurv > 0` under the surviving-spouse test; appended `({eff.pensionSurv}% pension continues)` concisely so the one-page report matches the screen banner and CSV.
3. **README project tree (`README.md:133`):** Added `tests/pwa/` (`service worker caching tests (Vitest)`).
4. **CLAUDE.md solver names (`CLAUDE.md:56-57`):** Updated the layout bullet from old names (`solveDeferral`, `earliestRetirement`) to current exported solver names (`savingForOdds`, `earliestForOdds`, `spendForOdds`) and added `IRMAA/NIIT`.

---

## Checked and found correct

- **Build & test gate:** `npm run build` succeeds cleanly; `npm test` passes **145/145** (`72/72` `node:test` + `73/73` Vitest) with zero React `unique "key"` warnings.
- **Independent engine checks (35 assertions + 8 validation-sheet rows):**
  - Post-widowhood IRMAA (`t=3, 4`) = `$0.00` when prior joint MAGI (`$145k`) is below the `$224k` joint threshold.
  - Zero-volatility Monte Carlo matches `simulate` to `$0.0000` at both retirement and plan end when the earlier-retiring spouse dies before retiring; dead person's `retAge` past death has zero effect (`0.932 === 0.932`); `earliestForOdds` caps at the death age (`54 <= 55`).
  - `savingForOdds` / `splitSaving` returns `otherMo: 0` below the 401(k) cap (`$1,478/mo`, `19.7%` on default plan) and reaches `>= 85%` while staying `<= LIMITS.deferral` across incomes `$45k`, `$90k`, `$180k`, `$350k`, and `$1M`.
  - Survivor benefits: deceased dying at 60 with `claimAge = 70` leaves `100%` of PIA (`$4,025.29/mo`, not `124%`); working survivor collects `$0` from ages 61–66; retired survivor with larger own check at 70 stays locked at `71.5%` from 60–69 and switches to own `124%` at 70; retired survivor with smaller own check bridges on own `70%` at 62–66 and switches to `100%` survivor check at 67; `pensionSurv` pays `0%`, `50%`, and `100%` as configured.
  - All 8 rows of `docs/validation/2026-12-09-crosscheck.md` verified exact (`$3,177`, `$2,224 / $3,940`, `$3,900 / $2,377`, `$48,780`, `$9,904 / $8,056`, `$548.90`, `$1.41M / $2.75M / 77%`, `$70,634 / $46,800`).
- **Mutation checks (7/7 KILLED):**
  - `SS.bend` reverted to 2026 `[1286, 7749]` — **KILLED**
  - IRMAA lookback using `jointY` instead of `rows[t - 2].joint` — **KILLED**
  - `survLock` rising yearly instead of locked at claim — **KILLED**
  - College Today's $ deflator broken (`defl = () => 1`) — **KILLED**
  - College `aidPct` ignored — **KILLED**
  - College lifetime state-tax loop broken (`t < 1`) — **KILLED**
  - `sw.js` `res.ok` guard removed — **KILLED**
- **Real-browser checks (headless Edge CDP on production `vite preview --port 4789`):**
  - Desktop (`1280×900`) and mobile (`390×844`), light and dark, across default Retirement, default College, surviving-spouse + `pensionSurv`, and already-retired states: `0` console/page errors, `0` horizontal overflow, `0` unnamed-couple grammar defects, and valid SVG charts on every run.
  - Mobile (`390×844`): single-row `TopNav` (`38px`), Retirement hero above fold (`$1,409,759`, `top=635px, bottom=667px`), College hero above fold (`$202,445`, `top=672px, bottom=704px`).
  - Interactive regressions verified fixed: unreachable lock clears (`lock: false`, `"Saving alone can’t reach"`), on-track taxable saver offers `0` `Apply` buttons, staggered-retirement `Saved` column displays `$16,200`, and College defaults to `7% return` (no stale `8%`).
- **Cloudflare live config (via Cloudflare MCP):** `fundlysavings.com` is bound as an enabled production Custom Domain directly on the `fundly` Worker; no legacy Pages projects exist; Web Analytics RUM auto-install is active on `fundlysavings.com`.

---

## Could not verify

- **Post-deploy live checks & human validation (`docs/release/ship-checklist.md` Steps 2–4):** live post-deploy `#p=PRIVACYTEST12345` Web Analytics marker check on `fundlysavings.com`, manual by-hand cross-check against third-party calculators (SSA Quick Calculator, brokerage calculator), 5-person usability test, and physical Letter PDF print pagination across browsers.
- **`npm run e2e` via Playwright:** Playwright is not installed locally in this Windows environment (covered via headless Edge CDP directly instead).
