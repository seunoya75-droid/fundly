// Fundly MCP connector: a stateless, read-only remote MCP server on Cloudflare Workers.
// No sign-in, no storage, no logging of request bodies. Inputs are used for the calculation and discarded.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { planCollege, planRetirement, planLink, SCHOOLS, SITE } from "./plans.js";

const MAX_BODY = 16 * 1024; // a plan is a few hundred bytes; anything bigger is not a plan
const money = (d) => z.number().min(0).max(1e9).describe(d);
const pct = (d, lo = -5, hi = 30) => z.number().min(lo).max(hi).describe(d);

const collegeShape = {
  children: z.array(z.object({
    name: z.string().max(24).optional().describe("Optional label, e.g. 'Maya'."),
    age: z.number().int().min(0).max(17).describe("Child's age today (0-17)."),
    saved_so_far: money("Dollars already in the 529 for this child. Default 0.").optional(),
    monthly: money("Dollars saved per month for this child. Default 0.").optional(),
  })).min(1).max(4).describe("One to four children."),
  school: z.enum(SCHOOLS).optional().describe("Cost tier to plan for. Default 'In-state public'."),
  return_pct: pct("Expected yearly investment return, %. Default 7.").optional(),
  inflation_pct: pct("General inflation, %, used only for today's-dollar figures. Default 2.5.", 0, 20).optional(),
  aid_pct: pct("Share of the 4-year cost expected to be covered by aid, %. Default 0.", 0, 80).optional(),
  state: z.string().length(2).optional().describe("Two-letter state code to estimate the 529 state tax benefit (e.g. 'OH')."),
  filing: z.enum(["joint", "single"]).optional().describe("Tax filing status for the state benefit. Default joint."),
};

const personShape = z.object({
  name: z.string().max(24).optional(),
  age: z.number().int().min(18).max(85).describe("Age today."),
  retire_age: z.number().int().min(18).max(85).describe("Planned retirement age. At or below age means already retired."),
  salary: money("Pre-tax salary per year, today's dollars. Also drives the Social Security estimate. Default 0.").optional(),
  pretax_balance: money("401(k)/traditional IRA balance. Default 0.").optional(),
  roth_balance: money("Roth balance. Default 0.").optional(),
  taxable_balance: money("Taxable brokerage and savings balance. Default 0.").optional(),
  deferral_pct: pct("401(k) deferral, % of salary. Default 0.", 0, 100).optional(),
  employer_match_pct: pct("Employer match, % of salary. Default 0.", 0, 30).optional(),
  other_monthly_saving: money("Other saving per month (IRA etc.). Default 0.").optional(),
  claim_age: z.number().int().min(62).max(70).optional().describe("Social Security claiming age. Default 67."),
  ss_monthly_at_67: money("Your own Social Security estimate at age 67 (monthly, today's dollars) from ssa.gov. Omit to estimate from salary.").optional(),
  pension_per_year: money("Annual pension, today's dollars. Default 0.").optional(),
  pension_start_age: z.number().int().min(50).max(80).optional().describe("Age the pension starts. Default 65."),
});
const retirementShape = {
  people: z.array(personShape).min(1).max(2).describe("One person, or two for a couple. Omitted savings fields count as 0."),
  spend_per_year: money("After-tax household spending in retirement, per year, today's dollars. Default 66000.").optional(),
  return_before_retirement_pct: pct("Yearly return while saving, %. Default 7.").optional(),
  return_in_retirement_pct: pct("Yearly return in retirement, %. Default 5.").optional(),
  inflation_pct: pct("Inflation, %. Default 2.5.", 0, 20).optional(),
  plan_to_age: z.number().int().min(70).max(110).optional().describe("Plan until the younger person reaches this age. Default 95."),
  state_tax_pct: pct("Flat state income tax on retirement income, %. Default 3.", 0, 15).optional(),
};

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const asText = (o) => ({ content: [{ type: "text", text: JSON.stringify(o, null, 2) }], structuredContent: o });
const asError = (e) => ({ isError: true, content: [{ type: "text", text: `Could not run that plan: ${e.message}` }] });
const safely = (fn) => async (args) => { try { return asText(fn(args)); } catch (e) { return asError(e); } };

