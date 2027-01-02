import React from "react";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { describe, it, expect, beforeEach } from "vitest";
import App from "../../src/App.jsx";
import { exampleGroups, cheaperOrder } from "../../src/retirement/nudgeRules.js";
import { planDefaults, simulate } from "../../src/retireEngine.js";
import { collegeExampleGroups } from "../../src/college/nudgeRules.js";
import { childDefaults } from "../../src/collegeMath.js";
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
    expect(labels(p)).toEqual(["savings", "monthly saving", "Social Security", "spending"]);
    expect(labels({ ...p, spend: 70000 })).toEqual(["savings", "monthly saving", "Social Security"]);
    expect(labels({ ...p, people: [{ ...p.people[0], roth: 1 }, p.people[1]] })).toEqual(["savings", "monthly saving", "Social Security", "spending"]);
    expect(labels({ ...p, people: [{ ...p.people[0], claimAge: 70 }, p.people[1]] })).toEqual(["savings", "monthly saving", "spending"]);
  });
  it("drops savings only once every balance is changed", () => {
    const p = planDefaults(), me = p.people[0];
    const with_ = (o) => labels({ ...p, people: [{ ...me, ...o }, p.people[1]] });
    expect(with_({ preTax: 1 })).toContain("savings");
    expect(with_({ preTax: 1, roth: 1 })).toContain("savings");
    expect(with_({ preTax: 1, roth: 1, taxable: 1 })).not.toContain("savings");
  });
  it("lands on a row, never in a field that already has the visitor's number", () => {
    for (const g of exampleGroups(planDefaults()).filter((g) => g.label !== "spending")) expect(g.target).toContain("data-row");
  });
  it("leaves out saving for someone retired or locked, and points at the partner who still saves", () => {
    const p = planDefaults(), me = p.people[0];
    expect(labels({ ...p, people: [{ ...me, age: 68, retAge: 68 }, p.people[1]] })).not.toContain("monthly saving");
    expect(labels({ ...p, people: [{ ...me, lock: true }, p.people[1]] })).not.toContain("monthly saving");
    const c = couple(), retiredMe = { ...c, people: [{ ...c.people[0], age: 68, retAge: 68 }, c.people[1]] };
    expect(exampleGroups(retiredMe).find((g) => g.label === "monthly saving").open).toEqual({ ss1card: true, ss1sav: true });
  });
  it("still lists Social Security when only the retirement age moved years worked", () => {
    const p = planDefaults();
    expect(labels({ ...p, people: [{ ...p.people[0], retAge: 55, ssYears: 33 }, p.people[1]] })).toContain("Social Security");
    expect(labels({ ...p, people: [{ ...p.people[0], ssYears: 28 }, p.people[1]] })).not.toContain("Social Security");
  });
  it("looks at both people in a couple, and opens their card", () => {
    const p = couple(), me = p.people[0], them = p.people[1];
    expect(exampleGroups(p)[0].open).toEqual({ ss0card: true, ss0bal: true });
    const mine = { ...p, people: [{ ...me, preTax: 1, roth: 1 }, them] };
    expect(exampleGroups(mine)[0].open).toEqual({ ss1card: true, ss1bal: true });
    const both = { ...p, people: [mine.people[0], { ...them, preTax: 1, roth: 1 }] };
    expect(exampleGroups(both)[0].open).toEqual({ joint: true });
    expect(labels({ ...both, jointTaxable: 99000 })).not.toContain("savings");
    expect(labels({ ...p, people: [me, { ...them, claimAge: 70 }] })).not.toContain("Social Security");
  });
});

