# Directory submission worksheet (draft)

Portal: claude.ai/directory/manage → Submit new → MCP connector. Requires a paid Claude plan; on Team/Enterprise an Owner submits.
Steps as summarized by third parties (verify in the portal): Connection, Tools, Listing, Use cases, Company, Authentication,
Data handling, Test & launch, Compliance, Review and submit.

## Ready now
- [x] Remote server over HTTPS (Streamable HTTP, `/mcp`), stateless
- [x] Every tool has a title and read-only / non-destructive annotations; names ≤ 64 chars
- [x] No auth needed (no user data), so no OAuth to build
- [x] Tests for every tool and the transport

## Still needed (owner)
- [ ] Deploy the Worker to a stable public HTTPS URL (custom domain recommended)
- [ ] Privacy policy URL (the site has no standalone page; the connector needs one that covers what the server receives)
- [ ] Support contact (fundlysavings@gmail.com is already on the site)
- [ ] Listing logo/icon, short and long description, 3+ example prompts
- [ ] Confirm in the Inspector and as a custom connector that every tool works
- [ ] Data-handling answers: receives plan numbers only; no storage; no logging; no third parties

## Draft listing copy
**Name:** Fundly — college and retirement planner
**One line:** Check a 529 or retirement plan with real tax and Social Security rules, then open it pre-filled on Fundly.
**Example prompts**
- "I have two kids, 4 and 9, saving $450 and $400 a month in Ohio. Are we on track for in-state public?"
- "I'm 41, retiring at 67, $90k salary, $155k saved, saving 10% plus a 4% match. What are my odds?"
- "What would it take to get to 85% odds?" (uses `include_levers`)
