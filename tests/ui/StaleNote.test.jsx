import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import CollegePlanner from "../../src/College.jsx";
import { StaleNote, setActiveTheme } from "../../src/ui.jsx";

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
