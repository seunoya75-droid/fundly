import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import worker from "../src/index.js";
import { planCollege, planRetirement, planLink } from "../src/plans.js";
import { finalBalance, fourYrFuture, parseHash } from "../../src/collegeMath.js";
import { COLLEGE, COLLEGE_INFL } from "../../src/collegeData.js";
import { STATE_TAX } from "../../src/stateTax.js";
import { decodeB64 } from "./b64.mjs";

const call = (body, init = {}) => worker.fetch(new Request("http://x/mcp", {
  method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
  body: typeof body === "string" ? body : JSON.stringify(body), ...init }), {});
const rpc = async (method, params, id = 1) => (await call({ jsonrpc: "2.0", id, method, params })).json();
const tool = async (name, args) => (await rpc("tools/call", { name, arguments: args })).result;

// ── Math is the site's own, checked against independent arithmetic ──
test("college: projected balance and goal match hand arithmetic", () => {
  const r = planCollege({ children: [{ age: 4, saved_so_far: 2000, monthly: 450 }], aid_pct: 25 });
  const c = r.children[0];
  assert.equal(c.projected_at_18.future_dollars, Math.round(finalBalance(4, 2000, 450, 7)));
  let hand = 0; for (let k = 0; k < 4; k++) hand += COLLEGE["In-state public"] * Math.pow(1 + COLLEGE_INFL, 14 + k);
  assert.equal(c.four_year_cost_goal.future_dollars, Math.round(hand * 0.75));
  assert.equal(c.funded_percent, Math.round((c.projected_at_18.future_dollars / c.four_year_cost_goal.future_dollars) * 100));
  // Depositing exactly what the tool says is needed reaches the goal (ceil to the dollar).
  const end = finalBalance(4, 2000, c.monthly_needed_to_hit_goal, 7);
  assert.ok(end >= c.four_year_cost_goal.future_dollars && end < c.four_year_cost_goal.future_dollars * 1.003);
});

test("college: today's dollars deflate by inflation over the years left", () => {
  const c = planCollege({ children: [{ age: 8, monthly: 300 }], inflation_pct: 3 }).children[0];
  assert.equal(c.projected_at_18.todays_dollars, Math.round(c.projected_at_18.future_dollars / Math.pow(1.03, 10)));
});

test("college: state benefit uses the planner's rule; unknown states are ignored", () => {
  const r = planCollege({ children: [{ age: 4, monthly: 1000 }], state: "oh", filing: "single" });
  assert.equal(r.state_tax.state, "Ohio");
  assert.ok(r.state_tax.estimated_saving_per_year > 0);
  assert.equal("state_tax" in planCollege({ children: [{ age: 4, monthly: 1000 }], state: "ZZ" }), false);
  assert.ok(STATE_TAX.OH);
});

test("college: the open_in_fundly link decodes back to the same plan", () => {
  const r = planCollege({ children: [{ name: "Maya", age: 6, saved_so_far: 500, monthly: 200 }, { age: 10, monthly: 100 }], school: "Private", return_pct: 6, state: "OH" });
  const hash = "#p=" + r.open_in_fundly.split("#p=")[1];
  const boot = parseHash(hash, (c) => c in STATE_TAX);
  assert.equal(boot.c.length, 2); assert.equal(boot.c[0].name, "Maya"); assert.equal(boot.c[0].monthly, 200);
  assert.equal(boot.s, "Private"); assert.equal(boot.r, 6); assert.equal(boot.ts, "OH");
});

test("retirement: the planner's own default plan gives the planner's own headline", () => {
  // Same numbers as the site's default plan (age 40, retire 67, $90k, 120k/20k/15k, 10% + 4% match, $300/mo other).
  const r = planRetirement({ people: [{ age: 40, retire_age: 67, salary: 90000, pretax_balance: 120000, roth_balance: 20000,
    taxable_balance: 15000, deferral_pct: 10, employer_match_pct: 4, other_monthly_saving: 300 }] });
  assert.equal(r.at_retirement.balance_todays_dollars, 1409759);
  assert.equal(r.market_odds.percent, 77);
  assert.equal(r.market_odds.verdict, "borderline");
  assert.equal(r.social_security_monthly_todays_dollars[0].at_age_67, 3177);
});

test("retirement: omitted savings fields are zero, never the demo plan's numbers", () => {
  const r = planRetirement({ people: [{ age: 60, retire_age: 67 }] });
  assert.equal(r.at_retirement.balance_future_dollars, 0);
  assert.equal(r.market_odds.percent, 0);
});

