# State retirement rules check, Dec 23, 2026

Two passes over `src/stateRetirement.js`. The planner's first year is 2027.

## Changed (official source)

| State | Was | Now | Source |
|---|---|---|---|
| GA | $65,000 from 65 | $70,000 from 65 (from 2027) | gov.georgia.gov press release on HB 463, May 11, 2026 |
| MD | $41,200 (2025) | $40,600 (2026) | services.marylandcomptroller.gov, KB0010012 |
| ME | $48,216 (2025) | $49,824 (2026) | maine.gov 2026 Form 1040ES-ME worksheet |
| RI | Social Security relief only from 67 | No age test from 2027 | tax.ri.gov ADV 2026-24 |
| SC | Only $3,000 / $10,000 | $3,000 before 65; $15,000 of any income from 65 | dor.sc.gov, S.C. Code 12-6-1170; dor.sc.gov FAQ |
| VT | $50,000 / $65,000, indexed | $55,000 / $70,000, fixed | 32 V.S.A. 5830e (2025, No. 71) |
| WV | $8,000 on top of exempt Social Security | $8,000 less the Social Security left out | tax.wv.gov senior citizen modification page |

## Looked at, not changed

- MI ($67,610 / $135,220, michigan.gov) and WI ($24,000 from 67, revenue.wi.gov) match.
- MN and UT thresholds: confirmed in the third pass below.

## Second pass (same day)

| State | Was | Now | Source |
|---|---|---|---|
| CT | Straight-line phase-out | Fixed steps: 85, 70, 55, 40, 25, 10, 5, 2.5% | cga.ct.gov OLR 2025-R-0152, table 1 |
| DE | Pension and withdrawals only, from 60 | Also interest and gains from 60; $2,000 of pension before 60 | revenue.delaware.gov FAQ; 30 Del. C. 1106 |
| MT | $5,500, not indexed | $5,660 (2025), indexed | revenue.mt.gov 2025 Form 2 instructions |

Matched and unchanged:

- AL: $6,000 from 65 (2025 Schedule RS). Secondary reports of a rise to $12,000 are not borne out by the forms; a 2026 bill (SB225) still quotes $6,000.
- AR $6,000, KY $31,110, LA $12,000 indexed, NJ tiers, NM $100,000 / $150,000, NY $20,000, VA $12,000 with reduction: match state pages or statute.
- CO: $20,000 / $24,000 and the Social Security rule match tax.colorado.gov. HB26-1062 (removing the cap) did not pass.
- OK: $10,000. HB2194 (raising it to $20,000) stalled in the Senate.
- HI: employer-funded pensions exempt, elective 401(k) money taxed (employer match: see the third pass).
- IL, IA (55+), MS, PA: retirement income exempt, as the engine treats it.
- MN, UT: see the third pass.

## Third pass (same day): the four open gaps

| State | Was | Now | Source |
|---|---|---|---|
| ME | No income limit on the pension deduction | Shrinks evenly over $100,000 of federal AGI above $125,000 single / $250,000 joint (indexed) | 36 M.R.S. 5122(2)(M-3), legislature.maine.gov; MRS 2025 law changes |
| HI | All pre-tax withdrawals taxed | Employer-funded share exempt from 59½ | Tax Information Release 96-5, files.hawaii.gov |

How Hawaii is modelled: the planner tracks how much of each person's pre-tax balance came from employer money, with its growth. Today's balance is counted as the person's own, since its source is unknown. The age 59½ start is our cautious reading; the administrative rule (HAR 18-235-7-03) could not be fetched.

Confirmed, no change:

- MN: $86,410 single / $110,780 joint, 2026 Schedule M1M instructions, revenue.state.mn.us. The alternate method is still left out.
- UT: $54,000 single / $90,000 joint, 2.5 cents per dollar, Utah Code 59-10-1042, le.utah.gov.

States with no rule, checked for general breaks on private retirement income:

- AZ, DC, ID, IN, KS, MA, NE, ND, NC: none for private 401(k), IRA or pension money. Breaks there are for government or military pensions, or are small age-based exemptions. CA: none. OR: the retirement income credit ended for 2026 (ORS 316.157). These rest mostly on state-by-state summaries, with official pages for ID and OR.
- MO: up to $6,000 per person of private retirement income, only at low income ($25,000 single / $32,000 joint before it shrinks), dor.mo.gov. Left out on purpose.
- OH: a credit of up to $200 per return, plus $50 from 65, under $100,000 of income (R.C. 5747.055, codes.ohio.gov). Left out on purpose.

MO, OH and the age-based exemptions are left out under the file's rule on small income-tested breaks and credits, so those plans can show slightly more tax than due.

## Found by the 30-household check, same day
- California's brackets and standard deduction were older than the FTB's 2026 amounts. Updated (FTB Tax News, Oct 2026).
- California's extra 2.5% on early withdrawals was missing. Added (FTB 3805P).
- Pennsylvania taxes pay before 401(k) and IRA contributions; the plan was taking them out first. Fixed (PA PIT guide).
- Still simplified, see `2026-12-23-households.md`.
