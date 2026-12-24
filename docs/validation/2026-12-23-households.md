# 30 households checked against a second calculator, Dec 23, 2026

`python3 scripts/households.py <this file>` rebuilds it. The second calculator is written from the 2027 federal
figures (Rev. Proc. 2026-35, CMS IRMAA, SSA) and 2026 state figures, and imports nothing from `src/`. Fundly supplies
how much it withdraws; the check is the tax, benefits and cash on those amounts, in the first year only. Both assume
the same gains share (25%), dividends (1.5%), interest (0.5%) and IRMAA lookback estimate. The same person wrote much
of Fundly and this check, so a CPA checking a few households would be the truly independent test.

30 households, 240 comparisons, 229 within $2, 11 different.

## Households

| ID | Household | Order | Spending | Balances (pre-tax / taxable) | Federal: expected / Fundly | State: expected / Fundly |
|---|---|---|---|---|---|---|
| MN-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,191 / 1,191 | 514 / 621 |
| MN-2 | Couple, 66 and 64, pension | conv | 90,000 | 1,200,000 / 0 | 8,237 / 8,237 | 3,328 / 3,437 |
| MN-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 47,555 / 47,555 | 17,662 / 17,830 |
| MN-4 | Single, 57, early retiree | conv | 55,000 | 900,000 / 0 | 10,433 / 10,433 | 4,517 / 4,517 |
| MN-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 5,023 / 5,023 |
| CO-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,050 / 1,050 | 0 / 0 |
| CO-2 | Couple, 66 and 64, pension | smart | 90,000 | 1,200,000 / 0 | 7,723 / 7,723 | 1,050 / 1,433 |
| CO-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 47,128 / 47,128 | 8,143 / 8,258 |
| CO-4 | Single, 57, early retiree | smart | 55,000 | 900,000 / 300,000 | 0 / 0 | 194 / 216 |
| CO-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 3,291 / 3,335 |
| PA-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,050 / 1,050 | 0 / 0 |
| PA-2 | Couple, 66 and 64, pension | prop | 90,000 | 1,200,000 / 0 | 7,768 / 7,768 | 0 / 0 |
| PA-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 46,796 / 46,796 | 841 / 841 |
| PA-4 | Single, 57, early retiree | prop | 55,000 | 900,000 / 20,000 | 9,381 / 9,381 | 2,588 / 2,588 |
| PA-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 3,684 / 3,684 |
| IL-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,050 / 1,050 | 0 / 0 |
| IL-2 | Couple, 66 and 64, pension | conv | 90,000 | 1,200,000 / 0 | 7,527 / 7,527 | 0 / 0 |
| IL-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 46,813 / 46,813 | 1,361 / 1,216 |
| IL-4 | Single, 57, early retiree | conv | 55,000 | 900,000 / 0 | 8,971 / 8,971 | 0 / 0 |
| IL-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 5,056 / 5,056 |
| FL-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,050 / 1,050 | 0 / 0 |
| FL-2 | Couple, 66 and 64, pension | smart | 90,000 | 1,200,000 / 0 | 7,768 / 7,768 | 0 / 0 |
| FL-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 46,758 / 46,758 | 0 / 0 |
| FL-4 | Single, 57, early retiree | smart | 55,000 | 900,000 / 300,000 | 0 / 0 | 0 / 0 |
| FL-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 0 / 0 |
| CA-1 | Single, 67, modest | conv | 45,000 | 600,000 / 0 | 1,081 / 1,081 | 0 / 136 |
| CA-2 | Couple, 66 and 64, pension | prop | 90,000 | 1,200,000 / 0 | 7,645 / 7,645 | 704 / 862 |
| CA-3 | Single, 76, high income | conv | 220,000 | 3,000,000 / 800,000 | 47,416 / 47,416 | 14,548 / 14,706 |
| CA-4 | Single, 57, early retiree | prop | 55,000 | 900,000 / 20,000 | 10,497 / 10,497 | 6,135 / 6,135 |
| CA-5 | Couple, one retired at 63, one working | conv | 80,000 | 1,200,000 / 0 | 10,520 / 10,520 | 2,426 / 2,426 |

## Differences

| ID | Item | Expected | Fundly | $ | % | Why |
|---|---|---|---|---|---|---|
| MN-1 | State tax | 514 | 621 | +107 | +20.8% | Fundly leaves out Minnesota’s extra 65+ deduction (charges more) and the phase-down of the standard deduction above $244,400 (charges less). |
| MN-2 | State tax | 3,328 | 3,437 | +109 | +3.3% | Fundly leaves out Minnesota’s extra 65+ deduction (charges more) and the phase-down of the standard deduction above $244,400 (charges less). |
| MN-3 | State tax | 17,662 | 17,830 | +168 | +1.0% | Fundly leaves out Minnesota’s extra 65+ deduction (charges more) and the phase-down of the standard deduction above $244,400 (charges less). |
| CO-2 | State tax | 1,050 | 1,433 | +383 | +36.4% | Colorado starts from federal taxable income, so the extra 65+ and senior deductions lower it. Fundly gives only the basic deduction, so it charges more. |
| CO-3 | State tax | 8,143 | 8,258 | +114 | +1.4% | Colorado starts from federal taxable income, so the extra 65+ and senior deductions lower it. Fundly gives only the basic deduction, so it charges more. |
| CO-4 | State tax | 194 | 216 | +22 | +11.4% | Colorado starts from federal taxable income, so the extra 65+ and senior deductions lower it. Fundly gives only the basic deduction, so it charges more. |
| CO-5 | State tax | 3,291 | 3,335 | +44 | +1.3% | Colorado starts from federal taxable income, so the extra 65+ and senior deductions lower it. Fundly gives only the basic deduction, so it charges more. |
| IL-3 | State tax | 1,361 | 1,216 | -145 | -10.6% | Fundly leaves out the $1,000 65+ exemption (charges more) and the loss of exemptions above $250,000 single or $500,000 joint (charges less). |
| CA-1 | State tax | 0 | 136 | +136 | +0.0% | Fundly leaves out California’s extra 65+ credit (charges more) and the credit phase-out at high income. |
| CA-2 | State tax | 704 | 862 | +158 | +22.5% | Fundly leaves out California’s extra 65+ credit (charges more) and the credit phase-out at high income. |
| CA-3 | State tax | 14,548 | 14,706 | +158 | +1.1% | Fundly leaves out California’s extra 65+ credit (charges more) and the credit phase-out at high income. |
