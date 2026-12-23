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
- MN thresholds and UT thresholds match what the search showed; the MN figures are on revenue.state.mn.us per secondary pages.

## Known gaps

- ME phases the pension deduction out at higher income (threshold $125,000 single). The full rule was not confirmed, so it is still not modelled; high-income Maine plans show slightly less tax than due.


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
- HI: employer-funded pensions exempt, elective 401(k) money taxed. The exemption for employer-match money is not modelled.
- IL, IA (55+), MS, PA: retirement income exempt, as the engine treats it.
- MN, UT: thresholds seen on legislature or secondary pages, not re-derived from a department form.

## Not checked

States with no rule in the file (for example AZ, CA, DC, ID, IN, KS, MA, MO, NE, ND, OH, OR, NC). They get no exclusion and no Social Security tax, so any break missed there shows slightly more tax, not less.
