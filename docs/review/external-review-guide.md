# External review guide: Gemini / Antigravity CLI

Purpose: get a second, independent review of Fundly from a different model family, so
that the reviewer does not share Claude's blind spots. Follow this guide exactly. The
reviewer must be **read-only**, must never touch `main`, and must back every finding with
evidence it produced itself.

---

## 1. What to give the reviewer

Give it the **repository on the branch `retirement-planner`** (not a pasted summary).

| Item | Why |
|---|---|
| The repo checked out at branch `retirement-planner` (HEAD shown by `git rev-parse --short HEAD`) | It must read and run the real code |
| `CLAUDE.md` (in the repo root) | The intended behavior and glossary. A finding is a **deviation from this, from the law/published tables, or from basic arithmetic** |
| `README.md` | The public claims the code must live up to |
| `docs/validation/2026-12-09-crosscheck.md` | What was already cross-checked, plus the by-hand comparison checklist |
| `docs/audits/*.md` | Earlier audits: do not re-report anything listed there as fixed |
| The baseline commit `d7b32c0` | Everything before it had an earlier independent review. Everything after it (`git diff d7b32c0 HEAD`) has had less scrutiny: **weight your attention there** |

Safe ways to hand it over:

```bash
# Option A: Antigravity / Gemini CLI run inside a throwaway clone (recommended)
git clone --branch retirement-planner --single-branch <repo-url> /tmp/fundly-review
cd /tmp/fundly-review && npm ci

# Option B: a zip with no history needed beyond the baseline
git archive --format=zip -o fundly-review.zip HEAD
```

Do **not** give it credentials, deploy tokens, or push access. A throwaway clone with a
read-only remote (or no remote) is the right setup.

### Commands the reviewer may run

```bash
npm test                 # node:test engine + cross-checks, then Vitest (about 110 tests)
npm run build
npx vite preview --port 4789 --strictPort     # then drive it with Playwright
npm run e2e              # college chart y-scale, needs a running preview
```

Playwright note for sandboxes: block `**cloudflareinsights**` requests and use
`waitUntil: "domcontentloaded"`, otherwise `load` stalls.

---

## 2. Ground rules to state up front

1. **Read-only.** Do not edit, commit, or push anything in the checkout. Scratch scripts go
   in a separate temp directory. To test a mutation, copy the repo first.
2. **Never touch `main`**, never run `git push`, never run `wrangler`.
3. **Evidence or it did not happen.** Every finding needs a reproducing input and the
   actual vs expected output, or a quoted line of text plus the rule it breaks. If you could
   not run it, put it under "Could not verify".
4. **Do not trust the docs or the tests as proof.** Compare numbers to the official sources
   (SSA, IRS, CMS) and to your own arithmetic, not to what the engine prints.
5. **No style nits** unless they cause confusion for a layperson. No feature requests.
6. Say plainly when an area is clean.

---

## 3. Scope and rubric

Score each area **A-F**, give two lines of justification, then list findings.

### A. Retirement engine math (`src/retireEngine.js`, `src/oddsWorker.js`)
- 2027 tax constants: brackets, standard deduction, LTCG thresholds, senior deduction,
  Social Security taxation thresholds, FICA, IRA/401(k) limits, NIIT thresholds, IRMAA tiers
  (CMS 2027), the Uniform Lifetime Table, RMD start ages (73/75 by birth year).
- SS: PIA bend points, early/late claiming factors, spousal benefit, survivor logic.
- Surviving-spouse test: who is alive when, filing status flip, pension and healthcare of the
  deceased stopping, spending scale, age off-by-one.
- IRMAA lag (income two years earlier) and who it applies to; NIIT on realized gains only.
- Saving solver (`savingForOdds`, `splitSaving`): does the answer really give 85% on the
  displayed paths? Is success monotone in saving? What happens at age 60+, income 0,
  already retired, already collecting?
- Hostile share links (`#r=` and `#p=`): NaN, strings, huge or negative numbers.

### B. Retirement UI, wording and charts (`src/Retirement.jsx`, `src/RetirementPrint.jsx`)
- Every visible string: grammar, jargon, contradictions with the engine, couples wording.
- Redundancy and clutter: the same fact twice on one screen.
- Charts: series sum to the totals shown, units, legends, tooltips, Today's $ vs Future $.
- Screenshots at 1280 and 390 px wide, light and dark, in these states: default, couple,
  surviving-spouse test on, lock on, already-retired, plan that runs out.

### C. College planner (`src/College.jsx`, `src/collegeMath.js`)
- Monthly compounding, 5%/yr cost inflation, aid, closed-form lock-to-goal, state 529 tax
  benefit (joint filing, caps), negative returns, chart y-scale.

### D. App shell and PWA (`src/App.jsx`, `public/sw.js`, `index.html`)
- Goal switching restores each planner's hash; lazy chunk failure message; service worker
  caching strategy and cache versioning.

### E. Tests and docs
- Do the tests assert what their names claim? Copy the repo, break a behavior, and confirm a
  test fails. Report tests that stay green.
- Are README and CLAUDE.md claims true (commands, test counts, modelled vs not modelled)?

### F. Product and trust
- Would a non-expert understand the answer and what to do next? Are the limits of the model
  honest and visible? Any claim that could mislead a person making a financial decision?

---

## 4. Required output format

```
## Summary
Overall grade, grade per area A-F, one paragraph.

## Findings (most severe first)
### [High|Medium|Low] <title>
- Where: file:line (or screen + state)
- What is wrong: ...
- Reproduce: exact input / steps
- Actual vs expected: ...
- Suggested fix: ...

## Checked and found correct
- ...

## Could not verify
- ...
```

