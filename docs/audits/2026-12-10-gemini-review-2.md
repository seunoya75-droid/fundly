# Independent Code & Product Review — Gemini (2026-12-10)

**Scope:** Branch `retirement-planner` at `HEAD` = `ddc4c3b`, weighted on `git diff d7b32c0 HEAD` across all four tasks in `docs/review/external-review-guide.md`.  
**Method:** Read-only against the working tree (no source files modified, `main` untouched); scratch scripts, production build (`vite build`), mutation checks, and headless Chromium CDP screenshot/DOM runs (`vite preview --port 4789 --strictPort`) executed against an isolated copy. Official 2027 IRS, SSA, CMS, and IRS Pub. 590-B figures checked via live web search.

---

## Summary

**Overall grade: B-**

Core deterministic retirement math, NIIT, college 529 math, hostile-link sanitization, stale-data guards, and `savingForOdds` agreement with 500-path Monte Carlo are well engineered. All 116 existing tests pass (`60` `node:test` + `56` Vitest), the production build succeeds cleanly, and 26 real-browser renders (1280 px and 390 px, light and dark, across all six retirement states plus college) had zero console errors and zero horizontal overflow. However, the post-`d7b32c0` additions (surviving-spouse test, Medicare IRMAA, saving-in-dollars solver, and commit `ddc4c3b`) introduced **three High** bugs (single-filer IRMAA thresholds applied to prior joint MAGI for two years after widowhood; Monte Carlo/solvers ignoring deaths in `firstRetT`, producing a 30.6% zero-volatility median error and suggesting retirement *after* death; and the live surviving-spouse UI allowing past death ages that diverge from share links) plus **six Medium** and **four Low** findings, including two incomplete fixes from `ddc4c3b` (`needsKey` lock clearing and unnamed-couple grammar) and a cross-check test that reads `SS.bend` directly from the engine under test.

| Area | Grade | Justification |
|---|---|---|
| **A. Retirement engine math** (`retireEngine.js`, `oddsWorker.js`, `dataFreshness.js`) | **B-** | Every 2027 IRS/SSA/CMS/ULT constant matched published 2027 figures and 7/8 independent hand-worked scenarios matched to $0.01; docked for post-widowhood IRMAA filing-status bug and `firstRetT` ignoring `stress` in Monte Carlo/solvers. |
| **B. Retirement UI, wording & charts** (`Retirement.jsx`, `RetirementPrint.jsx`, `ui.jsx`) | **C+** | Clean visual hierarchy, crisp light/dark contrast, zero overflow and zero console errors in production preview; docked for past death-age UI bug, `needsKey` lock re-engagement bug, five remaining `"You’s / You retires / You stops / You gets / You is"` strings, staggered-retirement `Saved` column showing `"—"`, and an `Apply` lever that lowers odds for an already-on-track taxable saver. |
| **C. College planner** (`College.jsx`, `collegeMath.js`) | **A** | Clean. All 14 first-principles checks (1–4 children, ages 0 & 17, −5% return, `$1e9` balance, 5% inflation, expected aid, closed-form lock, state deduction/credit caps, hostile `#p=` links) matched to the penny with no code bugs found. |
| **D. App shell & PWA** (`App.jsx`, `public/sw.js`, `index.html`) | **B+** | Goal-switching round trip, direct `#r=`/`#p=` load, hash-paste remount (`rev`), `ChunkBoundary`, and `sw.js` `res.ok` guard all work; docked for arrow-key focus dropping if the lazy retirement chunk loads in >100 ms, and `sw.js` cache key not bumped. |
| **E. Tests & docs** (`tests/`, `README.md`, `CLAUDE.md`) | **B** | 116/116 tests pass and 5/6 engine mutations are killed; docked because `tests/crosscheck.test.mjs` imports `E.SS.bend` and `E.SS.wageBase` from the engine (letting 2026 bend points survive `npm test`), and `App.jsx` hash-paste/focus logic has no automated test. |
| **F. Product & trust** | **B-** | Honest privacy/educational disclosures and clear "Today’s $" framing; docked for confusing mobile above-the-fold depth (hero pushed below 900 px), unexplained IRMAA inside "healthcare", rounding-dust `$3/mo other` on the default plan, and misleading levers when a spouse dies early or a user saves in taxable. |

---

## Findings (most severe first)

### [High] IRMAA applies single-filer thresholds to the couple’s prior joint MAGI for two years after a spouse’s death
- **Where:** `src/retireEngine.js:388-389`
- **What is wrong:** `simulate` reads `priorMagi = rows[t - 2].magi` (which is the couple’s **joint** MAGI for the two years after a death), but passes the current year’s filing status `jointY` (`false` = single) to `irmaaMonthly(priorMagi, jointY, f)`. Under CMS rules (20 CFR § 418.1135), the two-year lookback return uses the filing status of *that* return (joint), or the survivor files Form SSA-44 to use current-year single income — never joint income evaluated against single-filer IRMAA brackets.
- **Reproduce:**
  ```js
  simulate(sanitizePlan({
    hh: 2, spend: 130000, infl: 0, healthPremium: 0, healthMed: 6500, stateTax: 0, rRet: 5,
    people: [
      { age: 68, retAge: 68, income: 0, preTax: 2500000, roth: 0, taxable: 0, ssMode: "manual", ssPia: 3000, claimAge: 67 },
      { age: 68, retAge: 68, income: 0, preTax: 500000, roth: 0, taxable: 0, ssMode: "manual", ssPia: 2000, claimAge: 67 },
    ],
    stress: { who: 1, age: 70 }, survivorSpend: 75,
  }))
  ```
- **Actual vs expected:** At `t = 1` (age 69, joint), household MAGI is `$145,064` (well below the `$224,000` joint IRMAA threshold). At `t = 3` (age 71, widowed), `row.irmaa` is **`$2,989.20`** (Tier 2 single surcharge applied to the old joint MAGI), and repeats at `t = 4`, before dropping back to `$0` at `t = 5`. Expected: **`$0.00`** in `t = 3` and `t = 4`. (Similarly, at `$120k` spend with 2.5% inflation, `t = 3` and `t = 4` charge `$1,339` and `$1,393` even though both prior joint MAGI `$136k/$142k` and current single MAGI `$114k/$117k` are below their respective thresholds.)
- **Suggested fix:** Track the lookback year’s filing status: `const priorJoint = t >= 2 ? (joint && !rows[t - 2].widowed) : jointY;` and pass `priorJoint` into `irmaaMonthly(priorMagi, priorJoint, f)`.

