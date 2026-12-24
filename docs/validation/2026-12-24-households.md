# 30 households checked against a second calculator, Dec 24, 2026

`python3 scripts/households.py <this file>` rebuilds it. The second calculator is written from the 2027 federal
figures (Rev. Proc. 2026-35, CMS IRMAA, SSA) and 2026 state figures, and imports nothing from `src/`. Fundly supplies
how much it withdraws; the check is the tax, benefits and cash on those amounts, in the first year only. Both assume
the same gains share (25%), dividends (1.5%), interest (0.5%) and IRMAA lookback estimate. The same person wrote much
of Fundly and this check, so a CPA checking a few households would be the truly independent test.

32 households, 256 comparisons, 256 within $2, 0 different.

## Households

| ID | Household | Order | Spending | Balances (pre-tax / taxable) | Federal: expected / Fundly | State: expected / Fundly |
|---|---|---|---|---|---|---|
| MN-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,165 / 1,165 | 507 / 507 |
| MN-2 | Couple, 66 and 64, pension | conv | 90,000 | 1,200,000 / 0 | 8,221 / 8,221 | 3,319 / 3,319 |
| MN-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 47,548 / 47,548 | 17,658 / 17,658 |
| MN-4 | Single, 57, early retiree | conv | 55,000 | 900,000 / 0 | 10,433 / 10,433 | 4,517 / 4,517 |
| MN-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 5,023 / 5,023 |
| CO-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,050 / 1,050 | 0 / 0 |
| CO-2 | Couple, 66 and 64, pension | smart | 90,000 | 1,200,000 / 0 | 7,668 / 7,668 | 1,030 / 1,030 |
| CO-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 47,122 / 47,122 | 8,142 / 8,142 |
| CO-4 | Single, 57, early retiree | smart | 55,000 | 900,000 / 300,000 | 0 / 0 | 193 / 193 |
| CO-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 3,291 / 3,291 |
| PA-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,050 / 1,050 | 0 / 0 |
| PA-2 | Couple, 66 and 64, pension | prop | 90,000 | 1,200,000 / 0 | 7,768 / 7,768 | 0 / 0 |
| PA-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 46,796 / 46,796 | 841 / 841 |
| PA-4 | Single, 57, early retiree | prop | 55,000 | 900,000 / 20,000 | 9,381 / 9,381 | 2,588 / 2,588 |
| PA-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 3,684 / 3,684 |
| IL-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,050 / 1,050 | 0 / 0 |
| IL-2 | Couple, 66 and 64, pension | conv | 90,000 | 1,200,000 / 0 | 7,527 / 7,527 | 0 / 0 |
| IL-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 46,819 / 46,819 | 1,363 / 1,363 |
| IL-4 | Single, 57, early retiree | conv | 55,000 | 900,000 / 0 | 8,971 / 8,971 | 0 / 0 |
| IL-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 5,056 / 5,056 |
| FL-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,050 / 1,050 | 0 / 0 |
| FL-2 | Couple, 66 and 64, pension | smart | 90,000 | 1,200,000 / 0 | 7,768 / 7,768 | 0 / 0 |
| FL-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 46,758 / 46,758 | 0 / 0 |
| FL-4 | Single, 57, early retiree | smart | 55,000 | 900,000 / 300,000 | 0 / 0 | 0 / 0 |
| FL-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 0 / 0 |
| CA-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,050 / 1,050 | 0 / 0 |
| CA-2 | Couple, 66 and 64, pension | prop | 90,000 | 1,200,000 / 0 | 7,622 / 7,622 | 696 / 696 |
| CA-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 47,409 / 47,409 | 14,544 / 14,544 |
| CA-4 | Single, 57, early retiree | prop | 55,000 | 900,000 / 20,000 | 10,497 / 10,497 | 6,135 / 6,135 |
| CA-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 2,426 / 2,426 |
| CA-6 | Single, 76, above the credit phase-out | conv | 260,000 | 4,000,000 / 800,000 | 61,551 / 61,551 | 19,011 / 19,011 |
| FL-6 | Couple, both 68, senior deduction phasing out | conv | 150,000 | 2,800,000 / 0 | 16,423 / 16,423 | 0 / 0 |

## Differences

| ID | Item | Expected | Fundly | $ | % | Why |
|---|---|---|---|---|---|---|