test("retirement: already retired, a couple, and clamped inputs all run", () => {
  const retired = planRetirement({ people: [{ age: 70, retire_age: 65, pretax_balance: 900000, ss_monthly_at_67: 2500, claim_age: 67 }] });
  assert.equal(retired.people[0].already_retired, true);
  const couple = planRetirement({ people: [{ age: 50, retire_age: 65, salary: 100000, pretax_balance: 300000 }, { age: 48, retire_age: 65, salary: 80000 }] });
  assert.equal(couple.people.length, 2);
  const wild = planRetirement({ people: [{ age: 40, retire_age: 120 }], plan_to_age: 110 });
  assert.ok(wild.people[0].retire_age <= 85);
});

test("retirement: the link opens the same plan (decodes to a sanitized plan)", () => {
  const r = planRetirement({ people: [{ age: 45, retire_age: 62, salary: 120000, pretax_balance: 400000 }], spend_per_year: 80000 });
  const o = decodeB64(r.open_in_fundly.split("#r=")[1]);
  assert.equal(o.d, 1); assert.equal(o.p.hh, 1); assert.equal(o.p.spend, 80000); assert.equal(o.p.people[0].retAge, 62);
});

test("retirement: levers only appear when asked and only when below 85%", () => {
  const base = { people: [{ age: 41, retire_age: 67, salary: 90000, pretax_balance: 120000, deferral_pct: 10, employer_match_pct: 4 }] };
  assert.equal("levers" in planRetirement(base), false);
  const lv = planRetirement({ ...base, include_levers: true }).levers;
  assert.ok(lv.monthly_saving_needed[0].per_month > 0);
});

test("open_plan_link needs the matching object", () => {
  assert.throws(() => planLink({ goal: "college" }), /college/);
  assert.match(planLink({ goal: "retirement", retirement: { people: [{ age: 50, retire_age: 65 }] } }).open_in_fundly, /#r=/);
});

// ── The MCP surface ──
test("tools/list: exactly three tools, each with a title and read-only annotations", async () => {
  const { tools } = (await rpc("tools/list")).result;
  assert.deepEqual(tools.map((t) => t.name).sort(), ["open_plan_link", "plan_college", "plan_retirement"]);
  for (const t of tools) {
    assert.ok(t.name.length <= 64);
    assert.ok(t.annotations.title, `${t.name} title`);
    assert.equal(t.annotations.readOnlyHint, true);
    assert.equal(t.annotations.destructiveHint, false);
    assert.ok(t.description.length > 40);
  }
});

test("tools/call returns structured content and text", async () => {
  const r = await tool("plan_college", { children: [{ age: 5, monthly: 300 }] });
  assert.ok(!r.isError); assert.ok(r.structuredContent.children[0].funded_percent >= 0);
  assert.equal(JSON.parse(r.content[0].text).summary, r.structuredContent.summary);
});

test("bad input is a clean tool error, not a crash", async () => {
  const r = await tool("plan_college", { children: [{ age: 40 }] });
  assert.equal(r.isError, true);
  const r2 = await tool("plan_retirement", { people: [] });
  assert.equal(r2.isError, true);
});

test("transport: stateless POST only, CORS preflight, body cap", async () => {
  assert.equal((await worker.fetch(new Request("http://x/mcp"), {})).status, 405);
  const pre = await worker.fetch(new Request("http://x/mcp", { method: "OPTIONS" }), {});
  assert.equal(pre.status, 204); assert.equal(pre.headers.get("access-control-allow-origin"), "*");
  assert.equal((await worker.fetch(new Request("http://x/nope"), {})).status, 404);
  const big = await call("x".repeat(20000), { headers: { "content-type": "application/json", "content-length": "20000" } });
  assert.equal(big.status, 413);
  const info = await (await worker.fetch(new Request("http://x/"), {})).json();
  assert.equal(info.stateless, true);
});

test("rate-limit binding: a refusal is a 429, a missing binding is fine", async () => {
  const deny = { LIMITER: { limit: async () => ({ success: false }) } };
  const res = await worker.fetch(new Request("http://x/mcp", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }), deny);
  assert.equal(res.status, 429);
});

// ── Privacy: the code must not log or store what people send ──
test("source never logs, stores or fetches", () => {
  const files = readdirSync(new URL("../src/", import.meta.url)).map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8")).join("\n");
  for (const bad of [/console\.(log|info|debug|warn|error)/, /\bfetch\(/, /localStorage|KV|D1Database|R2Bucket|DurableObject|caches\./, /waitUntil/]) {
    assert.doesNotMatch(files.replace(/async fetch\(request/, ""), bad, String(bad));
  }
});