### [High] Monte Carlo and solvers ignore surviving-spouse deaths in `firstRetT`, causing up to 30.6% median error and suggesting retirement after death
- **Where:** `src/retireEngine.js:507`, `src/retireEngine.js:569`, `src/retireEngine.js:637-648`, `src/retireEngine.js:269`
- **What is wrong:** `monteCarlo` and `successRate` compute `firstRetT = Math.min(...people.map((p) => Math.max(0, p.retAge - p.age)))` without accounting for `plan.stress`. When the earlier-retiring spouse dies before retiring, `simulate` stays in the accumulation return (`rAcc`) until the living spouse retires (`anyRet`), while `monteCarlo` and `successRate` switch early to `rRet` at the dead spouse’s hypothetical `retAge`. Because `successRate` still reacts to the dead person’s `retAge` (and `estimatePIA` still counts work years after death), `earliestForOdds` can recommend retiring at an age *after* death.
- **Reproduce:**
  1. Zero-volatility parity check:
     `const plan = sanitizePlan({ hh: 2, spend: 66000, rAcc: 7, rRet: 5, vol: 0, people: [{ age: 40, retAge: 55, income: 90000, preTax: 200000, roth: 0, taxable: 0, defPct: 10, otherMo: 0, matchPct: 4 }, { age: 38, retAge: 67, income: 70000, preTax: 100000, roth: 0, taxable: 0, defPct: 10, otherMo: 0, matchPct: 3 }], stress: { who: 0, age: 50 } });`
     Compare `simulate(plan)` vs `monteCarlo(plan, 10)`.
  2. Solver check:
     `const plan = sanitizePlan({ hh: 2, spend: 80000, rAcc: 7, rRet: 5, vol: 11, people: [{ age: 40, retAge: 60, income: 90000, preTax: 120000, roth: 20000, taxable: 15000, defPct: 10, otherMo: 300, matchPct: 4 }, { age: 38, retAge: 67, income: 70000, preTax: 60000, roth: 10000, taxable: 5000, defPct: 8, otherMo: 0, matchPct: 3 }], stress: { who: 0, age: 55 } });`
     Call `earliestForOdds(plan, 0.85, 500, 0)` and compare `successRate(plan, 500, { retAge: [60, 67] })` vs `{ retAge: [69, 67] }`.
- **Actual vs expected:**
  1. At `vol = 0`, `simulate` produces `$4,262,128` at actual retirement (`t = 29`) and `$9,716,872` at plan end; `monteCarlo` produces `p50 = $3,267,456` at `t = 29` and `endMedian = $6,741,268` (**−$2,975,604 / −30.6%**) instead of matching `simulate`.
  2. Moving dead Person 0’s `retAge` from `60` to `69` (14 years after death at `55`) raises `successRate` from `91.2%` to `93.4%`, and `earliestForOdds(plan, 0.85, 500, 0)` returns **`56`** (an age after death).
- **Suggested fix:** Determine each year’s accumulation/retirement return regime in `monteCarlo`/`successRate` from the same `anyRet` (alive and `!working`) logic as `simulate`; compute `firstRetT` using only living retirees; and in `earliestForOdds`, cap `a` at `Math.min(75, plan.stress.age)` when `k === plan.stress?.who` (and cap `estimatePIA`’s effective work end at `stress.age` if dying before `retAge`).

### [High] Surviving-spouse UI allows setting "Age at death" in the past, simulating a dead person at `t = 0` and diverging from the share link
- **Where:** `src/Retirement.jsx:1171-1178`, `src/Retirement.jsx:178-197`
- **What is wrong:** Commit `dce9c4a` clamped `stress.age >= people[who].age` inside `sanitizePlan` for shared links, but the live UI allows `stress.age < people[who].age` in three ways: (1) `Age at death` `Field` hardcodes `min={55}` and `limits={[50, 100]}`; (2) switching `Who dies first` reuses `plan.stress?.age` without clamping to the newly chosen person’s age; (3) raising a person’s `Current age` in `setP` does not raise `plan.stress.age`.
- **Reproduce:** Create a couple with Person 0 age `40` and Person 1 age `80` (retired). Open **Assumptions**, click `You` then `Partner` under "Who dies first in the test" (reuses `75` for an 80-year-old), or type `55` into `Age at death (Partner)`.
- **Actual vs expected:**
  - Actual: The hero banner displays `"Surviving-spouse test is on: Partner dies at age 55 (your age 15)."` `simulate` marks `alive[1] = false` and `widowed = true` at `t = 0`. The URL hash encodes `stress: { who: 1, age: 55 }`, which `sanitizePlan` clamps to `80` upon reload — so opening the shared link renders a different plan (for a 72/70 couple with `stress: { who: 0, age: 55 }`, live UI has `t = 0 widowed: true` and SS `$30,000`, whereas the reloaded link has `t = 0 widowed: false` and SS `$54,000`).
  - Expected: Live UI enforces `stress.age >= plan.people[who].age` on slider/input, when switching `who`, and when `Current age` increases, matching `sanitizePlan`.
- **Suggested fix:** Set `min={Math.max(55, plan.people[plan.stress.who].age)}` and `limits={[Math.max(50, plan.people[plan.stress.who].age), 100]}` on the `Field`, clamp `age` with `Math.max(plan.people[v].age, ...)` in the `Seg` `onChange`, and lift `pl.stress.age` inside `setP` when `np.age > pl.stress.age`.