function buildServer() {
  const server = new McpServer({ name: "fundly", version: "0.1.0", websiteUrl: SITE },
    { instructions: "Fundly runs a 529 college-savings calculator and a retirement calculator. Use plan_college or plan_retirement to compute a projection from numbers the person gave you, and give them the open_in_fundly link so they can adjust the plan. Never invent inputs: ask for age, retirement age and balances first. Results are educational estimates, not advice." });

  server.registerTool("plan_college", {
    title: "Project a 529 college savings plan",
    description: "Projects 1-4 children's 529 balances to age 18 against the inflated 4-year cost of college (College Board 2026 figures, 5%/yr cost growth), then reports funded %, the monthly amount needed to hit the goal, and an optional state 529 tax benefit estimate. Read-only; nothing is stored.",
    inputSchema: collegeShape, annotations: { title: "Project a 529 college savings plan", ...READ_ONLY },
  }, safely(planCollege));

  server.registerTool("plan_retirement", {
    title: "Check a retirement plan against 500 simulated markets",
    description: "Runs a year-by-year retirement projection for one or two people (savings, 2027 federal tax rules, Social Security, pensions, healthcare, RMDs, IRMAA) and 500 seeded market simulations. Returns the balance at retirement, the chance the money lasts to the plan age, what a steady return supports per year, and a link to open the plan in Fundly. Set include_levers for what it would take to reach 85% odds (slower). Read-only; nothing is stored.",
    inputSchema: { ...retirementShape, include_levers: z.boolean().optional().describe("Also solve for the monthly saving and earliest retirement age that reach 85% odds. Slower. Default false.") },
    annotations: { title: "Check a retirement plan", ...READ_ONLY },
  }, safely(planRetirement));

  server.registerTool("open_plan_link", {
    title: "Get a Fundly link for a plan",
    description: "Builds a shareable fundlysavings.com link that opens the college or retirement planner pre-filled with the given plan. The plan lives in the link itself; nothing is stored. Use goal 'college' with the college object, or goal 'retirement' with the retirement object.",
    inputSchema: {
      goal: z.enum(["college", "retirement"]),
      college: z.object(collegeShape).optional().describe("Required when goal is 'college'."),
      retirement: z.object(retirementShape).optional().describe("Required when goal is 'retirement'."),
    },
    annotations: { title: "Get a Fundly link for a plan", ...READ_ONLY },
  }, safely(planLink));

  return server;
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-session-id",
  "access-control-expose-headers": "mcp-session-id",
};
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...CORS } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (url.pathname === "/" || url.pathname === "/health") {
      return json({ name: "Fundly MCP connector", endpoint: "/mcp", tools: ["plan_college", "plan_retirement", "open_plan_link"], site: SITE, stateless: true });
    }
    if (url.pathname !== "/mcp") return json({ error: "not found" }, 404);
    // Stateless server: no sessions, so there is no standalone GET stream and nothing to DELETE.
    if (request.method !== "POST") return json({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed. POST JSON-RPC to /mcp." }, id: null }, 405);

    const len = Number(request.headers.get("content-length") || 0);
    if (len > MAX_BODY) return json({ jsonrpc: "2.0", error: { code: -32600, message: "Request too large" }, id: null }, 413);

    // Optional runaway guard (Workers Rate Limiting binding). Calls arrive from Anthropic's cloud, so this is a
    // coarse global cap, not a per-user one; configure the limit generously in wrangler.jsonc.
    if (env?.LIMITER) {
      const { success } = await env.LIMITER.limit({ key: "global" });
      if (!success) return json({ jsonrpc: "2.0", error: { code: -32000, message: "Busy. Try again shortly." }, id: null }, 429);
    }

    const server = buildServer();
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    const res = await transport.handleRequest(request);
    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
    return new Response(res.body, { status: res.status, headers });
  },
};
