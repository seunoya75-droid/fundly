# Ship checklist (owner steps)

Everything the sandbox can verify has been verified on the `retirement-planner` branch. These steps need you.

## 1. Cloudflare domain (2 minutes)
1. Cloudflare dashboard → Workers & Pages → the `fundly` Worker → Settings → Domains & Routes.
2. Confirm `fundlysavings.com` is attached to this Worker (not an older Pages project).
   **2026-12-10 (verified via Cloudflare API/MCP):** `fundlysavings.com` is bound as an enabled production Worker Custom Domain directly on the `fundly` Worker, with no Pages projects on the account.
3. Open the branch preview `https://retirement-planner-fundly.seunoya75.workers.dev` and confirm both planners load.

## 2. Analytics and URL hashes (5 minutes) — decides whether the privacy wording is exactly true
The plan travels in the URL hash (`#p=`, `#r=`). Cloudflare's docs say the beacon collects page-load timings; they do not say
whether it strips the `#fragment` from the page URL it reports. Test it:
1. Visit `https://fundlysavings.com/#p=PRIVACYTEST12345` once from a normal browser (no ad blocker).
2. Wait about 10 minutes, then Cloudflare → Web Analytics → your site → Pages (top paths).
3. If `PRIVACYTEST12345` appears anywhere, the beacon is reporting hashes. Then either (a) remove the beacon, or
   (b) change the "Private by design" lines (both planners) to say analytics counts visits and may see the link you open.
4. If it does not appear, the wording stands. Record the date and result here:
   **2026-12-10 (reported by the external reviewer, not reproduced in the build sandbox):** `beacon.min.js` v2026.10.1 and a live Chrome capture of the `/cdn-cgi/rum` request showed the `#hash` stripped; the privacy wording stands. Re-run the marker test above once after deploy to confirm on the live site.

## 3. By-hand comparison (30 minutes)
`docs/validation/2026-12-09-crosscheck.md` → "Still to do by hand". The Fundly column is filled in; run each scenario
in the named outside tool and write the number in "Other". Differences over about 3% are worth a look; send them to me.

## 4. Five-person usability test
`docs/user-test/plan.md` is the script; `docs/user-test/results-template.md` is the sheet to fill in per person.

## 5. Ship
Say "ship it". Then: `git fetch`, check `origin/main`, fast-forward merge, `npm run build`, push. Pushing `main` deploys to production.
