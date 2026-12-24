import { describe, it, expect, beforeEach } from "vitest";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { routePreset } from "../../src/seoRoutes.js";
import { STATE_TAX, stateCodeBySlug } from "../../src/stateTax.js";
import { STATE_TAX_DATA_YEAR, stateTaxStale } from "../../src/dataFreshness.js";
import App from "../../src/App.jsx";
import CollegePlanner from "../../src/College.jsx";
import RetirementPlanner from "../../src/Retirement.jsx";
import { LIGHT, DARK, setActiveTheme, decodeB64 } from "../../src/ui.jsx";

const DEFAULT_TITLE = "Fundly: College & Retirement Savings Planner";

function lum(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe("SEO routes", () => {
  beforeEach(() => {
    setActiveTheme("light");
    history.replaceState(null, "", "/");
    sessionStorage.clear();
  });

  it("maps every state (50 + DC) and all retirement guide routes", () => {
    expect(Object.keys(STATE_TAX)).toHaveLength(51);
    expect(routePreset("/529-tax-deduction/ohio/")).toMatchObject({ goal: "college", taxState: "OH", taxOpen: true });
    expect(routePreset("/529-tax-deduction/new-york")).toMatchObject({ goal: "college", taxState: "NY", taxOpen: true });
    expect(routePreset("/529-tax-deduction/district-of-columbia/")).toMatchObject({ goal: "college", taxState: "DC", taxOpen: true });
    expect(routePreset("/surviving-spouse-retirement-calculator/")).toMatchObject({ goal: "retirement", hh: 2, openPanel: "survivor" });
    expect(routePreset("/early-retirement-rule-of-55/")).toMatchObject({ goal: "retirement", retAge: 55, openPanel: "taxes" });
    expect(routePreset("/irmaa-retirement-calculator/")).toMatchObject({ goal: "retirement", openPanel: "health" });
    expect(routePreset("/social-security-claiming-age-calculator/")).toMatchObject({ goal: "retirement", openPanel: "ss" });
    expect(routePreset("/")).toBeNull();
  });

  it("College state route pre-selects that state and has no forum-summary export", async () => {
    history.replaceState(null, "", "/529-tax-deduction/ohio/");
    render(<CollegePlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(screen.getByRole("combobox")).toHaveValue("OH");
    fireEvent.click(screen.getByRole("button", { name: /Save \/ Export/ }));
    expect(screen.queryByRole("menuitem", { name: /forum|reddit/i })).toBeNull();
    expect(screen.getByRole("menuitem", { name: /Download CSV/ })).toBeInTheDocument();
  });

  it("Retirement SEO route opens the matching panel and has no forum-summary export", async () => {
    history.replaceState(null, "", "/surviving-spouse-retirement-calculator/");
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(screen.getByRole("radio", { name: /Me \+ partner/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("button", { name: /If one partner dies early/ })).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: /Save \/ Export/ }));
    expect(screen.queryByRole("menuitem", { name: /forum|reddit/i })).toBeNull();
    expect(screen.getByRole("menuitem", { name: /Download CSV/ })).toBeInTheDocument();
  }, 20000);

  it("resets document.title when switching goals away from an SEO landing page", async () => {
    history.replaceState(null, "", "/529-tax-deduction/ohio/");
    document.title = "Ohio 529 Tax Deduction Calculator (2026): Cap & Savings | Fundly";
    render(<App />);
    fireEvent.click(screen.getByRole("radio", { name: /^Retirement savings:/ }));
    await waitFor(() => expect(document.title).toBe(DEFAULT_TITLE));
  }, 20000);

  it("generated SEO HTML uses #college links on hub, clear caps/grammar, disclaimers, and noindex/no-referrer share entrypoints", () => {
    const dist = path.resolve("dist");
    if (!fs.existsSync(path.join(dist, "529-tax-deduction/index.html"))) return;
    const hub = fs.readFileSync(path.join(dist, "529-tax-deduction/index.html"), "utf8");
    expect(hub).toContain('href="/#college">College calculator</a>');
    expect(hub).toContain('href="/#college">Open College Calculator');
    expect(hub).toContain("credit (per return)");
    expect(hub).toContain("(per child)");
    expect(hub).toContain("Cloudflare Web Analytics");

    const nm = fs.readFileSync(path.join(dist, "529-tax-deduction/new-mexico/index.html"), "utf8");
    expect(nm).not.toMatch(/At a representative [\d.]+% state tax rate\./);
    expect(nm).not.toContain("up to New Mexico’s cap");
    expect(nm).toMatch(/Nothing here is financial, investment, tax, or legal advice/i);
    expect(nm).toContain('href="/legal/"');

    const ind = fs.readFileSync(path.join(dist, "529-tax-deduction/indiana/index.html"), "utf8");
    expect(ind).not.toContain("capped at up to");
    expect(ind).toMatch(/Nothing here is financial, investment, tax, or legal advice/i);

    const surv = fs.readFileSync(path.join(dist, "surviving-spouse-retirement-calculator/index.html"), "utf8");
    expect(surv).not.toContain("Share anonymously via URL");
    expect(surv).toMatch(/Nothing here is financial, investment, tax, or legal advice/i);

    expect(hub).toContain('href="/legal/">Terms &amp; Privacy</a>');
    expect(hub).toMatch(/provided “as is”/i);

    const legal = fs.readFileSync(path.join(dist, "legal/index.html"), "utf8");
    expect(legal).toContain('id="terms"');
    expect(legal).toContain('id="privacy"');
    expect(legal).toContain("Cloudflare Web Analytics");
    expect(legal).toContain("fundly-theme");
    // no inline scripts (strict CSP); the only script is the shared theme file
    expect(legal.match(/<script\b[^>]*>/gi)).toEqual(['<script src="/theme.js?v=2">']);
    const legalMain = legal.match(/<main>([\s\S]*?)<\/main>/)?.[1] || "";
    expect(legalMain).not.toContain("—");
    expect(legalMain.replace(/&amp;/g, "&")).not.toContain(";");

    const about = fs.readFileSync(path.join(dist, "about/index.html"), "utf8");
    expect(about).toContain('"@type":"FAQPage"');
    expect(about).toContain('<script src="/theme.js?v=2"></script>');
    expect(about).toContain('id="retirement"');
    expect(about).toContain('id="college"');
    expect(about).toContain('id="privacy"');
    expect(about).toContain("figured for each person on their own balance and age");
    expect(about).toMatch(/traditional IRA workplace-plan deductibility phase-outs/i);
    const aboutMain = about.match(/<main>([\s\S]*?)<\/main>/)?.[1] || "";
    expect(aboutMain).not.toContain("—");
    expect(aboutMain.replace(/&amp;/g, "&")).not.toContain(";");

    const sitemap = fs.readFileSync(path.join(dist, "sitemap.xml"), "utf8");
    expect(sitemap).toContain("https://fundlysavings.com/about/");
    expect(sitemap).toContain("https://fundlysavings.com/legal/");
    for (const rel of ["s/index.html", "s/plan/index.html", "s/anon/index.html", "s/template/index.html", "s/qr/index.html", "start/from-share/index.html"]) {
      const html = fs.readFileSync(path.join(dist, rel), "utf8");
      expect(html).toContain('content="noindex, nofollow"');
      expect(html).toContain('content="no-referrer"');
    }
    expect(sitemap).not.toContain("/s/");
    expect(sitemap).not.toContain("/start/from-share/");
  });

  it("shows and dismisses the shared-template banner on /s/template/ and resets path/title on goal switch", async () => {
    history.replaceState(null, "", "/s/template/#college");
    document.title = "Shared Template | Fundly: College & Retirement Savings Planner";
    render(<App />);
    expect(screen.getByText(/Shared template\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /^Retirement savings:/ }));
    await waitFor(() => expect(document.title).toBe(DEFAULT_TITLE));
    expect(location.pathname).toBe("/");
    expect(screen.queryByText(/Shared template\./)).toBeNull();
  }, 20000);

  it("editing on /s/template/ drops the template path and banner, and never restores a prior sessionStorage plan onto /s/template/", async () => {
    const personal = { c: [{ name: "PrivateKid", age: 5, start: 99999, monthly: 500, lock: false }], s: "Private", r: 7, i: 2.5, d: false, a: 0 };
    sessionStorage.setItem("fundly-hashes", JSON.stringify({ college: "#p=" + btoa(JSON.stringify(personal)) }));
    history.replaceState(null, "", "/s/template/#college");
    document.title = "Shared Template | Fundly: College & Retirement Savings Planner";
    try {
      render(<App />);
      // Must not restore the personal sessionStorage plan under the template banner
      expect(screen.getByText(/Shared template\./)).toBeInTheDocument();
      expect(document.body.textContent).not.toContain("PrivateKid");
      expect(location.pathname).toBe("/s/template/");

      // Editing any input immediately moves off /s/template/ and clears the banner
      fireEvent.click(screen.getByRole("button", { name: "Private" }));
      await waitFor(() => expect(location.pathname).toBe("/"));
      expect(screen.queryByText(/Shared template\./)).toBeNull();
      expect(document.title).toBe(DEFAULT_TITLE);
    } finally {
      sessionStorage.removeItem("fundly-hashes");
    }
  }, 20000);

  it("shows mode-specific banner on /s/anon/, Start your own plan routes to /start/from-share/, and editing exits to /", async () => {
    const shared = { c: [{ name: "", age: 3, start: 77777, monthly: 600, lock: false }], s: "Private", r: 7, i: 2.5, d: false, a: 0 };
    history.replaceState(null, "", "/s/anon/#p=" + btoa(JSON.stringify(shared)));
    render(<App />);
    expect(screen.getByText(/Anonymized shared plan\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Start your own plan/ }));
    await waitFor(() => expect(location.pathname).toBe("/start/from-share/"));
    expect(screen.queryByText(/Anonymized shared plan\./)).toBeNull();
    expect(screen.getByRole("button", { name: "In-state public" })).toHaveAttribute("aria-pressed", "true");

    // First edit on /start/from-share/ moves cleanly back to "/"
    fireEvent.click(screen.getByRole("button", { name: "Private" }));
    await waitFor(() => expect(location.pathname).toBe("/"));
    expect(location.hash).toContain("#p=");
  }, 20000);
});

