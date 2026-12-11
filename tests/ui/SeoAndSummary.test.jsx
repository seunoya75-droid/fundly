import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { routePreset } from "../../src/seoRoutes.js";
import { STATE_TAX } from "../../src/stateTax.js";
import CollegePlanner from "../../src/College.jsx";
import RetirementPlanner from "../../src/Retirement.jsx";
import { setActiveTheme } from "../../src/ui.jsx";

describe("SEO routes and forum summary", () => {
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

  it("College state route pre-selects that state and copies a clean Reddit/forum summary", async () => {
    let copiedText = "";
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn(async (t) => { copiedText = t; }) },
    });
    history.replaceState(null, "", "/529-tax-deduction/ohio/");
    render(<CollegePlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(screen.getByRole("combobox")).toHaveValue("OH");
    fireEvent.click(screen.getByRole("button", { name: /Save \/ Export/ }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Copy Reddit \/ forum summary/ }));
    await waitFor(() => expect(copiedText).toContain("**College 529 Plan Summary**"));
    expect(copiedText).toContain("Ohio 529 tax benefit");
    expect(copiedText).toContain("Interactive plan:");
  });

  it("Retirement SEO route opens the matching panel and copies a clean Reddit/forum summary", async () => {
    let copiedText = "";
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn(async (t) => { copiedText = t; }) },
    });
    history.replaceState(null, "", "/surviving-spouse-retirement-calculator/");
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(screen.getByRole("radio", { name: /Me \+ partner/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("button", { name: /If one partner dies early/ })).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: /Save \/ Export/ }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Copy Reddit \/ forum summary/ }));
    await waitFor(() => expect(copiedText).toContain("**Retirement Plan Summary**"));
    expect(copiedText).toContain("Social Security:");
    expect(copiedText).toContain("Interactive plan:");
  }, 20000);
});
