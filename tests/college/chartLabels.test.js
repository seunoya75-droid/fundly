import { describe, it, expect } from "vitest";
import { layoutGoalNames, layoutMarkers } from "../../src/college/chartLabels.js";

const gaps = (bases) => bases.slice(1).map((b, i) => b - bases[i]);

describe("college chart labels", () => {
  it("leaves well-separated goal names above their lines", () => {
    expect(layoutGoalNames([{ y: 40 }, { y: 120 }]).map((n) => n.base)).toEqual([34, 114]);
  });
  it("keeps close goal names at least a text line apart", () => {
    // Line pixels for four children aged 4, 5, 6 and 8 on a short chart, which used to overprint.
    for (const ys of [[34, 44, 54, 74], [100, 101, 102, 103], [100, 100, 100, 100]]) {
      const out = layoutGoalNames(ys.map((y) => ({ y })));
      expect(Math.min(...gaps(out.map((n) => n.base)))).toBeGreaterThanOrEqual(14);
    }
  });
  it("stacks crossing markers that would cover each other", () => {
    const out = layoutMarkers([0, 1, 2, 3].map((n) => ({ x: 100 + n * 20, y: 150, w: 54 })));
    out.forEach((a, i) => out.slice(i + 1).forEach((b) => {
      expect(Math.abs(a.x - b.x) >= 54 || Math.abs(a.base - b.base) >= 14).toBe(true);
    }));
  });
  it("drops below the dot when there is no room above, and avoids placed names", () => {
    expect(layoutMarkers([{ x: 100, y: 14, w: 50 }])[0].base).toBe(33);
    expect(layoutMarkers([{ x: 100, y: 100, w: 50 }], [{ x: 80, base: 89, w: 60 }])[0].base).toBe(75);
  });
});