### [Medium] `needsKey` collision (`JSON.stringify([undefined]) === JSON.stringify([null])`) leaves an unreachable lock stuck `true` and silently re-engages it later
- **Where:** `src/Retirement.jsx:288-291`
- **What is wrong:** Commit `ddc4c3b` added a `useEffect` depending on `[needsKey]` (`JSON.stringify(needs)`) to clear `lock` when `nd === null`. In JavaScript, `JSON.stringify([undefined]) === "[null]"` and `JSON.stringify([null]) === "[null]"`. When a plan mounts with `lock: true` and the solver resolves to `null`, `needs` changes from `[undefined]` to `[null]` while `needsKey` stays `"[null]"`, so the effect never fires.
- **Reproduce:** Open a retirement link with `people[0].lock = true` and `spend = 250000` (unreachable). Wait for `"Saving alone can’t reach 85% odds"` to render, inspect `location.hash`, then lower `Lifestyle spending per year` to `66000`.
- **Actual vs expected:** Actual: `p.people[0].lock` remains `true` in state and `#r=`; lowering spending to `$66,000` causes the lock to silently re-engage (`aria-checked="true"`, `"✓ locked at $1,480/mo"`) and disable the 401(k) and Other saving controls. Expected: `lock` is cleared as soon as the solver returns `null`.
- **Suggested fix:** Distinguish `undefined` from `null` in `needsKey` (e.g., `JSON.stringify(needs.map((x) => (x === undefined ? "u" : x)))`) and gate the cleanup effect on `fresh`.

### [Medium] Unnamed-couple grammar defects remain in the Insight card, Social Security timing panel, and Hero verdict
- **Where:** `src/Retirement.jsx:368`, `src/Retirement.jsx:516-517`, `src/Retirement.jsx:540`, `src/Retirement.jsx:839`, `src/Retirement.jsx:1048`, `src/Retirement.jsx:1054`
- **What is wrong:** Commit `ddc4c3b` fixed `"You’s / You retires"` in `WhatRow` and `Assumptions`, but left five other `nm(...)` interpolations unfixed for unnamed couples (`hh = 2`, Person 0 name blank), plus hardcoded `"your age"` in the survivor banner when Person 0 *is* named.
- **Reproduce:**
  1. Couple with blank names, `spend = 115000`, Person 0 `age = 38`, `claimAge = 65`, Person 1 `age = 42`. Wait for solvers and open **Social Security timing**.
  2. Default couple with surviving-spouse test on (also captured directly in headless Chrome screenshot `ret-stress_dark_1280.png`).
- **Actual vs expected:**
  - Actual rendered strings: `"until You is 95"`, `"of You’s pay"`, `"You retires at"`, `"raises You’s monthly check"`, `"You stops working"`, `"You gets / month"`, and (when Person 0 is named `"Alex"`) `"(your age 77)"`.
  - Expected: `"until you’re 95"`, `"of your pay"`, `"you retire at"`, `"raises your monthly check"`, `"you stop working"`, `"You get / month"`, and `"(Alex’s age 77)"`.
- **Suggested fix:** Use `poss(i)`, `youI(i)`, and `own` consistently across all six locations.

### [Medium] "What would it take for 85% odds" offers an `Apply` button that increases saving and drops odds for an already-on-track taxable saver
- **Where:** `src/Retirement.jsx:988`
- **What is wrong:** `canApply` checks `nd.monthly > have + 5` without checking `succ < ODDS_BAR`. Because `savingForOdds` routes dollars to pre-tax 401(k) first (taxed on withdrawal, while working-year tax savings are not reinvested by the engine), a user saving in a taxable account can already have `> 85%` odds while `savingForOdds` computes a *higher* monthly saving.
- **Reproduce:** Single person, default plan with `defPct: 0`, `otherMo: 1300`, `otherDest: "taxable"`. Open **What would it take for 85% odds**.
- **Actual vs expected:** Actual: Hero shows `✓ On track` (`87%` odds) and panel says `"Your plan is already at 87%."`, yet **Saving needed** displays `$1,480/mo` (`now $1,300/mo, without the match`) with an active **`Apply`** button. Clicking `Apply` increases saving by `$180/mo` and lowers odds from `87%` to `85%`. Expected: Do not offer `Apply` when `succ >= ODDS_BAR` (consistent with `Lifestyle spending` on line 1009).
- **Suggested fix:** Add `&& succ != null && succ < ODDS_BAR` to `canApply` on line 988 (and show `"your plan already reaches 85% odds"` when `succ >= ODDS_BAR && nd.monthly > have`).

### [Medium] `tests/crosscheck.test.mjs` reads `E.SS.bend` and `E.SS.wageBase` from the engine, so reverting to 2026 bend points passes `npm test`
- **Where:** `tests/crosscheck.test.mjs:12-20`
- **What is wrong:** The file header (`"not with the engine's own code"`) and `docs/validation/2026-12-09-crosscheck.md:3-5` state that expected values are written independently from published tables, yet the PIA test reads `E.SS.bend` and `E.SS.wageBase` directly from `src/retireEngine.js`.
- **Reproduce:** In a copy of the repo, mutate `SS.bend` in `src/retireEngine.js` from `[1340, 8077]` back to the buggy 2026 values `[1286, 7749]` and run `node --test "tests/**/*.test.mjs"`.
- **Actual vs expected:** Actual: All 60 tests pass (`SURVIVED: bend=[1286, 7749]`). Mutating `SS.wageBase` to `100000` also passed the PIA cross-check test (caught only incidentally by a solver test). Expected: The PIA cross-check test fails immediately on any `SS.bend` or `SS.wageBase` regression.
- **Suggested fix:** Hardcode the published 2027 constants `1340`, `8077`, and `192300` inside `tests/crosscheck.test.mjs`.

### [Medium] Arrow-key goal switching drops keyboard focus when the lazy `RetirementPlanner` chunk resolves after 100 ms
- **Where:** `src/App.jsx:128-139`, `src/App.jsx:167`
- **What is wrong:** `<Suspense fallback>` renders `{picker}` inside `.goal-grid`. If the lazy `Retirement.jsx` chunk takes >100 ms to load, the `setInterval` at 100 ms focuses the radio button inside the fallback, sees `document.activeElement === el`, sets `kbdFocus.current = false`, and clears the interval. When `RetirementPlanner` mounts and replaces the fallback, its new `{picker}` is unfocused and focus drops to `document.body`.
- **Reproduce:** Delay `import("./Retirement.jsx")` by 250 ms; focus `College savings` radio, press `ArrowRight`, wait 150 ms (focus lands on fallback’s `Retirement savings` radio), resolve the chunk, wait 200 ms, check `document.activeElement`.
- **Actual vs expected:** Actual: `document.activeElement === document.body`. Expected: Focus stays on the mounted `Retirement savings` radio button.
- **Suggested fix:** Mark the fallback container (`data-fallback`) and ignore `.goal-grid` elements inside it, or lift `GoalPicker` above `<Suspense>` so switching planners never unmounts the focused radio button.

