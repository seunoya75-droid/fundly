import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import CollegePlanner from "../../src/College.jsx";
import RetirementPlanner from "../../src/Retirement.jsx";
import { setActiveTheme, writeUrl, currentHash, currentUrl, dropPendingUrl, restoreUnwritten } from "../../src/ui.jsx";
import App from "../../src/App.jsx";
import { openSetup } from "./openSetup.js";
import { readFileSync } from "node:fs";

beforeEach(() => { dropPendingUrl(); setActiveTheme("light"); history.replaceState(null, "", "/"); sessionStorage.clear(); localStorage.clear(); });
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

describe("Address writes that don't land", () => {
  it.each([["throws", () => { throw new Error("SecurityError"); }], ["is silently dropped", () => {}]])("keeps the newest plan readable when replaceState %s", (_, refuse) => {
    vi.useFakeTimers();
    const real = history.replaceState.bind(history);
    const spy = vi.spyOn(history, "replaceState").mockImplementation(refuse);
    writeUrl("#p=newest");
    expect(location.hash).toBe("");
    expect(currentHash()).toBe("#p=newest");
    spy.mockImplementation(real);
    vi.advanceTimersByTime(1500);
    expect(location.hash).toBe("#p=newest");
  });
  it("switching planners while writes are refused keeps both typed plans", async () => {
    localStorage.setItem("fundly-goal", "retirement");
    render(<App />);
    const age = () => screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    fireEvent.change(await age(), { target: { value: "47" } });
    fireEvent.blur(await age());
    fireEvent.click(screen.getByRole("radio", { name: /college/i }));
    vi.spyOn(history, "replaceState").mockImplementation(() => { throw new Error("SecurityError"); });
    fireEvent.click(screen.getByRole("radio", { name: /retirement/i }));
    expect((await age()).value).toBe("47");
  });
});

describe("A doubled slash in the address", () => {
  it.each(["//", "//529-tax-deduction/ohio/"])("still writes and renders at %s", (path) => {
    history.replaceState(null, "", location.origin + path);
    college();
    expect(screen.getAllByText("Example plan").length).toBeGreaterThan(0);
    writeUrl(location.pathname + "#p=x");
    expect(location.pathname).toBe(path);
    expect(location.hash).toBe("#p=x");
  });
});

describe("Guide pages", () => {
  it.each([["/early-retirement-rule-of-55/", retirement], ["/surviving-spouse-retirement-calculator/", retirement], ["/529-tax-deduction/ohio/", college]])("keep the sample label after a reload of %s", (path, open) => {
    history.replaceState(null, "", path);
    const first = open();
    const address = location.pathname + location.hash;
    first.unmount();
    history.replaceState(null, "", address);
    open();
    expect(screen.getAllByText("Example plan").length).toBeGreaterThan(0);
  });
  it("keep an edit that lands on the site default through a reload", () => {
    history.replaceState(null, "", "/early-retirement-rule-of-55/");
    const first = retirement();
    const age = () => screen.getByRole("textbox", { name: /Retire at \(type a value\)/ });
    fireEvent.change(age(), { target: { value: "67" } });
    fireEvent.blur(age());
    first.unmount();
    retirement();
    expect(age().value).toBe("67");
  });
});

describe("A lock hidden by a cleared goal", () => {
  it("lets go when a monthly amount is typed", () => {
    college();
    fireEvent.click(screen.getAllByRole("switch")[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "edit" })[0]);
    const goal = screen.getByRole("textbox", { name: /Set a custom goal/ });
    fireEvent.change(goal, { target: { value: "" } });
    fireEvent.blur(goal);
    const monthly = () => screen.getAllByRole("textbox", { name: /Child 1.*Monthly contribution/ })[0];
    fireEvent.change(monthly(), { target: { value: "600" } });
    fireEvent.click(screen.getByRole("button", { name: /use the estimate/ }));
    expect(monthly().value).toBe("600");
    expect(monthly().disabled).toBe(false);
  });
});

describe("Saved so far", () => {
  it("stays open while the retire age moves through the Rule-of-55 range and out again", () => {
    retirement();
    openSetup();
    const balances = () => screen.getByRole("button", { name: /^Saved so far/ });
    if (balances().getAttribute("aria-expanded") !== "true") fireEvent.click(balances());
    for (const v of ["57", "62"]) {
      const age = screen.getByRole("textbox", { name: /Retire at \(type a value\)/ });
      fireEvent.change(age, { target: { value: v } });
      fireEvent.blur(age);
      expect(balances().getAttribute("aria-expanded")).toBe("true");
    }
  });
});

describe("A $0 spending target", () => {
  it("claims no percentage of it", () => {
    retirement();
    const spend = screen.getByRole("textbox", { name: /Lifestyle spending per year/ });
    fireEvent.change(spend, { target: { value: "0" } });
    fireEvent.blur(spend);
    expect(document.body.textContent).not.toMatch(/% of (your )?target/);
  });
});

