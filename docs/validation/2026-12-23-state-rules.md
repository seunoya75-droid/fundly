# State retirement rules check, Dec 23, 2026

First pass over `src/stateRetirement.js`. The planner's first year is 2027.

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
- MN thresholds and UT thresholds match what the search showed; the MN figures are on revenue.state.mn.us per secondary pages.
- AL ($6,000), CO and MT: only summaries or older official pages were seen. Left as they were.

## Known gaps

- ME phases the pension deduction out at higher income (threshold $125,000 single). The full rule was not confirmed, so it is still not modelled; high-income Maine plans show slightly less tax than due.

## Not yet checked against official sources

AL, AR, CO, CT, DE, HI, IL, IA, KY, LA, MN, MS, MT, NJ, NM, NY, OK, PA, UT, VA, and states with no rule in the file.
