// Pixel layout for the college chart's on-plot labels, so names never print over each other whatever the chart's height.
const LINE = 14;

// Goal names sit at the left end of their lines. The highest goal keeps its name above its line; a name that would collide
// steps down, under its own line and at least one text line below the name before it. `items`: [{ y, ... }] in pixels.
export function layoutGoalNames(items) {
  let prev = -Infinity;
  return [...items].sort((a, b) => a.y - b.y).map((it) => {
    let base = Math.max(11, it.y - 6);
    if (base < prev + LINE) base = Math.max(prev + LINE, it.y + 15);
    prev = base;
    return { ...it, base };
  });
}

// "✓ age N" markers sit above their dot and move up a line at a time while they would cover another label
// (below the dot once there is no room above). `items`: [{ x, y, w }]; `taken`: boxes { x, base, w } already placed.
export function layoutMarkers(items, taken = []) {
  const placed = [...taken];
  const hits = (x, base, w) => placed.some((o) => Math.abs(o.base - base) < LINE && x < o.x + o.w && o.x < x + w);
  return [...items].sort((a, b) => a.x - b.x).map((it) => {
    const above = [0, 1, 2, 3].map((n) => it.y - 11 - n * LINE).filter((b) => b >= 11);
    const below = [0, 1, 2, 3].map((n) => it.y + 19 + n * LINE);
    const left = it.x - it.w / 2;
    const base = [...above, ...below].find((b) => !hits(left, b, it.w)) ?? it.y - 11;
    placed.push({ x: left, base, w: it.w });
    return { ...it, base };
  });
}