### [Medium] Year-by-year table hides `Saved` (`"—"`) during staggered retirement while the second spouse is still working and contributing
- **Where:** `src/Retirement.jsx:1207`
- **What is wrong:** The table renders `{r.retired ? "—" : z(sv)}`. In a couple where one spouse retires earlier than the other, `r.retired` (`anyRet`) becomes `true` as soon as the first spouse retires, even though the second spouse is still earning wages and contributing to 401(k)/IRA/taxable accounts (`sv > 0`).
- **Reproduce:** Couple: Person 0 `age 62, retAge 62, income 0, preTax 500000`; Person 1 `age 58, retAge 67, income 90000, defPct 10, matchPct 4, otherMo 300`. Inspect `rows[0]` in the **Year by year** table.
- **Actual vs expected:** Actual: `rows[0].retired === true`, `sv === 16200` (`$16,200/yr` actually added to balances), yet the `Saved` column renders `"—"`. Expected: `$16,200` (and `"—"` only when `sv <= 0.5`).
- **Suggested fix:** Replace `{r.retired ? "—" : z(sv)}` with `{z(sv)}` (since `z(0)` already returns `"—"`).

### [Low] `splitSaving` puts $1–$7 rounding dust into "other saving" even well below the 401(k) limit (visible on the default plan)
- **Where:** `src/retireEngine.js:597-603`, `src/Retirement.jsx:994`
- **What is wrong:** `splitSaving` floors `defPct` to `0.1%` steps and puts `(annual - defActual) / 12` into `otherMo`. For any saving below the 401(k) limit that is not an exact `0.1%` of salary, `$1–$7/mo` spills into `otherMo`.
- **Reproduce:** Default retirement plan (`income: 90000`, `age: 40`). Call `savingForOdds(planDefaults(), 0, 0.85, 500)` or open **What would it take for 85% odds**.
- **Actual vs expected:** Actual: Returns `{ monthly: 1480, defPct: 19.7, otherMo: 3 }` (`$17,760/yr` is `$7,740` below the `$25,500` 401(k) cap), displaying `"$1,478/mo 401(k) + $3/mo other"` and setting "Other saving, per month" to `$3` on Apply/Lock. Expected: Keep `otherMo: 0` when total saving fits comfortably under both 401(k) caps.
- **Suggested fix:** Only spill into `otherMo` once `annual` exceeds `Math.min(LIMITS.deferral + catchUp, (p.income * MAX_DEFER_PCT) / 100)` (or round `defPct` up to `0.1%` when below the limit).

### [Low] Deceased spouse dying before claiming passes unearned delayed retirement credits (up to 124% of PIA) to the survivor
- **Where:** `src/retireEngine.js:347-352`
- **What is wrong:** `own` applies `claimFactor(ssStart[i])` unconditionally. A worker with `claimAge = 70` who dies at `60` passes `124%` of PIA to the survivor rather than the statutory `100%` PIA cap (delayed credits are only earned for months delayed past 67 while alive).
- **Reproduce:** `simulate(sanitizePlan({ hh: 2, spend: 66000, people: [{ age: 55, retAge: 67, income: 150000, claimAge: 70 }, { age: 55, retAge: 67, income: 50000, claimAge: 67 }], stress: { who: 0, age: 60 } }))`; check age-67 `ss / 12 / f`.
- **Actual vs expected:** Actual: `$4,991/mo` (`124%` of `$4,025` PIA). Expected: `$4,025/mo` (`100%` of PIA).
- **Suggested fix:** Cap the deceased spouse’s factor at `st.age < SS.fra ? 1 : claimFactor(Math.min(ssStart[d], st.age))` (or explicitly document this simplification).

### [Low] Missing React `key` prop in `RetirementPlanner` `insight` list emits a React console error in dev/tests
- **Where:** `src/Retirement.jsx:512-525`
- **What is wrong:** `join(bits)` returns an array containing unkeyed JSX fragments, logging `Warning: Each child in a list should have a unique "key" prop` in React dev mode (visible in `npm test` stderr).
- **Reproduce:** Run `npm test` and inspect stderr during `tests/ui/RetirementPlanner.test.jsx`.
- **Actual vs expected:** Actual: `console.error` warning at `RetirementPlanner`. Expected: Zero React warnings.
- **Suggested fix:** Wrap each bit in `<React.Fragment key={i}>`.

### [Low] `TopNav` theme toggle wraps onto a second row at 390 px width (desktop/fine-pointer narrow viewport)
- **Where:** `src/ui.jsx:290-325`, `src/ui.jsx:371`
- **What is wrong:** `CLAUDE.md:91` states `nav uses .tapnav to stay on one line`, but `.tapnav { gap: 0 !important }` is only active inside `@media (pointer: coarse)`. At 390 px width (`ret-default_light_390.png`, `ret-short_dark_390.png`), `gap: 22px` pushes the 38 px theme-toggle button onto its own second row, adding ~48 px of extra vertical chrome above the fold.
- **Reproduce:** Open `http://localhost:4789/#retirement` at `390×900` in Chrome.
- **Actual vs expected:** Actual: `◆ FUNDLY  Calculator  How it works  About` on line 1, moon/sun button alone on line 2. Expected: Single-row top navigation at 390 px.
- **Suggested fix:** Reduce `nav.tapnav` gap (e.g., `gap: 12px` or `10px`) inside `@media (max-width: 600px)` in `baseCss()`.

---

## Task-by-Task Detailed Verification

