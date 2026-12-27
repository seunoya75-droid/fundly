import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import App from "../../src/App.jsx";
import RetirementPlanner from "../../src/Retirement.jsx";
import { setActiveTheme } from "../../src/ui.jsx";

beforeEach(() => { setActiveTheme("light"); history.replaceState(null, "", "/"); sessionStorage.clear(); localStorage.clear(); });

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
    expect(screen.queryByLabelText(/Employer contribution/)).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: /More saving options/ })[0]);
    expect(screen.getAllByLabelText(/Employer contribution/).length).toBeGreaterThan(0);
  });

  it("saved balances show open on the example plan, then fold into one summary row after an edit", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    const row = screen.getByRole("button", { name: /saved so far/i });
    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText(/Pre-tax \(401\(k\)/)).toBeTruthy();
    // Editing something else folds it, and the row still shows the total
    const ageIn = screen.getByLabelText(/Current age \(type a value\)/);
    fireEvent.change(ageIn, { target: { value: "41" } });
    fireEvent.blur(ageIn);
    expect(row).toHaveAttribute("aria-expanded", "false");
    expect(row.textContent).toMatch(/\$155k/);
    expect(screen.queryByLabelText(/Pre-tax \(401\(k\)/)).toBeNull();
    fireEvent.click(row);
    expect(screen.getByLabelText(/Roth \(Roth/)).toBeTruthy();
    expect(screen.getByLabelText(/Taxable \(brokerage/)).toBeTruthy();
  });

  it("saving and life-in-retirement groups are open on the example, then fold into summary rows", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    const saving = screen.getByRole("button", { name: /Saving from now/i });
    const life = screen.getByRole("button", { name: /Life in retirement/i });
    expect(saving).toHaveAttribute("aria-expanded", "true");
    expect(life).toHaveAttribute("aria-expanded", "true");
    const ageIn = screen.getByLabelText(/Current age \(type a value\)/);
    fireEvent.change(ageIn, { target: { value: "41" } });
    fireEvent.blur(ageIn);
    expect(saving).toHaveAttribute("aria-expanded", "false");
    expect(life).toHaveAttribute("aria-expanded", "false");
    expect(saving.textContent).toMatch(/\$[\d,]+\/mo/);
    expect(life.textContent).toMatch(/\$60k\/yr · to 95/);
    expect(screen.queryAllByLabelText(/Lifestyle spending per year/)).toHaveLength(0);
    fireEvent.click(life);
    expect(screen.getAllByLabelText(/Lifestyle spending per year/).length).toBeGreaterThan(0);
  });

  it("typing a balance keeps the balances open", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    const pre = screen.getByLabelText(/Pre-tax \(401\(k\)/);
    fireEvent.change(pre, { target: { value: "130000" } });
    fireEvent.blur(pre);
    expect(screen.getByRole("button", { name: /saved so far/i })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText(/Pre-tax \(401\(k\)/).value).toBe("130,000");
  });

  it("saved balances are typed, with no slider under them", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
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
    fireEvent.click(screen.getAllByRole("button", { name: /More saving options/ })[0]);
    expect(screen.getAllByRole("radiogroup", { name: /where other saving goes/ }).length).toBeGreaterThan(0); // default plan saves $300/mo
    fireEvent.change(screen.getAllByLabelText(/Other saving, per month/)[0], { target: { value: "0" } });
    expect(screen.queryByRole("radiogroup", { name: /where other saving goes/ })).toBeNull();
  });
});
