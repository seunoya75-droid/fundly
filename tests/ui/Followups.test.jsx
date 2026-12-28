import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import CollegePlanner from "../../src/College.jsx";
import RetirementPlanner from "../../src/Retirement.jsx";
import { setActiveTheme, writeUrl } from "../../src/ui.jsx";
import { openSetup } from "./openSetup.js";

beforeEach(() => { setActiveTheme("light"); history.replaceState(null, "", "/"); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

const college = () => render(<CollegePlanner theme="light" setTheme={() => {}} goalPicker={null} />);
const retirement = () => render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);

describe("Example plan on guide pages", () => {
  it.each([["/529-tax-deduction/ohio/", college], ["/irmaa-retirement-calculator/", retirement], ["/early-retirement-rule-of-55/", retirement], ["/surviving-spouse-retirement-calculator/", retirement]])("labels the untouched sample numbers at %s", (path, open) => {
    history.replaceState(null, "", path);
    open();
    expect(screen.getAllByText("Example plan").length).toBeGreaterThan(0);
  });
});

describe("Removing the selected child", () => {
  it("returns to Combined so the tabs stay reachable", () => {
    college();
    fireEvent.click(screen.getByRole("button", { name: "3 children" }));
    const tabs = () => within(screen.getByRole("tablist", { name: "Chart view" })).getAllByRole("tab");
    fireEvent.click(tabs()[3]);
    fireEvent.click(screen.getByRole("button", { name: "2 children" }));
    expect(tabs()[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs().some((t) => t.getAttribute("tabindex") !== "-1")).toBe(true);
  });
});

describe("Scrubbing past a child", () => {
  it("says whose goal the percentage covers", () => {
    college();
    fireEvent.keyDown(screen.getByRole("slider", { name: /Fund growth by age/ }), { key: "Home" });
    expect(document.querySelector(".u-college-sections-ResultCard-8 span").textContent).toContain("of the goal for 1 of 2 children");
    expect(screen.getByRole("slider", { name: /Fund growth by age/ }).getAttribute("aria-valuetext")).toContain("the goal for 1 of 2 children");
  });
});

describe("A refused address write", () => {
  it("is tried again, and only the newest plan is written", () => {
    vi.useFakeTimers();
    const real = history.replaceState.bind(history);
    const spy = vi.spyOn(history, "replaceState").mockImplementation(() => { throw new Error("SecurityError"); });
    writeUrl("#p=older");
    writeUrl("#p=newer");
    spy.mockImplementation(real);
    vi.advanceTimersByTime(1500);
    expect(location.hash).toBe("#p=newer");
  });
});

describe("Rule of 55 note", () => {
  it("shows again when the retire age moves into range after the balances were folded", () => {
    retirement();
    openSetup();
    const balances = () => screen.getByRole("button", { name: /^Saved so far/ });
    if (balances().getAttribute("aria-expanded") === "true") fireEvent.click(balances());
    const age = screen.getByRole("textbox", { name: /Retire at \(type a value\)/ });
    fireEvent.change(age, { target: { value: "56" } });
    fireEvent.blur(age);
    expect(balances().getAttribute("aria-expanded")).toBe("true");
  });
});