### Task 1: Engine math (`src/retireEngine.js`, `src/oddsWorker.js`, `src/dataFreshness.js`, `tests/crosscheck.test.mjs`)

#### 1.1 Official 2027 constants audit
Every constant in `src/retireEngine.js` was checked via live web search against published 2027 announcements:

| Constant | Value in `retireEngine.js` | Official 2027 source & status |
|---|---|---|
| 401(k) deferral / catch-up 50+ / super 60–63 | `$25,500` / `$8,500` / `$11,750` | **Confirmed** — IRS Notice 2026-66 |
| IRA limit / catch-up 50+ | `$7,500` / `$1,100` | **Confirmed** — IRS Notice 2026-66 |
| Roth IRA MAGI phase-out (single / joint) | `$158k–$173k` / `$250k–$260k` | **Confirmed** — IRS Notice 2026-66 |
| Mandatory Roth catch-up wage threshold | `$155,000` | **Confirmed** — IRS Notice 2026-66 |
| Federal brackets (single & MFJ, all 7 tiers) | Single `0/12,800/52,025/109,125/208,325/264,550/661,375`; Joint `0/25,600/104,050/218,250/416,650/529,100/793,650` | **Confirmed** — IRS Rev. Proc. 2026-35 |
| Standard deduction (single / MFJ) | `$16,600` / `$33,200` | **Confirmed** — IRS Rev. Proc. 2026-35 |
| Extra 65+ standard deduction (single / MFJ each) | `$2,100` / `$1,700` | **Confirmed** — IRS Rev. Proc. 2026-35 |
| OBBBA senior deduction (2025–2028) | `$6,000` per person, 6% phase-out above `$75k` / `$150k` | **Confirmed** — OBBBA statutory rules |
| LTCG 0%/15%/20% thresholds (single / MFJ) | `$51,050 / $563,200` and `$102,100 / $633,600` | **Confirmed** — IRS Rev. Proc. 2026-35 |
| SS wage base & PIA bend points | `$192,300`; `[1340, 8077]` | **Confirmed** — SSA 2027 COLA Fact Sheet |
| SS taxation thresholds (unindexed) | `$25k/$34k` single; `$32k/$44k` joint | **Confirmed** — IRC §86 |
| NIIT rate & thresholds (unindexed) | `3.8%` over `$200k` single / `$250k` joint | **Confirmed** — IRC §1411 |
| Medicare Part B/D IRMAA 2027 tiers (2025 MAGI) | Single `112k/141k/177k/212k/500k`; Joint `224k/282k/354k/424k/750k`; Part B `83.7/209.4/335.0/460.6/502.4`; Part D `15.4/39.7/64.0/88.3/96.4` (std Part B `$209.40`, copy says `~$209`) | **Confirmed** — CMS 2027 Medicare Part B/D Fact Sheet |
| FICA rates & additional Medicare threshold | `6.2%` / `1.45%` / `0.9%` over `$200k` / `$250k` | **Confirmed** — statutory FICA |
| IRS Uniform Lifetime Table (Pub. 590-B) | Ages `72, 73, 75, 80, 85, 90, 100, 105–120` verified | **Confirmed** for checked ages (see Could not verify for intermediate ages not individually queried) |

#### 1.2 Independent 8-scenario hand-recomputation (no engine helpers imported)