describe("Refused writes and reloads", () => {
  const refuse = () => vi.spyOn(history, "replaceState").mockImplementation(() => { throw new Error("SecurityError"); });

  it("finishes an interrupted write after a reload of the stale address", () => {
    const spy = refuse();
    writeUrl("#p=newest");
    spy.mockRestore();
    expect(location.hash).toBe("");
    restoreUnwritten(); // what the next page load does
    expect(location.hash).toBe("#p=newest");
  });
  it("leaves a different address alone", () => {
    const spy = refuse();
    writeUrl("#p=old");
    spy.mockRestore();
    history.pushState(null, "", "/#p=pasted");
    restoreUnwritten();
    expect(location.hash).toBe("#p=pasted");
  });
  it("leaving a guide page during refused writes does not go back to the guide", () => {
    history.replaceState(null, "", "/529-tax-deduction/ohio/");
    render(<App />);
    const spy = refuse();
    fireEvent.click(screen.getByRole("radio", { name: /retirement/i }));
    expect(currentUrl().pathname).toBe("/");
    spy.mockRestore();
  });
});

describe("A bare goal address typed into the same tab", () => {
  it("restores that goal's plan instead of the example", async () => {
    localStorage.setItem("fundly-goal", "retirement");
    render(<App />);
    const age = () => screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    fireEvent.change(await age(), { target: { value: "47" } });
    fireEvent.blur(await age());
    fireEvent.click(screen.getByRole("radio", { name: /college/i }));
    history.pushState(null, "", "/#retirement");
    fireEvent(window, new PopStateEvent("popstate"));
    expect((await age()).value).toBe("47");
  });
});

describe("Privacy page", () => {
  it("lists every browser storage key the app writes", () => {
    const src = ["ui.jsx", "App.jsx", "College.jsx", "Retirement.jsx"].map((f) => readFileSync(`src/${f}`, "utf8")).join("\n");
    const legal = readFileSync("public/legal/index.html", "utf8");
    const keys = [...new Set(src.match(/"fundly-[a-z-]+"/g))];
    expect(keys.length).toBeGreaterThanOrEqual(5);
    keys.forEach((k) => expect(legal).toContain(k.slice(1, -1)));
  });
});

describe("Reloading while writes are still refused", () => {
  it("opens the planner the visitor switched to and keeps both plans", async () => {
    localStorage.setItem("fundly-goal", "college");
    const first = render(<App />);
    fireEvent.click(screen.getByRole("radio", { name: /retirement/i }));
    const age = () => screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    fireEvent.change(await age(), { target: { value: "47" } });
    fireEvent.blur(await age());
    fireEvent.click(screen.getByRole("radio", { name: /college/i }));
    fireEvent.change(screen.getAllByRole("textbox", { name: /Child 1.*Monthly contribution/ })[0], { target: { value: "777" } });
    const spy = vi.spyOn(history, "replaceState").mockImplementation(() => { throw new Error("SecurityError"); });
    fireEvent.click(screen.getByRole("radio", { name: /retirement/i }));
    first.unmount();
    render(<App />); // reload, with the browser still refusing
    expect((await age()).value).toBe("47");
    fireEvent.click(screen.getByRole("radio", { name: /college/i }));
    expect(screen.getAllByRole("textbox", { name: /Child 1.*Monthly contribution/ })[0].value).toBe("777");
    spy.mockRestore();
  });
});

describe("Moving through history", () => {
  const age = () => screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
  it("Back to a plain / reopens the planner that entry showed", async () => {
    localStorage.setItem("fundly-goal", "college");
    render(<App />);
    const entry = history.state;
    history.pushState(null, "", "/#retirement");
    fireEvent(window, new PopStateEvent("popstate"));
    await age();
    history.replaceState(entry, "", "/");
    fireEvent(window, new PopStateEvent("popstate"));
    expect(screen.getByRole("radio", { name: /college/i }).getAttribute("aria-checked")).toBe("true");
  });
  it("puts the plan back in the address after an in-page anchor is opened", async () => {
    localStorage.setItem("fundly-goal", "retirement");
    render(<App />);
    fireEvent.change(await age(), { target: { value: "47" } });
    fireEvent.blur(await age());
    history.pushState(null, "", "/#how");
    fireEvent(window, new PopStateEvent("popstate"));
    expect(location.hash).toMatch(/^#r=/);
    expect((await age()).value).toBe("47");
  });
});

describe("Out-of-date note on January 1", () => {
  it("names only the state rules, not the college costs", () => {
    vi.useFakeTimers({ now: new Date(2027, 0, 2), toFake: ["Date"] });
    history.replaceState(null, "", "/529-tax-deduction/ohio/");
    college();
    const notes = screen.getAllByRole("note").map((n) => n.textContent).filter((t) => t.includes("out of date"));
    expect(notes).toHaveLength(1);
    expect(notes[0]).toContain("state 529 rules are for 2026");
    expect(notes[0]).not.toContain("college costs");
  });
});