Severity: **High** = wrong numbers or a crash shown to users, or a misleading claim.
**Medium** = reachable edge-case bug or clearly confusing wording. **Low** = polish.

---

## 5. Ready-to-paste prompts

Run them as **separate sessions** (smaller context, sharper results). Paste the shared
preamble first, then one task.

### Shared preamble

```
You are an independent, skeptical code and product reviewer. The repository in the current
directory is Fundly, a free browser-only savings calculator (a college 529 planner and a
retirement planner). Branch: retirement-planner. Read CLAUDE.md and README.md fully before
anything else; they define intended behavior.

Rules: read-only. Do not edit, commit or push in this checkout; put scratch files in a
separate temp directory; to test a mutation, copy the repo first. Never touch main. Every
finding needs a reproducing input and actual vs expected output (or a quoted string and the
rule it breaks). Do not report what you could not demonstrate; list it under "Could not
verify". No style nits, no feature requests. Say plainly when an area is clean.
Use the output format: Summary with grades, Findings (severity High/Medium/Low, file:line,
what is wrong, reproduce, actual vs expected, suggested fix), Checked and found correct,
Could not verify.
Everything up to commit d7b32c0 was reviewed before; focus most on `git diff d7b32c0 HEAD`.
Do not re-report items marked fixed in docs/audits/.
```

### Task 1: engine math

```
Scope: src/retireEngine.js, src/oddsWorker.js, src/dataFreshness.js, tests/crosscheck.test.mjs.
1. Verify every tax and benefit constant against official 2027 sources (IRS announcements,
   SSA, CMS IRMAA 2027 tiers, IRS Uniform Lifetime Table). List any you cannot confirm.
2. Recompute by hand (write your own independent script, not importing the engine's helpers)
   at least 8 scenarios: single retiree at 67 with SS + pre-tax withdrawals; couple with one
   claiming at 62 and one at 70; a high-income retiree hitting IRMAA and NIIT; RMD at 75; the
   surviving-spouse test for both who=0 and who=1. Compare totals to the engine's rows.
3. Try to break: ages off-by-one, a deceased person's wages/RMD/healthcare, IRMAA for people
   still working, the saving solver's monotonicity, rounding that leaves the locked plan just
   below 85%, hostile hash input through sanitizePlan.
4. Run npm test. Then copy the repo and apply 6 mutations to the copy to prove the cross-check
   tests guard the behavior they name.
```

### Task 2: retirement UI, wording and charts

```
Scope: src/Retirement.jsx, src/RetirementPrint.jsx, src/ui.jsx, README.md.
1. Proofread every user-visible string (including CSV metadata and print notes). Provide a
   table: current text -> proposed text -> why.
2. Find redundancy and clutter: the same fact stated twice, labels that repeat their value.
3. Check each chart (Savings, Income, Taxes, Market odds) and the year-by-year table:
   series sum to totals, units, legends, tooltips, Today's $ vs Future $, and whether
   healthcare is labelled as including Medicare IRMAA.
4. npm run build, serve with vite preview on port 4789, and use Playwright to take
   screenshots at 1280 and 390 px, light and dark, in: default; couple; surviving-spouse test
   on; saving lock on; already retired; plan that runs out. Report visual problems and
   console errors (ignore the aborted Cloudflare beacon).
5. Check keyboard order and labels of the new controls.
```

### Task 3: college, shell, docs, tests

```
Scope: src/College.jsx, src/collegeMath.js, src/App.jsx, public/sw.js, index.html, tests/,
README.md, CLAUDE.md, docs/.
1. Re-derive the 529 projection, the lock-to-goal monthly deposit, expected aid, 5% cost
   inflation and state tax benefit from first principles and compare to the app. Try 1-4
   children, age 0 and 17, return -5%, huge balances, hostile #p= links.
2. Proofread all visible text in the college planner and index.html meta tags.
3. Test goal switching: type inputs, switch goal, switch back; load #r= and #p= links
   directly; simulate a failed lazy-chunk load.
4. Read public/sw.js: is the cache strategy safe after a deploy? Is the version bumped?
5. Check that every claim in README.md and CLAUDE.md is true (commands, file names, test
   counts, modelled vs not modelled). Flag stale mentions of removed features.
6. Test quality: copy the repo and apply 6 mutations; report tests that stay green.
```

### Task 4: product and trust (no code changes, light-weight)

```
Act as a skeptical first-time user who is 45 and has no finance background. Use the app in a
browser (npm run build; npx vite preview --port 4789) for both planners. For each screen:
what did you understand, what did you misread, what would you do next, and what claim
could lead you to a bad financial decision? Do not suggest new features; point to specific
text or controls and say what is unclear or overconfident. Rate trust and clarity A-F.
```

---

## 6. What to do with the results

1. Paste the reviewer's report into a new file `docs/audits/<date>-gemini-review-2.md`
   (do not edit the earlier one).
2. Ask Claude to **triage each finding by reproducing it** before changing anything. A
   finding that cannot be reproduced is recorded as "not an issue" with the reason.
3. Fixes land on the feature branch with a test per fix. Nothing goes to `main` without the
   owner's explicit "ship it".

## 7. Known rough edges (so the reviewer does not waste time)

These are known and deliberately left, or are modelling simplifications that are already
documented in About and the validation doc:

- With the surviving-spouse test on, the hero may still read "Lasts to age 95".
- IRMAA is counted inside "healthcare".
- Survivor benefit starts at the survivor's own claim age; the deceased's pension stops.
- NIIT covers realized gains only; state tax is a flat rate.
- No household-total saving solver and no nest-egg goal.
- The default college return (8%) is the owner's call.
