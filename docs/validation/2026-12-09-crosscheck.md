# Cross-check: Fundly against independent arithmetic and published figures

First written 2026-12-09. Last brought up to date with the engine on 2026-12-23 (see History at the end).

Run by `tests/crosscheck.test.mjs` (part of `npm test`). Each expected value is written out independently of the
engine's own code, from a published table or a closed-form formula, so a bug that is consistent inside the engine
still fails here.

**What this is not.** The sandbox this was built in cannot reach third-party calculators, so nothing here compares
Fundly to another product's output. Section "Outside comparison" below records that check, run separately.

## What is checked

| Area | Reference | Case |
| --- | --- | --- |
| Social Security PIA | SSA 90/32/15 bend-point formula; 2027 bend points $1,340 / $8,077 (SSA notice, Federal Register Oct 26 2026) | $60k career → AIME $5,000; earnings above the wage base capped |
| Claiming age | SSA early/delayed reduction table (FRA 67) | 62 → 70%, 63 → 75%, 64 → 80%, 65 → 86.67%, 66 → 93.33%, 68 → 108%, 69 → 116%, 70 → 124% |
| Spousal benefit | SSA spousal reduction table | 62 → 65%, 63 → 70%, 64 → 75%, 65 → 83.3%, 66 → 91.7% of the half-PIA |
| Federal tax | Hand-worked from the 2027 brackets | Single $100k → $12,889.50; joint $200k → $25,779 |
| Net investment income tax | IRC §1411: 3.8% of the lesser of gains and MAGI over $200k / $250k | four cases, threshold not indexed |
| Medicare IRMAA | CMS 2027 fact sheet (2025 MAGI) | every tier boundary, single and joint; thresholds indexed |
| Required distributions | IRS Uniform Lifetime Table | age 75 on $1,000,000 → ÷ 24.6 |
| Compound growth | Closed-form finance formulas | lump sum at 7%/12 for 40 years; $500/month ordinary annuity for 30 years |
| College 529 | Future-value formula | $5,000 + $300/month at 6% for 10 years |
| Surviving spouse | Rules in the Social Security Act and IRS filing rules | survivor keeps the larger check, smaller stops; pension and healthcare of the deceased stop; spending falls to the survivor %; joint return in the year of death, single after |
| Data freshness | Calendar | fails once the date passes the last year the tables cover |

Every new check was mutation-tested: breaking the code it covers (NIIT off, survivor keeps only own check, no
spending cut, IRMAA ignored, pension continues, stays a joint filer) makes at least one test fail.

## Where the model is deliberately simpler than the real rules

- **Survivor benefit:** claimed once, and an early claim locks its reduction for life (71.5% at 60 rising to 100% at 67).
  If the deceased's check is the bigger one, the survivor waits for full retirement age instead; before 67 it never
  starts while the survivor is still working. The survivor then gets the larger of that check and their own. The 82.5% floor
  for a spouse who claimed early is applied. A pension stops by default; a share can be set to continue. It is a what-if,
  not a probability.
- **IRMAA:** uses income from two years earlier. For the first two years, someone already retired uses that year's own
  income; otherwise a pre-withdrawal estimate stands in. Applies per retired person aged 65+. Counts Part B and Part D
  surcharges, not the base premiums.
- **NIIT and investment income:** the 3.8% tax applies to realized gains, dividends and interest.
- **State tax:** with no state chosen, one flat rate on wages, pensions, withdrawals and realized gains, with Social
  Security left out. With a state chosen, its 2026 brackets and standard deduction (single or joint, indexed at
  inflation) plus a simplified version of its main retirement exclusion and Social Security rule. Most state credits,
  phase-outs and government-pension rules are left out.
- **State rules:** on Dec 9 the retirement exclusions and Social Security rules in `src/stateRetirement.js` came only
  from summary websites. They were checked on Dec 23; `2026-12-23-state-rules.md` says which were checked against
  official sources, which still rest on summaries, and which small breaks are left out.
- **Long-term care, Roth conversions, home equity, part-time work:** not modelled.

## Outside comparison (run 2026-12-23)

Each scenario was run through an outside source. Differences under about 3% are expected from the
simplifications above; larger ones are worth a look.

| # | Scenario | Compare against | Fundly | Other | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | Born 1986, $90k salary to 67, claim at 67 | SSA Quick Calculator, then ssa.gov/myaccount if available | $3,177/mo (2027 $) | SSA Quick Calculator $3,109 (2026 $) | +2.2%; partly the dollar year |
| 2 | Same, claim at 62 and at 70 | SSA Quick Calculator | $2,224 at 62 · $3,940 at 70 | SSA $2,134 at 62 and 1 month · $3,898 at 70 | +4.2% and +1.1%; SSA stops earnings at claim, this scenario works to 67 |
| 3 | Couple, one earner $140k, one $60k, both claim 67 | SSA spousal-benefit rules or a planner | $3,900 and $2,377; spousal top-up $0 (half of $3,900 is below $2,377) | SSA $3,850 and $2,332 (2026 $); no top-up | +1.3% and +1.9% |
| 4 | $1.2M pre-tax, age 75 | Any RMD calculator | $48,780 (÷ 24.6) | investor.gov $48,780.49 | match |
| 5 | Retired couple, $120k income, 2027 rules | A federal tax calculator set to the 2027 brackets | $9,904 federal if both under 65, $8,056 if both 65+ ($86,800 taxable after the 2027 joint standard deduction) | Recomputed by hand from reported 2027 figures: same | no outside 2027 calculator was used |
| 6 | Single, $300k MAGI at 67 | CMS IRMAA table | $548.90/mo per person (Parts B and D surcharges, single filer) | CMS 2027 fact sheet $460.60 + $88.30 = $548.90 | match |
| 7 | Default 40-year-old plan | One free retirement calculator, e.g. a brokerage's | $1.47M at 67 in today's $ ($2.87M future $); 88% odds; $60k/yr target | Own formula: $2.88M / $1.48M. FIRECalc odds: 100% historical; random returns 80% (mean 6%), 100% (mean 7%) | FIRECalc has no taxes or extra health inflation; rough check only |
| 8 | One child, age 5, $300/month, 6% | Any 529 calculator | $70,634 balance ($46,800 contributed) | investor.gov $70,634.20 | match |

## History

- **2026-12-09:** first version. At that date state tax was one flat rate with no state Social Security rules, taxable
  dividends and interest were not taxed, and the survivor 82.5% floor was not modelled. Default plan (row 7): $66k/yr
  target, $1.41M at 67 in today's $, 77% odds.
- **2026-12-23:** limitations updated to match the engine; row 7 updated for the new example plan. No new outside
  comparisons were run.
- **2026-12-23 (later):** outside comparison run and recorded above. FIRECalc inputs: $155,000 saved, $18,600 a year added,
  retire 2054, 55 years, $69,600 spending, $38,100 Social Security; random mode 11% variability, 2.5% inflation, no fee.
- **2026-12-23 (T. Rowe Price Retirement Income Calculator, guest):** $90,000 salary, $155,000 saved (90% in retirement
  accounts), $18,600 a year, moderate 60/40, retire 67, $70,000 living expenses: 95% success (97% with its own
  defaults of retire 65 and $58,453). It claims Social Security at 70, plans to 92 and works out taxes itself.

