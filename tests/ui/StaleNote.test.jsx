import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import CollegePlanner from "../../src/College.jsx";
import { StaleNote, setActiveTheme } from "../../src/ui.jsx";
import RetirementPlanner from "../../src/Retirement.jsx";
import { planDefaults } from "../../src/retireEngine.js";

beforeEach(() => { setActiveTheme("light"); history.replaceState(null, "", "/"); });
afterEach(() => vi.useRealTimers());

describe("Out-of-date data notice", () => {
  it("renders nothing while the tables are current and a labelled note once they are stale", () => {
    const { container, rerender } = render(<StaleNote stale={false} what="rules" year={2027} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<StaleNote stale what="tax rules" year={2027} />);
    expect(screen.getByRole("note")).toHaveTextContent(/may be out of date.*tax rules are for 2027/i);
  });
  it("the college planner shows it only after the cost data has aged out", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 9));
    const a = render(<CollegePlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(screen.queryByText(/may be out of date/i)).toBeNull();
    a.unmount();
    vi.setSystemTime(new Date(2028, 0, 2));
    render(<CollegePlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(screen.getByText(/may be out of date/i)).toBeInTheDocument();
  });
});

describe("Out-of-date state tax notice in the retirement planner", () => {
  const show = (state, date) => {
    const plan = planDefaults(); plan.retState = state;
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify({ p: plan })));
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(date);
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    return screen.queryByText(/state tax rules are for 2026/i);
  };
  it("shows once a state is picked and the state year has passed", () => {
    expect(show("MN", new Date(2027, 0, 2))).toBeInTheDocument();
  });
  it("stays hidden while the state tables are current", () => {
    expect(show("MN", new Date(2026, 11, 9))).toBeNull();
  });
  it("stays hidden when no state is picked", () => {
    expect(show("", new Date(2027, 0, 2))).toBeNull();
  });
});
