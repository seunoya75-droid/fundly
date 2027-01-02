// Age and high-income state rules, each worked by hand from the official amounts.
import test from "node:test";
import assert from "node:assert/strict";
import { stateIncomeTax } from "../src/stateBrackets.js";

const near = (got, want) => assert.ok(Math.abs(got - want) < 0.5, `got ${got}, want ${want}`);
const fed = { std: 16600, senior: 0 }; // 2027 federal basic deduction, single

test("states on the federal deduction use this year's figure", () => {
  // Colorado 2027: 3.7% on the first $25,000, then 4.2% to $100,000 and 4.4% to $500,000.
  near(stateIncomeTax("CO", 50000, { agi: 50000, fed }), 925 + (50000 - 16600 - 25000) * 0.042);
  near(stateIncomeTax("CO", 50000, { agi: 50000, seniors: 1, fed: { std: 18700, senior: 6000 } }), 925 + (50000 - 24700 - 25000) * 0.042);
});
test("Missouri and New Mexico take the 65+ amount but not the senior deduction", () => {
  const withSenior = stateIncomeTax("MO", 50000, { agi: 50000, seniors: 1, fed: { std: 18700, senior: 6000 } });
  near(withSenior, stateIncomeTax("MO", 50000, { agi: 50000, seniors: 1, fed: { std: 18700, senior: 0 } }));
});
test("Colorado adds back all but $1,000 of the deduction over $300,000", () => {
  near(stateIncomeTax("CO", 400000, { agi: 400000, fed }), 925 + 3150 + (399000 - 100000) * 0.044);
});
test("Illinois: $1,000 more at 65, nothing over $250,000 single", () => {
  near(stateIncomeTax("IL", 40000, { agi: 40000, seniors: 1 }), (40000 - 3925) * 0.0495);
  near(stateIncomeTax("IL", 27498, { agi: 250142, seniors: 1 }), 27498 * 0.0495);
});
test("California: $158 more credit at 65, reduced $6 per $2,500 over the limit", () => {
  const base = stateIncomeTax("CA", 60000, { agi: 60000 });
  near(stateIncomeTax("CA", 60000, { agi: 60000, seniors: 1 }), base - 158);
  const rich = stateIncomeTax("CA", 300000, { agi: 260778 });
  near(stateIncomeTax("CA", 300000, { agi: 260778 + 5000 }), rich + 12);
});
test("Minnesota: $2,000 more at 65, and 3% of income over $244,400 comes off the deduction", () => {
  near(stateIncomeTax("MN", 30000, { agi: 30000, seniors: 1 }), (30000 - 17300) * 0.0535);
  const full = stateIncomeTax("MN", 250000, { agi: 244400 }), cut = stateIncomeTax("MN", 250000, { agi: 254400 });
  near(cut - full, 300 * 0.0985); // 3% of 10,000, taxed in the top bracket
});
test("without household details the plain table is unchanged, so saved state rates still match", () => {
  near(stateIncomeTax("CO", 60000), 925 + (60000 - 16100 - 25000) * 0.042);
});

test("Colorado's 2027 brackets stay put as prices rise, unlike other states'", () => {
  // Twice the price level: the $16,100 deduction doubles, the $25,000 bracket does not.
  near(stateIncomeTax("CO", 120000, { f: 2 }), 925 + (120000 - 32200 - 25000) * 0.042);
  near(stateIncomeTax("NC", 120000, { f: 2 }), (120000 - 25500) * 0.0349);
});
