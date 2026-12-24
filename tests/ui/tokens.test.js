import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { DARK, LIGHT } from "../../src/ui.jsx";

function parseColor(str) {
  if (str.startsWith("#")) {
    let h = str.slice(1);
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255, 1];
  }
  const m = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
  return [+m[1] / 255, +m[2] / 255, +m[3] / 255, m[4] != null ? +m[4] : 1];
}
function composite(fg, bg) {
  const a = fg[3];
  return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1];
}
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const lum = (rgb) => 0.2126 * toLin(rgb[0]) + 0.7152 * toLin(rgb[1]) + 0.0722 * toLin(rgb[2]);
const contrast = (a, b) => {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
function oklchHue(rgb) {
  const r = toLin(rgb[0]), g = toLin(rgb[1]), b = toLin(rgb[2]);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return H;
}
function hueDiff(h1, h2) {
  const d = Math.abs(h1 - h2) % 360;
  return d > 180 ? 360 - d : d;
}

describe("Design tokens: WCAG contrast & OKLCH tint hue-lock", () => {
  for (const [name, T] of [["DARK", DARK], ["LIGHT", LIGHT]]) {
    it(`${name}: all ink tokens meet WCAG AA (>=4.5:1) on bg, panel, and their tints`, () => {
      const bg = parseColor(T.bg), panel = parseColor(T.panel);
      for (const k of ["ink", "sub", "goldInk", "jadeInk", "roseInk", "warnInk", "steelInk"]) {
        const c = parseColor(T[k]);
        expect(contrast(c, bg), `${name}.${k} on bg`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(c, panel), `${name}.${k} on panel`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(bg, parseColor(T.goldInk)), `${name} bg on goldInk`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(bg, parseColor(T.jadeInk)), `${name} bg on jadeInk`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(parseColor(T.controlEdge), bg), `${name} controlEdge on bg`).toBeGreaterThanOrEqual(3.0);
      expect(contrast(parseColor(T.controlEdge), panel), `${name} controlEdge on panel`).toBeGreaterThanOrEqual(3.0);

      for (const [tintKey, baseKey, inkKey] of [
        ["goldTint", "gold", "goldInk"],
        ["jadeTint", "jade", "jadeInk"],
        ["roseTint", "rose", "roseInk"],
      ]) {
        const comp = composite(parseColor(T[tintKey]), panel);
        expect(contrast(parseColor(T[inkKey]), comp), `${name}.${inkKey} on ${tintKey}`).toBeGreaterThanOrEqual(4.5);
        expect(hueDiff(oklchHue(parseColor(T[baseKey])), oklchHue(comp)), `${name}.${tintKey} hue drift`).toBeLessThanOrEqual(8);
      }
    });
  }

  it("static pages stay synced to light/dark tokens, CSP-safe theme preference, and current feature copy", () => {
    const legal = fs.readFileSync(path.resolve("public/legal/index.html"), "utf8");
    const seo = fs.readFileSync(path.resolve("scripts/generate-seo.mjs"), "utf8");
    const themeJs = fs.readFileSync(path.resolve("public/theme.js"), "utf8");
    for (const [label, src] of [["legal/index.html", legal], ["scripts/generate-seo.mjs", seo]]) {
      expect(src, `${label} matches LIGHT.goldInk`).toContain(LIGHT.goldInk);
      expect(src, `${label} matches LIGHT.jadeInk`).toContain(LIGHT.jadeInk);
    }
    expect(seo).toContain('<script src="/theme.js?v=2"></script>');
    expect(themeJs).toContain('localStorage.getItem("fundly-theme")');
    expect(legal).not.toMatch(/do not model investment fees,/i);
  });

  it("shared screen CSS modules contain no stray raw hex colour literals", () => {
    for (const rel of ["src/styles/shared.css.js", "src/styles/college.css.js", "src/styles/retirement.css.js"]) {
      const body = fs.readFileSync(path.resolve(rel), "utf8").split("return `")[1] || "";
      expect(body.match(/#[0-9a-fA-F]{3,8}\b/g) || [], rel).toEqual([]);
    }
  });
});
