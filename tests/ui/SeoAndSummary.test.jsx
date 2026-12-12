import { describe, it, expect, beforeEach, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { routePreset } from "../../src/seoRoutes.js";
import { STATE_TAX } from "../../src/stateTax.js";
import App from "../../src/App.jsx";
import CollegePlanner from "../../src/College.jsx";
import RetirementPlanner from "../../src/Retirement.jsx";
import { setActiveTheme } from "../../src/ui.jsx";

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
    document.title = "Ohio 529 Tax Deduction Calculator (2026) — Cap & Savings | Fundly";
    render(<App />);
    fireEvent.click(screen.getByRole("radio", { name: /^Retirement savings:/ }));
    await waitFor(() => expect(document.title).toBe("Fundly — College & Retirement Savings Planner"));
  }, 20000);

  it("generated SEO HTML uses #college links on hub, clear caps/grammar, disclaimers, and accurate sharing copy", () => {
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
    expect(nm).toMatch(/not financial or tax advice/i);

    const ind = fs.readFileSync(path.join(dist, "529-tax-deduction/indiana/index.html"), "utf8");
    expect(ind).not.toContain("capped at up to");
    expect(ind).toMatch(/not financial or tax advice/i);

    const surv = fs.readFileSync(path.join(dist, "surviving-spouse-retirement-calculator/index.html"), "utf8");
    expect(surv).not.toContain("Share anonymously via URL");
    expect(surv).toMatch(/not financial or tax advice/i);
  });
});