describe("Security, freshness, and WCAG contrast tokens", () => {
  it("guards stateCodeBySlug against prototype properties and caps decodeB64 length", () => {
    expect(stateCodeBySlug("constructor")).toBeNull();
    expect(stateCodeBySlug("__proto__")).toBeNull();
    expect(stateCodeBySlug("toString")).toBeNull();
    expect(decodeB64("A".repeat(9000))).toBeNull();
    expect(stateTaxStale(new Date(STATE_TAX_DATA_YEAR, 6, 1))).toBe(false);
    expect(stateTaxStale(new Date(STATE_TAX_DATA_YEAR + 1, 0, 1))).toBe(true);
  });

  it("public/_headers CSP hashes match source & built index.html scripts, no data: fonts in CSS, and licenses.txt exists", () => {
    const headers = fs.readFileSync(path.resolve("public/_headers"), "utf8");
    const htmlPaths = [path.resolve("index.html")];
    if (fs.existsSync(path.resolve("dist/index.html"))) htmlPaths.push(path.resolve("dist/index.html"));
    for (const p of htmlPaths) {
      const html = fs.readFileSync(p, "utf8");
      const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
      expect(scripts).toHaveLength(2);
      for (const m of scripts) {
        const normalized = m[1].replace(/\r\n/g, "\n");
        const hash = crypto.createHash("sha256").update(normalized, "utf8").digest("base64");
        expect(headers).toContain(`'sha256-${hash}'`);
      }
    }
    if (fs.existsSync(path.resolve("dist/assets"))) {
      const cssFiles = fs.readdirSync(path.resolve("dist/assets")).filter((f) => f.endsWith(".css"));
      for (const f of cssFiles) {
        const css = fs.readFileSync(path.resolve("dist/assets", f), "utf8");
        expect(css).not.toMatch(/url\(["']?data:/i);
      }
    }
    expect(headers).toContain("X-Frame-Options: DENY");
    expect(headers).toContain("X-Content-Type-Options: nosniff");
    expect(headers).toContain("! Referrer-Policy");
    expect(headers).toContain("Referrer-Policy: no-referrer");
    expect(fs.existsSync(path.resolve("public/licenses.txt"))).toBe(true);
    expect(fs.existsSync(path.resolve("public/legal/index.html"))).toBe(true);
  });

  it("College and Retirement footers link to /legal/ and display strengthened as-is / non-fiduciary disclaimer", () => {
    const c = render(<CollegePlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(c.getByRole("link", { name: "Terms & Privacy" })).toHaveAttribute("href", "/legal/");
    const cDisc = c.getByText(/Nothing here is financial, investment, tax, or legal advice/i, { selector: "p.no-print" });
    expect(cDisc).toBeInTheDocument();
    expect(cDisc.textContent).not.toMatch(/[—;]/);
    expect(c.getByText(/advisory or fiduciary relationship/i)).toBeInTheDocument();
    c.unmount();

    const r = render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(r.getByRole("link", { name: "Terms & Privacy" })).toHaveAttribute("href", "/legal/");
    const rDisc = r.getByText(/Nothing here is financial, investment, tax, or legal advice/i, { selector: "p.no-print" });
    expect(rDisc).toBeInTheDocument();
    expect(rDisc.textContent).not.toMatch(/[—;]/);
    expect(r.getByText(/advisory or fiduciary relationship/i)).toBeInTheDocument();
    r.unmount();
  });

  it("LIGHT and DARK ink tokens meet WCAG AA (>=4.5:1) and controlEdge meets 1.4.11 (>=3.0:1)", () => {
    for (const theme of [LIGHT, DARK]) {
      for (const bg of [theme.bg, theme.panel]) {
        expect(contrast(theme.ink, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(theme.sub, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(theme.goldInk, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(theme.jadeInk, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(theme.steelInk, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(theme.roseInk, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(theme.warnInk, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(theme.controlEdge, bg)).toBeGreaterThanOrEqual(3.0);
        for (const p of theme.palInk) expect(contrast(p, bg)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