| # | Scenario | Engine vs Independent | Result |
|---|---|---|---|
| S1 | Single retiree age 67, `$2,500/mo` SS, `$60k` spend, `$6.5k` Med, 4% state tax, `$1.2M` pre-tax | `wP=$43,200.54`, `fed=$4,972.52` (exp `$4,972.52`), `state=$1,728.02` (exp `$1,728.02`), net `$66,500.00` | **PASS** |
| S2 | Couple claiming 62 (`$3,200` PIA) & 70 (`$1,000` PIA) at `t = 2` (2029, 2.5% infl, spousal excess) | `ss=$51,438.60` (exp `$51,438.60`), `fed=$4,934.97` (exp `$4,934.97`) | **PASS** |
| S3 | High-income retiree (`$260k` spend, 75% gainPct, conv) hitting NIIT at `t = 0` and IRMAA at `t = 2` | `t=0 niit=$887.67` (exp `$887.67`), `t=2 irmaa=$7,129.42` (exp `$7,129.42`) | **PASS** |
| S4 | RMD at 75 on `$1.2M` pre-tax (divisor `24.6`) + surplus reinvested | `rmd=$48,780.49` (exp `$48,780.49`), `surplus=$41,198.83` (exp `$41,198.83`) | **PASS** |
| S5 | Surviving-spouse `who = 0` dying at 70 (age 70 joint -> age 71 single, pensions & health drop, SS keeps larger) | Age 70 `ss=$54k, pen=$18k, hlth=$13k, fed=$1,852.76`; Age 71 `ss=$36k, pen=$6k, hlth=$6.5k, spend=$60k, fed=$4,086.12` | **PASS** |
| S6 | Surviving-spouse `who = 1` dying at 70, `$130k` spend, `t = 1` joint MAGI `$145,064` (`< $224k`) | `t=3 irmaa=$2,989.20` vs expected `$0.00` | **DIFF (High finding #1)** |
| S7 | Working 65–67 (`$300k` salary), retires at 68 -> IRMAA skipped while working, hits at 68 from `t - 2` wages | Working IRMAA `[0, 0, 0]`; age 68 `irmaa=$6,586.80` (exp `$6,586.80`) | **PASS** |
| S8 | Deceased spouse (`who = 0`, age 75, working `$100k` + RMD) -> `t = 2` survivor age 67 | `t=1 wages=$100k, rmd=$41,678`; `t=2 wages=$0, contrib=$0, rmd=$0` | **PASS** |

#### 1.3 Edge-case & fuzz results
- **`savingForOdds` vs `monteCarlo(500)`:** Fuzzed 8 diverse plans (single/couple, ages 30–61, super catch-up, Roth share, surviving-spouse); all 8 reached `>= 0.85` on the 500 displayed paths.
- **Hostile inputs to `sanitizePlan`:** Tested 8 malformed payloads (`null`, `undefined`, `"str"`, `[]`, `NaN`, `Infinity`, negative balances, `__proto__`, dual locks, extreme age/planTo); all yielded finite simulations and finite MC odds.
- **Mutation checks on `src/retireEngine.js` (6 mutations against `node --test "tests/**/*.test.mjs"`):**
  - M1 (`SS.bend` reverted to 2026 `[1286, 7749]`): **SURVIVED** (Medium finding #7).
  - M2 (NIIT set to `0`): **KILLED**.
  - M3 (IRMAA inflation/health growth removed): **KILLED**.
  - M4 (IRMAA top-tier `>=` changed to `>`): **KILLED**.
  - M5 (`splitSaving` `Math.floor` changed to `Math.round`): **KILLED**.
  - M6 (`savingForOdds` non-monotone grid scan removed): **KILLED**.

---

### Task 2: Retirement UI, wording, charts, and browser audit (`src/Retirement.jsx`, `src/RetirementPrint.jsx`, `src/ui.jsx`, `README.md`)

#### 2.1 User-visible string proofreading table

| Location | Current text | Proposed text | Why |
|---|---|---|---|
| `Retirement.jsx:368` | `until You is 95 (Partner will be 99)` | `until you’re 95 (Partner will be 99)` | Broken subject–verb agreement for unnamed couples when Person 0 is younger. |
| `Retirement.jsx:516` | `save $X/mo (Y% of You’s pay) instead of $Z` | `save $X/mo (Y% of your pay) instead of $Z` | Broken possessive (`You’s`) in Insight card for unnamed couples. |
| `Retirement.jsx:517` | `You retires at 69` | `you retire at 69` | Broken conjugation in Insight card for unnamed couples. |
| `Retirement.jsx:540` | `raises You’s monthly check by about 24%` | `raises your monthly check by about 24%` | Broken possessive (`You’s`) in claim-timing Insight (captured in `ret-stress_dark_1280.png`). |
| `Retirement.jsx:839` | `Sam dies at age 75 (your age 77)` (when Person 0 is named `"Alex"`) | `Sam dies at age 75 (Alex’s age 77)` | Uses hardcoded `your age` instead of `${own} age` when Person 0 has a name. |
| `Retirement.jsx:1048` | `starts benefits no earlier than You stops working` | `starts benefits no earlier than you stop working` | Broken conjugation in Social Security timing panel for unnamed couples. |
| `Retirement.jsx:1054` | `You gets / month` | `You get / month` | Broken conjugation in Social Security timing table header. |
| `Retirement.jsx:506` | `99% last until Partner is 95 (you’ll be 97)` (when surviving-spouse test is ON) | `99% last through the plan (Partner dies at 75)` | Market odds chart `aria-label` uses `untilTxt` instead of `untilDetail`, contradicting the survivor test. |
| `Retirement.jsx:813` | `Assuming 7% / 5% return` (when already retired) | `Assuming 5% return` | Pre-retirement return (`7%`) is unused when everyone is already retired (`ret-retired_dark_1280.png`). |
| `Retirement.jsx:1196` | `Lifestyle + healthcare` (table header) | `Lifestyle + healthcare (incl. IRMAA)` or footnote noting IRMAA | Neither the hero outflow breakdown, Income legend, nor Year-by-year table notes that "healthcare" includes Medicare IRMAA surcharges. |

#### 2.2 Redundancy & clutter check
- **Basis explanation appears twice:** The `Today’s $` toggle already has the sub-label `"in today’s money"`, followed immediately by a two-sentence note (`Today’s money: amounts are divided back...`), and repeated again in **How it works** (`Future vs. today’s dollars`). Acceptable on desktop, but contributes to pushing the hero below 900 px on 390 px mobile.
- **Privacy disclaimer appears twice on screen:** Directly under Share/Export in the header (`Your numbers stay in your browser...`) and again in **About → Good to know**. Worth keeping concise in the header.
- **Insight card suppression works well:** Verified the Insight card hides cleanly when it would only repeat the hero verdict (e.g., checking odds or already optimal).

#### 2.3 Charts & year-by-year table audit
- **Savings:** Stacked `X + R + P` sums to `Total` in `RTip` and matches `row.total * dfl(r.t)`. Direct band labels render cleanly; zero-only series are omitted.
- **Income:** Stacked bars (`ss + pension + earn + wP + wR + wX + gap`) align against dashed `line = (need + tax) * d`. `RTip` properly excludes `gap` from `"Total income"`. Surplus reinvestment note appears when `surplus > 1`.
- **Taxes:** `fed + state + pen` sums to `Total tax` (`row.tax * d`); `taxJump` vertical marker and explanation note match the first jump in `allRetRows` (end-of-plan row excluded).
- **Market odds:** Stacked `base (p10) + lo (p50 - p10) + hi (p90 - p50)` reconstructs `p90`, `p50`, and `p10` accurately in `MTip`.
- **Healthcare / IRMAA labelling:** Healthcare in the Hero (`+$Y healthcare`), Income legend (`total outflow (lifestyle + healthcare + tax)`), and Year-by-year table (`Lifestyle + healthcare`) does **not** indicate that Medicare IRMAA is included inside healthcare; IRMAA is only mentioned inside the collapsed **Healthcare costs** panel (`Retirement.jsx:1121`), About, Print, and CSV metadata.
- **Year-by-year table:** All columns deflate consistently by `dfl(r.t)`. Defect found: `Saved` column prints `"—"` during staggered-retirement years when one spouse is retired and the other is still contributing (Medium finding #9).

#### 2.4 Real-browser screenshot & DOM audit (headless Chrome CDP on `vite preview --port 4789 --strictPort`)
Tested 26 combinations (`ret-default`, `ret-couple`, `ret-stress`, `ret-locked`, `ret-retired`, `ret-short` at `1280×900` and `390×900` in both `light` and `dark`, plus `college-default` light at `1280×900` and `390×900`, Cloudflare beacon blocked):
- **Console / page errors:** `0` across all 26 runs.
- **Horizontal overflow:** `0` across all 26 runs (`1265/1265` on desktop, `390/390` on 390 px mobile).
- **SVG charts:** Every run rendered its Recharts SVG cleanly with valid dimensions.
- **Visual observations from inspected screenshots:**
  - `ret-default_light_390.png` & `ret-short_dark_390.png`: TopNav theme button wraps alone onto a second row at 390 px (Low finding #13), and the hero number starts below the 900 px fold on mobile.
  - `ret-stress_dark_1280.png`: Confirmed `"raises You's monthly check"` live in the Insight card; surviving-spouse banner has strong contrast and clear layout.
  - `ret-locked_light_1280.png`, `ret-retired_dark_1280.png`, `ret-short_light_1280.png`, `college-default_light_1280.png`: Crisp typography, legible contrast in both themes, no overlapping labels.

#### 2.5 Keyboard order & ARIA labels of new controls
Verified in live Chrome DOM for the new surviving-spouse controls under **Assumptions**:
- `Who dies first in the test` (`role="radiogroup"`): roving `tabIndex` (`0` on selected radio, `-1` on others), `aria-checked` updates properly, `arrowNav` attached.
- `Age at death (Partner) (type a value)` (`type="text"`) followed by `Age at death (Partner)` (`type="range"`), then `Spending after a death (type a value)` and `Spending after a death` (`type="range"`). All labelled cleanly.

---

### Task 3: College planner, app shell, PWA, docs, and test quality

#### 3.1 First-principles college 529 verification
All 14 independent first-principles checks passed to `$0.01`:
- Monthly compounding (`project`): age 0 (`$224,439.91`), age 17 (`$65,419.45`), `-5%` return (`$115,755.37`), `$1e9` huge balance (`$3,361,506,399.70`), `0%` return (`$38,800.00`).
- `COLLEGE_INFL = 0.05`: 4-year cost sum for age 4 (`yrs = 14`, `$30,990/yr`) = `$264,461.00`.
- Expected aid (30% off) + closed-form `solveMonthly`: `$581.1783/mo` hits `$185,123` exactly; returns `0` when starting balance already exceeds the goal.
- State tax benefit: NY per-return joint (`$685`) / single (`$342.50`), CO per-child joint (`$3,449.60`), IN per-return credit (`$1,500`), VT per-child credit (`$1,000`), and rate override clamping (`15%` max).
- Hostile `#p=` links: malformed base64, empty/5-child arrays rejected (`null`); out-of-range ages/money/rates/aid/names/invalid state codes cleanly clamped.

#### 3.2 Proofreading `src/College.jsx` and `index.html`
- `index.html` title, meta description, OG/Twitter tags, canonical URL (`https://fundlysavings.com/`), theme-flash inline script, and SW registration are accurate and cover both planners cleanly.
- `College.jsx` visible copy (hero, basis toggle, expected aid, state tax credit/deduction sentences, How it works, About, privacy note, PrintReport) is clear, consistent, and free of factual contradictions.

#### 3.3 Goal switching, direct links, and `ChunkBoundary`
- **Round-trip goal switching:** Verified in RTL (`task3_shell.test.jsx`): typing `"Maya"` in College -> switching to Retirement -> typing `"Jordan"` -> switching back to College restores `"Maya"` and `#p=...` -> switching back to Retirement restores `"Jordan"` and `#r=...`.
- **Direct `#r=` and `#p=` loads:** Verified both mount the right planner with the decoded plan.
- **Hash paste onto active planner:** Verified pasting a new `#p=` link while already on College remounts and loads `"PastedKid"`.
- **Lazy-chunk failure (`ChunkBoundary`):** Confirmed `ChunkBoundary` catches chunk import failures and renders `role="alert"` with a Reload button (and `Start a fresh plan` for non-chunk crashes).
- **Keyboard focus on arrow-key switch:** Found focus drop when lazy chunk resolves after 100 ms (Medium finding #8).

#### 3.4 Service Worker (`public/sw.js`)
- Strategy is safe after deploys: navigations are network-first (and commit `ddc4c3b` added `if (res.ok)` so error pages are never cached as `/index.html`), `/assets/*` (Vite content-hashed) are cache-first, other same-origin files are stale-while-revalidate, and cross-origin requests are untouched.
- Note: `CACHE` is still `"fundly-v2"` (unchanged since before `d7b32c0`). Because only the `res.ok` guard changed and existing cached `/index.html` files are overwritten on next successful navigation, not bumping `CACHE` is acceptable unless an error page was previously cached in production; bumping to `"fundly-v3"` on deploy would flush any stale shell defensively.

#### 3.5 `README.md` and `CLAUDE.md` accuracy
- All commands (`npm run dev`, `npm run build`, `npm run preview`, `npm test`, `npm run gate`, `npm run e2e`), file paths, and modelled vs unmodelled disclosures match the repo.
- `BothGoals` was removed cleanly from UI and docs (only two stale internal source comments remain at `src/College.jsx:472` and `src/Retirement.jsx:356` — non-user-facing).

#### 3.6 College & shell mutation checks (6 mutations in repo copy against existing Vitest suite)

| # | Mutation | Result | Notes |
|---|---|---|---|
| C1 | Break `College.jsx` Today’s $ deflator (`defl = () => 1`) | **SURVIVED** | Previously noted as unfixed in `2026-12-10-independent-review.md:28` |
| C2 | Ignore `aidPct` in `College.jsx` (`autoGoalNom = grossGoalNom`) | **SURVIVED** | Previously noted as unfixed in `2026-12-10-independent-review.md:28` |
| C3 | Ignore `cap` for `perReturn` state deductions in `collegeMath.js` | **KILLED** | Caught by `collegeMath.test.js` |
| C4 | Break `solveMonthly` (return `0`) in `collegeMath.js` | **KILLED** | Caught by `collegeMath.test.js` & `CollegePlanner.test.jsx` |
| C5 | Break lifetime state-tax loop in `College.jsx` (`t < 1`) | **SURVIVED** | Previously noted as unfixed in `2026-12-10-independent-review.md:28` |
| C6 | Break `App.jsx` hash-paste remount (`rev` not incremented) | **SURVIVED** | New in `ddc4c3b`; no `App.jsx` test suite exists yet |

---

### Task 4: First-time user walkthrough (skeptical 45-year-old, no finance background)

**Trust: B- · Clarity: B**

#### College planner screen (`college-default_light_1280.png`, `college-default_light_390.png`)
- **What I understood immediately:** I pick how many kids I have, pick public or private college, type each kid’s age and monthly amount, and see what the account grows to by age 18. The insight `"Every $1 you save for Child 1 grows to $1.86 by age 18 — versus $1.52 for Child 2"` immediately makes sense without jargon.
- **What I misread or hesitated on:**
  - The default view is **Future $**, showing a `$487,592` combined goal for two kids at an in-state public school. That sticker shock feels huge until I read the small print (`"That goal is the full sticker price; most families pay less"`) and notice the **Today’s $** toggle.
  - Because `8% return` is tucked inside a collapsed **Assumptions** drawer, I didn’t realize at first how optimistic 8% is for a college fund that shifts toward bonds near age 18 (the note explaining `8–10% is more aggressive (all stocks)` is hidden until I click `Edit`).
- **What I would do next:** Type my kids’ ages, click **Expected aid →**, and try the **lock to hit goal** switch to see the real monthly payment.
- **Claim that could lead to a bad financial decision:** Leaving the default **8% steady return** untouched through age 18 (without volatility or fees) can make a parent under-save for a 10–14 year horizon compared to an age-based 529 glide path (~5–6%).

#### Retirement planner screen (`ret-default_light_1280.png`, `ret-default_light_390.png`, `ret-stress_dark_1280.png`)
- **What I understood immediately:** On desktop, the hero (`$1,409,759 at retirement · age 67, 2054`) and verdict (`≈ Borderline. Lasts to age 95 at a steady return, but only 77% of 500 simulated markets did`) are plain English, and the Insight card right above gives three concrete levers (`save $1,480/mo`, `retire at 69`, or `keep lifestyle spending to about $60,500/yr`).
- **What I misread or hesitated on:**
  - **On mobile (390 px):** The entire first screen is header, buttons, privacy text, a jump banner, and the Today’s $/Future $ toggle — I had to scroll past 900 px before seeing a single projected number or verdict.
  - **`$1,478/mo 401(k) + $3/mo other`** inside **What would it take for 85% odds** (default plan): As a non-expert, why is it telling me to open an IRA or brokerage account for **$3 a month**? That looks like a glitch rather than intentional advice.
  - **`Lifestyle spending` vs `total outflow`:** Calling the input "Lifestyle spending" and explaining `"Housing, food, travel — not healthcare or taxes"` is good, once I read it — but in **Year by year**, the column says `Lifestyle + healthcare` with no hint that high-income Medicare surcharges (IRMAA) are buried inside it.
  - **Broken couple grammar (`"raises You’s monthly check"`, `"of You’s pay"`, `"You retires at"`):** Small wording bugs like these erode trust quickly on a financial calculator — if the page didn’t catch `"You’s"`, I wonder what else it missed.
- **What I would do next:** Enter my real age, salary, balances, and current 401(k) %, open **What would it take for 85% odds**, and test clicking **Apply** or pinning a baseline to see how retiring two years later changes the odds.
- **Claims/behaviors that could lead to a bad financial decision:**
  1. **Taxable vs 401(k) saving distortion (Medium finding #6):** If I’m already saving `$1,300/mo` in a brokerage account and at **87% odds**, clicking **Apply** under "What would it take for 85% odds" increases my saving to `$1,480/mo` and *lowers* my odds to `85%`, because the model ignores working-year tax savings from pre-tax 401(k) contributions and ignores annual dividend/interest tax drag in taxable accounts.
  2. **Surviving-spouse test glitches (High findings #1–#3):** If I test what happens when a spouse dies before retirement, the planner can understate median balances by 30%, suggest retiring *after* death, allow a past death age, or add thousands in phantom Medicare IRMAA surcharges for two years after widowhood.

---

## Checked and found correct

- `npm test` passes completely (`60/60` `node:test` + `56/56` Vitest = `116/116`); `npm run build` succeeds in a clean copy.
- All 2027 IRS Notice 2026-66, IRS Rev. Proc. 2026-35, SSA 2027 COLA Fact Sheet, CMS 2027 Medicare IRMAA, OBBBA senior deduction, and checked IRS Pub. 590-B ULT constants match official published 2027 figures.
- 7 of 8 independent hand-recomputed retirement scenarios (S1–S5, S7–S8) match the engine to `$0.01`.
- 5 of 6 engine mutations (NIIT, IRMAA growth, IRMAA top-tier boundary, `splitSaving` floor, `savingForOdds` non-monotone fallback) are killed by `tests/crosscheck.test.mjs`.
- All 14 independent first-principles college 529 checks pass, and `College.jsx` / `collegeMath.js` are clean across negative returns, state tax rate editing, credit-state notes, and hostile `#p=` links.
- 26 real-browser renders (1280 px and 390 px, light and dark) produced zero console errors, zero horizontal overflow, and cleanly rendered SVGs.
- Goal switching preserves typed inputs across College ↔ Retirement, direct `#p=`/`#r=` links load accurately, pasting a new hash onto the active planner remounts it, `StaleNote` activates cleanly on Jan 1, 2028, and `public/sw.js` guards `/index.html` caching with `res.ok`.

---

## Could not verify

- **Intermediate IRS Uniform Lifetime Table divisors** (ages `74, 76–79, 81–84, 86–89, 91–99, 101–104`) and **all 50 states + DC 529 tax rules / College Board 2026–27 sticker costs**: not individually verified against each state’s 2026 statute or the full College Board PDF table.
- **`npm run e2e` (`tests/e2e/college-chart.e2e.mjs`)**: Playwright is not installed locally in this Windows environment (`no local playwright`), so the Playwright script itself was not executed (browser checks were run via headless Chrome CDP directly instead).
- **One-page Letter PDF print pagination & live Service Worker / Cloudflare deployment:** Physical print pagination (`@media print`) and live Cloudflare Worker routing (`wrangler.jsonc` custom domain routes, whether Cloudflare Web Analytics sees URL hashes, and real SW upgrade behavior across deploys) cannot be verified in this local review setup.
