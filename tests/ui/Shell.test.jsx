import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import App from "../../src/App.jsx";
import RetirementPlanner from "../../src/Retirement.jsx";
import { setActiveTheme } from "../../src/ui.jsx";
import { openSetup } from "./openSetup.js";

beforeEach(() => { setActiveTheme("light"); history.replaceState(null, "", "/"); sessionStorage.clear(); localStorage.clear(); });

describe("In-page links", () => {
  it("clicking an in-page link scrolls to its target without changing the URL or history", async () => {
    localStorage.setItem("fundly-goal", "retirement");
    render(<App />);
    await screen.findByLabelText(/Current age \(type a value\)/, undefined, { timeout: 10000 }); // the first lazy load is slow when every file runs at once
    const before = { len: history.length, hash: location.hash };
    const target = document.getElementById("how");
    target.scrollIntoView = vi.fn();
    fireEvent.click(screen.getAllByRole("link", { name: "How it works" })[0]);
    expect(target.scrollIntoView).toHaveBeenCalled();
    expect(document.activeElement).toBe(target);
    expect({ len: history.length, hash: location.hash }).toEqual(before);
  });

  it("an in-page anchor such as #how does not rebuild the planner or lose typed numbers", async () => {
    localStorage.setItem("fundly-goal", "retirement");
    render(<App />);
    const age = await screen.findByLabelText(/Current age \(type a value\)/);
    fireEvent.change(age, { target: { value: "47" } });
    fireEvent.blur(age);
    expect(screen.getByLabelText(/Current age \(type a value\)/).value).toBe("47");
    // What a click on "How it works" does: the hash becomes #how and the browser fires popstate
    history.replaceState(null, "", "/#how");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByLabelText(/Current age \(type a value\)/).value).toBe("47");
  });
});

describe("Goal picker", () => {
  it("is one compact segmented control (two radios, one checked) and clicking switches the planner", async () => {
    render(<App />);
    const group = screen.getByRole("radiogroup", { name: "What are you saving for?" });
    const radios = within(group).getAllByRole("radio");
    expect(radios).toHaveLength(2);
    expect(radios.map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    expect(radios[0].textContent.trim()).toBe("College"); // short label; the long description is the accessible name
    expect(radios[1].getAttribute("aria-label")).toMatch(/^Retirement savings:/);
    fireEvent.click(radios[1]);
    expect(await screen.findByRole("heading", { level: 1, name: /Retirement/ })).toBeTruthy();
  });
});

describe("Retirement hero and setup stay uncluttered", () => {
  it("keeps the hero to the number, a verdict, three stats and the odds bar; the long fine print sits in a disclosure", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(document.querySelectorAll(".stat-row > div").length).toBeGreaterThanOrEqual(2);
    const how = document.querySelector("details.how-to-read");
    expect(how).toBeTruthy();
    expect(how.open).toBe(false);
    expect(how.textContent).toMatch(/steady return,? your plan supports/);
    expect(document.body.textContent).not.toMatch(/steady return supports/); // the old second metric beside the bar is gone
  });

  it("hides the secondary saving fields until asked", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    openSetup();
    expect(screen.queryByLabelText(/Employer contribution/)).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: /More saving options/ })[0]);
    expect(screen.getAllByLabelText(/Employer contribution/).length).toBeGreaterThan(0);
  });

  it("saved balances are one summary row with the total; opening it shows the three fields", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    const row = screen.getByRole("button", { name: /saved so far/i });
    expect(row).toHaveAttribute("aria-expanded", "false");
    expect(row.textContent).toMatch(/\$155k/);
    expect(screen.queryByLabelText(/Pre-tax \(401\(k\)/)).toBeNull();
    fireEvent.click(row);
    expect(screen.getByLabelText(/Pre-tax \(401\(k\)/)).toBeTruthy();
    expect(screen.getByLabelText(/Roth \(Roth/)).toBeTruthy();
    expect(screen.getByLabelText(/Taxable \(brokerage/)).toBeTruthy();
  });

  it("a Setup row names the panel it controls only while that panel exists", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    const rows = screen.getAllByRole("button").filter((b) => b.classList.contains("setup-toggle"));
    expect(rows.length).toBeGreaterThan(2);
    for (const row of rows) {
      const open = row.getAttribute("aria-expanded") === "true";
      const id = row.getAttribute("aria-controls");
      if (open) expect(document.getElementById(id), row.textContent).toBeTruthy();
      else expect(id, row.textContent).toBeNull();
    }
    const plan = screen.getByRole("button", { name: /Plan age & state/i });
    fireEvent.click(plan);
    expect(document.getElementById(plan.getAttribute("aria-controls"))).toBeTruthy();
    fireEvent.click(plan);
  });

  it("every Setup group starts folded into a summary row on the example, and spending is never folded", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    const balances = screen.getByRole("button", { name: /Saved so far/i });
    const saving = screen.getByRole("button", { name: /Saving from now/i });
    const plan = screen.getByRole("button", { name: /Plan age & state/i });
    for (const row of [balances, saving, plan]) expect(row).toHaveAttribute("aria-expanded", "false");
    // The summary shows the value, so a folded row still says what is in it
    expect(balances.textContent).toMatch(/\$155k/);
    // Lifestyle spending and its presets are never folded
    expect(screen.getAllByLabelText(/Lifestyle spending per year/).length).toBeGreaterThan(0);
    expect(screen.getByRole("group", { name: "Lifestyle spending presets" })).toBeTruthy();
    // Editing something does not move any group
    const ageIn = screen.getByLabelText(/Current age \(type a value\)/);
    fireEvent.change(ageIn, { target: { value: "41" } });
    fireEvent.blur(ageIn);
    expect(balances).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(/folded into a summary row/)).toBeNull();
    fireEvent.click(plan);
    expect(screen.getAllByLabelText(/Plan to age/).length).toBeGreaterThan(0);
  });

  it("editing inside the balances keeps them open and announces nothing", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    fireEvent.click(screen.getByRole("button", { name: /Saved so far/i }));
    const pre = screen.getByLabelText(/Pre-tax \(401\(k\)/);
    fireEvent.change(pre, { target: { value: "130000" } });
    fireEvent.blur(pre);
    expect(screen.getByRole("button", { name: /Saved so far/i })).toHaveAttribute("aria-expanded", "true");
    expect(screen.queryByText(/folded into a summary row/)).toBeNull();
  });

  it("the Social Security row says when a pension is set", () => {
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify({ p: { hh: 1, people: [{ age: 40, retAge: 67, income: 90000, pension: 1200 }] } })));
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    const ss = screen.getByRole("button", { name: /^Social Security \$/ });
    expect(ss.textContent).toMatch(/\+ \$1,200 pension/);
  });

  it("a couple's Setup flows with the page; one person stays pinned", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    const aside = document.getElementById("controls");
    expect(aside.className).not.toMatch(/ret-flow/);
    fireEvent.click(screen.getByRole("radio", { name: "Me + partner" }));
    expect(aside.className).toMatch(/ret-flow/);
    fireEvent.click(screen.getByRole("radio", { name: "Just me" }));
    expect(aside.className).not.toMatch(/ret-flow/);
  });

  it("a couple gets a titled spending card and a See chart link; one person gets neither", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(screen.queryByRole("link", { name: /See chart/ })).toBeNull();
    expect(screen.queryByText("Life in retirement")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Me + partner" }));
    expect(screen.getByRole("link", { name: /See chart/ })).toHaveAttribute("href", "#results");
    expect(screen.getByText("Life in retirement")).toBeTruthy();
    // The household note lives in the card title, so the spending hint stays short enough for one line
    expect(screen.getByText("whole household")).toBeTruthy();
    expect(screen.getAllByText("after tax, today’s $").length).toBeGreaterThan(0);
  });

  it("typing a balance keeps the balances open", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    fireEvent.click(screen.getByRole("button", { name: /saved so far/i }));
    const pre = screen.getByLabelText(/Pre-tax \(401\(k\)/);
    fireEvent.change(pre, { target: { value: "130000" } });
    fireEvent.blur(pre);
    expect(screen.getByRole("button", { name: /saved so far/i })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText(/Pre-tax \(401\(k\)/).value).toBe("130,000");
  });

  it("saved balances are typed, with no slider under them", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    openSetup();
    expect(screen.getAllByLabelText(/Pre-tax \(401\(k\)/).length).toBeGreaterThan(0);
    expect(screen.queryByLabelText(/Pre-tax.*\(slider\)/)).toBeNull();
    expect(screen.queryByLabelText(/Roth \(Roth.*\(slider\)/)).toBeNull();
    expect(screen.getAllByLabelText(/Salary today.*\(slider\)/).length).toBeGreaterThan(0);
  });

  it("hides person name inputs for a single user and shows them for a couple", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(screen.queryByLabelText("Person 1 name")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /Me \+ partner/ }));
    expect(screen.getByLabelText("Person 1 name")).toBeTruthy();
    // In a couple the partner starts folded into one summary row; open it to reach their fields
    expect(screen.queryByLabelText("Person 2 name")).toBeNull();
    const partner = screen.getByRole("button", { name: /^Partner .*person details/ });
    expect(partner).toHaveAttribute("aria-expanded", "false");
    expect(partner.textContent).toMatch(/→ 67/);
    fireEvent.click(partner);
    expect(partner).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText("Person 2 name")).toBeTruthy();
  });
});

