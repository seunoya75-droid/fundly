import React from "react";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { describe, it, expect, beforeEach } from "vitest";
import App from "../../src/App.jsx";
import { exampleGroups, cheaperOrder } from "../../src/retirement/Nudge.jsx";
import { planDefaults, simulate } from "../../src/retireEngine.js";
import { setActiveTheme, dropPendingUrl } from "../../src/ui.jsx";

beforeEach(() => { cleanup(); dropPendingUrl(); setActiveTheme("light"); sessionStorage.clear(); localStorage.clear(); history.replaceState(null, "", "/#retirement"); });

const labels = (plan) => exampleGroups(plan).map((g) => g.label);
const couple = () => { const p = planDefaults(); return { ...p, hh: 2, jointTaxable: p.people[0].taxable + p.people[1].taxable, people: p.people.map((q) => ({ ...q, taxable: 0 })) }; };
const salary = async (value) => {
  const el = (await screen.findAllByRole("textbox", { name: /Salary today/ })).at(-1);
  fireEvent.change(el, { target: { value } }); fireEvent.blur(el);
};

describe("Which inputs are still examples", () => {
  it("lists all three on the example, and drops each one once changed", () => {
    const p = planDefaults();
    expect(labels(p)).toEqual(["savings", "Social Security", "spending"]);
    expect(labels({ ...p, spend: 70000 })).toEqual(["savings", "Social Security"]);
    expect(labels({ ...p, people: [{ ...p.people[0], roth: 1 }, p.people[1]] })).toEqual(["Social Security", "spending"]);
    expect(labels({ ...p, people: [{ ...p.people[0], claimAge: 70 }, p.people[1]] })).toEqual(["savings", "spending"]);
  });
  it("looks at both people in a couple, and opens their card", () => {
    const p = couple();
    expect(labels(p)).toContain("savings");
    expect(labels({ ...p, people: [p.people[0], { ...p.people[1], preTax: 5 }] })).not.toContain("savings");
    expect(labels({ ...p, people: [p.people[0], { ...p.people[1], claimAge: 70 }] })).not.toContain("Social Security");
    expect(labels({ ...p, jointTaxable: 99000 })).not.toContain("savings");
    expect(exampleGroups(p)[0].open).toEqual({ ss0card: true, ss0bal: true });
  });
});

describe("The cheaper withdrawal order", () => {
  const tax = (r) => r.rows.reduce((a, x) => a + (x.retired ? x.tax || 0 : 0), 0);
  it("is only offered when it also leaves at least as much", () => {
    const d = planDefaults();
    let offered = 0;
    for (const preTax of [120000, 500000, 900000, 2000000]) for (const spend of [60000, 95000, 140000]) for (const order of ["conv", "smart", "prop"]) {
      const eff = { ...d, order, spend, people: [{ ...d.people[0], preTax, roth: 150000, taxable: 300000, income: 160000 }, d.people[1]] };
      const res = simulate(eff), save = cheaperOrder(eff, res, tax);
      if (save == null) continue;
      offered++;
      expect(save).toBeGreaterThanOrEqual(Math.max(5000, tax(res) * 0.05));
      const match = ["conv", "smart", "prop"].map((id) => simulate({ ...eff, order: id })).find((r) => Math.abs(tax(res) - tax(r) - save) < 1);
      expect(match.endTotal).toBeGreaterThanOrEqual(res.endTotal - 1);
    }
    expect(offered).toBeGreaterThan(0);
  });
});

describe("The line under the result", () => {
  it("stays away from the example, appears after an edit, opens a row, and stays dismissed", async () => {
    const page = render(<App />);
    await screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    expect(screen.queryByText(/Still example numbers/)).toBeNull();
    await salary("120000");
    await screen.findByText(/Still example numbers/);
    fireEvent.click(screen.getByRole("button", { name: "savings" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /^Saved so far/ })).toHaveAttribute("aria-expanded", "true"));
    fireEvent.click(screen.getByRole("button", { name: "Dismiss this tip" }));
    expect(screen.queryByText(/Still example numbers/)).toBeNull();
    page.unmount(); render(<App />);
    await screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    expect(screen.queryByText(/Still example numbers/)).toBeNull();
  });
});
