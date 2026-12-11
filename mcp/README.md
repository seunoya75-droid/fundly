# Fundly MCP connector (draft)

A stateless, read-only remote MCP server so Claude can run Fundly's two planners from numbers a person gives it,
then hand back a link that opens the same plan on fundlysavings.com.

It is a **separate Worker** (`fundly-mcp`) from the static site (`fundly`). Pushing to `main` does not deploy it;
nothing here is deployed yet.

## Tools

| Tool | What it does |
|---|---|
| `plan_college` | 1–4 children: balance at 18 vs the inflated 4-year cost, funded %, monthly needed, optional state 529 tax estimate |
| `plan_retirement` | 1–2 people: balance at retirement, odds across 500 seeded markets, steady-return spending, Social Security; `include_levers` adds the saving / retire-age that reach 85% odds |
| `open_plan_link` | Just the shareable `fundlysavings.com/#p=…` or `#r=…` link |

All three carry a title and `readOnlyHint: true, destructiveHint: false`. Math is the site's own code
(`src/collegeMath.js`, `src/retireEngine.js`, `src/collegeData.js`, `src/stateTax.js`), imported directly, so the connector and the
planners cannot disagree. A test pins the planner's default plan to its on-screen headline (77% odds, $1,409,759).

Omitted retirement savings fields count as **0**, never the demo plan's numbers.

## Run and test

```bash
cd mcp && npm install
npm test                     # node:test: math cross-checks, MCP surface, privacy guard
npx wrangler dev --local     # http://localhost:8787/mcp
```

Try it in the MCP Inspector (`npx @modelcontextprotocol/inspector`, Streamable HTTP, URL `http://localhost:8787/mcp`),
then as a custom connector in Claude (needs a public HTTPS URL; a Cloudflare tunnel works for local testing).

## Privacy (this must stay true; the listing's data-handling answers depend on it)

- No sign-in, no database, KV, R2 or Durable Objects; no outbound `fetch`.
- No `console.*`, and `observability` is off in `wrangler.jsonc`. `test/connector.test.mjs` fails if any of this appears.
- Inputs are used for the calculation and dropped. The site's "numbers never leave your browser" line is about the
  website; the connector necessarily receives what Claude sends it. Say so in the listing.

## Cost

Workers Free is 100,000 requests/day but only 10 ms CPU per call. The college tool is ~5 ms warm. The retirement odds run 500
simulations (~200–300 ms cold) and the levers ~1 s, so plan on the **Workers Paid plan ($5/mo minimum)**. Add a Cloudflare
usage alert. The `LIMITER` rate-limit binding is a coarse global runaway guard, not per-user: every call comes from Anthropic's cloud.

## Before deploying

1. `cd mcp && npx wrangler deploy` (creates the `fundly-mcp` Worker). Use a custom domain such as `mcp.fundlysavings.com`.
2. Exercise every tool in the Inspector and as a custom connector.
3. Walk `SUBMISSION.md`, then submit at claude.ai/directory/manage ("Submit new" → "MCP connector").

## Keeping it current

`src/collegeData.js` (College Board figures) and `src/retireEngine.js` / `src/stateTax.js` are shared with the site, so the
annual data refresh updates the connector too. Redeploy the Worker after each refresh.