describe("Other-saving destination", () => {
  it("only appears once there is other saving to place", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    openSetup();
    fireEvent.click(screen.getAllByRole("button", { name: /More saving options/ })[0]);
    expect(screen.getAllByRole("radiogroup", { name: /where other saving goes/ }).length).toBeGreaterThan(0); // default plan saves $300/mo
    fireEvent.change(screen.getAllByLabelText(/Other saving, per month/)[0], { target: { value: "0" } });
    expect(screen.queryByRole("radiogroup", { name: /where other saving goes/ })).toBeNull();
  });
});

describe("Logo", () => {
  it("scrolls to the top without leaving the page or touching the plan", async () => {
    localStorage.setItem("fundly-goal", "retirement");
    render(<App />);
    await screen.findByLabelText(/Current age \(type a value\)/);
    const before = { len: history.length, hash: location.hash };
    window.scrollTo = vi.fn();
    const notCancelled = fireEvent.click(screen.getByRole("link", { name: "Fundly home" }));
    expect(notCancelled).toBe(false);
    expect(window.scrollTo).toHaveBeenCalled();
    expect({ len: history.length, hash: location.hash }).toEqual(before);
  });
});

describe("Logo away from the home page", () => {
  it("moves to the home address in place, keeping the plan and what is only in memory", async () => {
    history.replaceState(null, "", "/529-tax-deduction/texas/");
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "3 children" }));
    fireEvent.change(screen.getByPlaceholderText(/Child 3.s name/), { target: { value: "Robin" } });
    fireEvent.click(screen.getByRole("button", { name: "2 children" }));
    window.scrollTo = vi.fn();
    expect(fireEvent.click(screen.getByRole("link", { name: "Fundly home" }))).toBe(false);
    expect(location.pathname).toBe("/");
    expect(location.hash).toMatch(/^#p=/); // the guide page's state comes along
    fireEvent.click(screen.getByRole("button", { name: "3 children" }));
    expect(screen.queryByDisplayValue("Robin")).toBeTruthy();
  });
});
