import { describe, it, expect } from "vitest";
import { wholePct } from "../../src/college/goalText.js";

describe("wholePct", () => {
  it("rounds down without losing a point to floating point, and treats within 0.1% as met", () => {
    expect([0.57 * 100, 40.88, 99.89, 99.95, 100.6].map(wholePct)).toEqual([57, 40, 99, 100, 100]);
  });
});