describe("The cheaper withdrawal order", () => {
  const tax = (r) => r.rows.reduce((a, x) => a + (x.retired ? x.tax || 0 : 0), 0);
  it("is only offered when it also leaves at least as much", () => {
    const d = planDefaults();
    let offered = 0;
    for (const preTax of [120000, 500000, 900000, 2000000]) for (const spend of [60000, 95000, 140000]) for (const order of ["conv", "smart", "prop"]) {
      const eff = { ...d, order, spend, people: [{ ...d.people[0], preTax, roth: 150000, taxable: 300000, income: 160000 }, d.people[1]] };
      const res = simulate(eff), tip = cheaperOrder(eff, res, tax);
      if (tip == null) continue;
      const { save, id } = tip;
      offered++;
      expect(save).toBeGreaterThanOrEqual(Math.max(5000, tax(res) * 0.05));
      const match = simulate({ ...eff, order: id });
      expect(Math.abs(tax(res) - tax(match) - save)).toBeLessThan(1);
      expect(match.rows.at(-1).P).toBeLessThanOrEqual(res.rows.at(-1).P + 1); // tax put off is not tax saved
      expect(match.endTotal).toBeGreaterThanOrEqual(res.endTotal - 1);
    }
    expect(offered).toBeGreaterThan(0);
  });
});

describe("The line under the result", () => {
  it("stays away from the example, appears after an edit, opens a row, and stays dismissed", async () => {
    const page = render(<App />);
    await screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    expect(screen.queryByText(/Still to check/)).toBeNull();
    await salary("120000");
    await screen.findByText(/Still to check/);
    fireEvent.click(screen.getByRole("button", { name: "savings" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /^Saved so far/ })).toHaveAttribute("aria-expanded", "true"));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Saved so far/ })), { timeout: 5000 }); // the move waits for the row to open
    fireEvent.click(screen.getByRole("button", { name: "Dismiss this tip" }));
    expect(screen.queryByText(/Still to check/)).toBeNull();
    page.unmount(); render(<App />);
    await screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    expect(screen.queryByText(/Still to check/)).toBeNull();
  });
});

describe("College: what is still an example", () => {
  const base = () => ({ children: [childDefaults(0), childDefaults(1)], schoolType: "In-state public", aidPct: 0 });
  const names = (s) => collegeExampleGroups(s).map((g) => g.label);
  it("lists untouched children by name, then college type and aid", () => {
    const s = base();
    expect(names(s)).toEqual(["Child 1", "Child 2", "college type", "expected aid"]);
    expect(names({ ...s, children: [{ ...s.children[0], start: 9000, monthly: 700 }, { ...s.children[1], name: "Ada" }], aidPct: 20 })).toEqual(["Ada", "college type"]);
  });
  it("appears after an edit, opens that input, and can be dismissed", async () => {
    history.replaceState(null, "", "/#college");
    render(<App />);
    expect(screen.queryByText(/Still to check/)).toBeNull();
    const el = screen.getAllByRole("textbox", { name: /Child 1.*Monthly contribution/ })[0];
    fireEvent.change(el, { target: { value: "700" } }); fireEvent.blur(el);
    fireEvent.click(await screen.findByRole("button", { name: "Child 2", hidden: true })); // phones only, and jsdom is desktop width
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Child 2 name" })));
    fireEvent.click(screen.getByRole("button", { name: "Dismiss this tip", hidden: true }));
    expect(screen.queryByText(/Still to check/)).toBeNull();
  });
});

describe("The combined total says it mixes years", () => {
  const note = () => screen.queryByText(/^Adds balances at 18, in /);
  it("shows under the total for children who turn 18 in different years, and not otherwise", () => {
    history.replaceState(null, "", "/#college");
    render(<App />);
    expect(note()).toHaveTextContent(/in \d{4} and \d{4} dollars\./);
    fireEvent.click(screen.getByRole("button", { name: /^Today.s \$/ }));
    expect(screen.getByText(/^Adds balances at 18 \(/)).toHaveTextContent(/\(\d{4} and \d{4}\), in today.s dollars\./);
    fireEvent.click(screen.getByRole("button", { name: /^Future \$/ }));
    fireEvent.click(screen.getByRole("button", { name: "1 child" }));
    expect(note()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "2 children" }));
    const second = screen.getAllByRole("textbox", { name: /Child 2.*Current age/ })[0];
    const first = screen.getAllByRole("textbox", { name: /Child 1.*Current age/ }).at(-1);
    fireEvent.change(second, { target: { value: first.value } }); fireEvent.blur(second);
    expect(note()).toBeNull();
  });
});
