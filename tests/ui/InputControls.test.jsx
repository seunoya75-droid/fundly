import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import CollegePlanner from "../../src/College.jsx";
import RetirementPlanner from "../../src/Retirement.jsx";
import { setActiveTheme } from "../../src/ui.jsx";
import { openSetup } from "./openSetup.js";

beforeEach(() => {
  setActiveTheme("light");
  history.replaceState(null, "", "/");
  sessionStorage.clear();
  localStorage.clear();
});

describe("Field numeric input reliability across all Retirement & College fields", () => {
  it("preserves full-text selection on initial mouse click so typing immediately replaces an age, while allowing caret click afterwards", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    fireEvent.click(screen.getByRole("button", { name: /^Social Security \$/ }));
    const ssInput = screen.getByLabelText(/Claim Social Security at \(type a value\)/);
    fireEvent.focus(ssInput);
    const firstUp = new MouseEvent("mouseup", { bubbles: true, cancelable: true });
    ssInput.dispatchEvent(firstUp);
    expect(firstUp.defaultPrevented).toBe(true);

    // Second click while already focused is NOT prevented so user can place caret normally
    const secondUp = new MouseEvent("mouseup", { bubbles: true, cancelable: true });
    ssInput.dispatchEvent(secondUp);
    expect(secondUp.defaultPrevented).toBe(false);
  });

  it("handles multi-digit typing, Escape cancel, and blur clamping on Started/Claim Social Security, Pension, and Survivor ages", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    // Make person 67 and already retired so label reads "Started Social Security at"
    const ageIn = screen.getByLabelText(/Current age \(type a value\)/);
    fireEvent.change(ageIn, { target: { value: "6" } });
    expect(ageIn.value).toBe("6");
    fireEvent.change(ageIn, { target: { value: "67" } });
    fireEvent.blur(ageIn);
    expect(ageIn.value).toBe("67");

    fireEvent.click(screen.getByRole("button", { name: /already retired/i }));
    const ssIn = screen.getByLabelText(/Started Social Security at \(type a value\)/);
    expect(ssIn.getAttribute("inputmode")).toBe("numeric");

    // Typing "6" then "5" replaces cleanly without snapping to 62
    fireEvent.change(ssIn, { target: { value: "6" } });
    expect(ssIn.value).toBe("6");
    fireEvent.change(ssIn, { target: { value: "65" } });
    fireEvent.blur(ssIn);
    expect(ssIn.value).toBe("65");

    // Rejects decimals and negatives on integer age fields
    fireEvent.change(ssIn, { target: { value: "65.5" } });
    expect(ssIn.value).toBe("65");
    fireEvent.change(ssIn, { target: { value: "-6" } });
    expect(ssIn.value).toBe("65");

    // Escape discards partial draft and restores committed value
    fireEvent.change(ssIn, { target: { value: "5" } });
    expect(ssIn.value).toBe("5");
    fireEvent.keyDown(ssIn, { key: "Escape" });
    expect(ssIn.value).toBe("65");

    // Out-of-range low/high clamp on blur
    fireEvent.change(ssIn, { target: { value: "50" } });
    fireEvent.blur(ssIn);
    expect(ssIn.value).toBe("62");
    fireEvent.change(ssIn, { target: { value: "99" } });
    fireEvent.blur(ssIn);
    expect(ssIn.value).toBe("70");

    // Pension starts at (limits [50, 80])
    const penBox = screen.getByLabelText(/Pension, per month$/);
    fireEvent.change(penBox, { target: { value: "1000" } });
    const penAge = screen.getByLabelText(/Pension starts at \(type a value\)/);
    fireEvent.change(penAge, { target: { value: "5" } });
    expect(penAge.value).toBe("5");
    fireEvent.change(penAge, { target: { value: "58" } });
    fireEvent.blur(penAge);
    expect(penAge.value).toBe("58");
  }, 20000);

  it("allows Still working at age 80+ without silently flipping to Already retired, and lifts planTo above age", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    openSetup();
    const planToIn = screen.getByLabelText(/Plan to age \(type a value\)/);
    fireEvent.change(planToIn, { target: { value: "75" } });
    fireEvent.blur(planToIn);
    expect(planToIn.value).toBe("75");

    const ageIn = screen.getByLabelText(/Current age \(type a value\)/);
    fireEvent.change(ageIn, { target: { value: "82" } });
    fireEvent.blur(ageIn);
    expect(ageIn.value).toBe("82");
    expect(screen.getByRole("button", { name: /already retired/i })).toBeInTheDocument();
    expect(Number(screen.getByLabelText(/Retire at \(type a value\)/).value)).toBeGreaterThanOrEqual(83);
    expect(Number(screen.getByLabelText(/Plan to age \(type a value\)/).value)).toBeGreaterThanOrEqual(83);

    // Toggle Already retired -> Still working at 82 works
    fireEvent.click(screen.getByRole("button", { name: /already retired/i }));
    expect(screen.getByRole("radio", { name: "Already retired" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("radio", { name: "Still working" }));
    expect(screen.getByRole("button", { name: /already retired/i })).toBeInTheDocument();
  }, 20000);

  it("supports decimals and negatives on rate fields (401k decimal, return negative/decimal, inflation positive decimal)", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    openSetup();
    const k401 = screen.getByLabelText(/401\(k\) \/ 403\(b\) contribution \(type a value\)/);
    fireEvent.change(k401, { target: { value: "12.5" } });
    fireEvent.blur(k401);
    expect(k401.value).toBe("12.5");

    fireEvent.click(screen.getByRole("button", { name: /Assumptions/ }));
    const rAcc = screen.getByLabelText(/Return before retirement \(type a value\)/);
    expect(rAcc.getAttribute("inputmode")).toBe("decimal");
    fireEvent.change(rAcc, { target: { value: "-" } });
    expect(rAcc.value).toBe("-");
    fireEvent.change(rAcc, { target: { value: "-2.5" } });
    fireEvent.blur(rAcc);
    expect(rAcc.value).toBe("-2.5");

    const infl = screen.getByLabelText(/^Inflation \(type a value\)$/);
    fireEvent.change(infl, { target: { value: "-1" } });
    expect(infl.value).not.toBe("-1"); // negative blocked when limits[0] === 0
    fireEvent.change(infl, { target: { value: "3.25" } });
    fireEvent.blur(infl);
    expect(infl.value).toBe("3.25");
  }, 20000);

  it("Retirement Reset restores the balance chart tab and Example plan pill", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    const tabs = screen.getByRole("tablist", { name: "Chart view" });
    fireEvent.click(within(tabs).getByRole("tab", { name: "Taxes" }));
    expect(within(tabs).getByRole("tab", { name: "Taxes" })).toHaveAttribute("aria-selected", "true");

    const ageIn = screen.getByLabelText(/Current age \(type a value\)/);
    fireEvent.change(ageIn, { target: { value: "44" } });
    fireEvent.blur(ageIn);
    expect(screen.queryByText("Example plan")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    expect(within(tabs).getByRole("tab", { name: "Savings" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Example plan")).toBeInTheDocument();
  }, 20000);
});

describe("CurrencyInput comma editing and College Example plan pill", () => {
  it("Backspace right after a comma and Delete right before a comma remove the adjacent digit instead of getting stuck", () => {
    render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    const salary = screen.getByLabelText(/Salary today$/);
    fireEvent.change(salary, { target: { value: "120000" } });
    expect(salary.value).toBe("120,000");

    // Backspace with caret right after comma ("120,|000", index 4) deletes the "0" before the comma -> "12,000"
    salary.setSelectionRange(4, 4);
    fireEvent.keyDown(salary, { key: "Backspace" });
    expect(salary.value).toBe("12,000");

    // Delete with caret right before comma ("12|,000", index 2) deletes the "0" after the comma -> "1,200"
    salary.setSelectionRange(2, 2);
    fireEvent.keyDown(salary, { key: "Delete" });
    expect(salary.value).toBe("1,200");
  }, 20000);

  it("College shows Example plan pill on untouched default, keeps it on Today's $ toggle, hides on edit, and restores on Reset", () => {
    render(<CollegePlanner theme="light" setTheme={() => {}} goalPicker={null} />);
    expect(screen.getByText("Example plan")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Today’s \$/ }));
    expect(screen.getByText("Example plan")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Private" }));
    expect(screen.queryByText("Example plan")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    expect(screen.getByText("Example plan")).toBeInTheDocument();
  });
});

describe("ContactLink", () => {
  const realClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  const setClipboard = (v) => Object.defineProperty(navigator, "clipboard", { value: v, configurable: true });
  afterEach(() => { if (realClipboard) Object.defineProperty(navigator, "clipboard", realClipboard); else delete navigator.clipboard; });

  it("keeps the mailto link, shows the address on click, and only copies when Copy is pressed", async () => {
    const { ContactLink } = await import("../../src/ui.jsx");
    const writeText = vi.fn(() => Promise.resolve());
    setClipboard({ writeText });
    render(<ContactLink />);
    const a = screen.getByRole("link", { name: "Contact" });
    expect(a).toHaveAttribute("href", "mailto:fundlysavings@gmail.com");
    // The announcement region is mounted from the start (so screen readers pick up its changes) and empty.
    expect(screen.getByRole("status").textContent).toBe("");
    fireEvent.click(a);
    expect(screen.getByRole("status").textContent).toContain("fundlysavings@gmail.com");
    expect(writeText).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    expect(writeText).toHaveBeenCalledWith("fundlysavings@gmail.com");
    expect(await screen.findByRole("button", { name: "Copied", hidden: true })).toHaveTextContent("Copied");
    expect(screen.getByRole("status").textContent.trim()).toBe("Email address copied");
  });

  it("stays visible (no auto-hide that would drop keyboard focus) and says what to do when copying fails", async () => {
    vi.useFakeTimers();
    try {
      const { ContactLink } = await import("../../src/ui.jsx");
      setClipboard(undefined);
      render(<ContactLink />);
      fireEvent.click(screen.getByRole("link", { name: "Contact" }));
      const btn = screen.getByRole("button", { name: "Copy" });
      btn.focus();
      fireEvent.click(btn);
      expect(btn).toHaveTextContent("Copy it manually");
      expect(screen.getByRole("status").textContent).toMatch(/copy it with your keyboard/);
      vi.advanceTimersByTime(60000);
      expect(btn.isConnected).toBe(true);
      expect(document.activeElement).toBe(btn);
    } finally { vi.useRealTimers(); }
  });
});
