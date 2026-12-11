import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import RetirementPlanner from "../../src/Retirement.jsx";
import { setActiveTheme } from "../../src/ui.jsx";

const renderPlanner = () => render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
beforeEach(() => { setActiveTheme("light"); history.replaceState(null, "", "/"); sessionStorage.clear(); });

describe("Retirement planner smoke", () => {
  it("switches to a couple without crashing and offers the surviving-spouse test", async () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("radio", { name: /Me \+ partner/ }));
    // Dedicated couple-only panel in Go deeper holds the surviving-spouse test
    fireEvent.click(await screen.findByRole("button", { name: /If one partner dies early/ }));
    const group = await screen.findByRole("radiogroup", { name: "Who dies first in the test" });
    expect(within(group).getAllByRole("radio").map((r) => r.textContent)).toEqual(["Off", "You", "Partner"]);
    expect(screen.queryByText(/Surviving-spouse test is on/)).toBeNull();
    fireEvent.click(within(group).getByRole("radio", { name: "Partner" }));
    await waitFor(() => expect(screen.getByText(/Surviving-spouse test is on:/)).toBeInTheDocument(), { timeout: 5000 });
    expect(screen.getByText(/Partner dies at age/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Turn off" }));
    await waitFor(() => expect(screen.queryByText(/Surviving-spouse test is on/)).toBeNull());
  }, 20000);

  it("does not offer the test for a single person", async () => {
    renderPlanner();
    expect(screen.queryByRole("button", { name: /If one partner dies early/ })).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: /Assumptions/ }));
    expect(screen.queryByRole("radiogroup", { name: "Who dies first in the test" })).toBeNull();
  }, 20000);

  it("answers 'what do I need to save' in dollars per month, locks to it, and unlocks", async () => {
    renderPlanner();
    const lock = await screen.findByRole("switch", { name: /lock to the saving that reaches 85% odds · \$[\d,]+\/mo \(\d+% of pay\)/ }, { timeout: 25000 });
    fireEvent.click(lock);
    await waitFor(() => expect(screen.getByRole("switch", { name: /locked at \$[\d,]+\/mo/ })).toBeInTheDocument(), { timeout: 25000 });
    // the 401(k) and other-saving inputs are locked while it's on
    expect(screen.getByRole("slider", { name: /401\(k\) \/ 403\(b\) contribution/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("switch", { name: /locked at/ }));
    await waitFor(() => expect(screen.getByRole("switch", { name: /lock to the saving/ })).toBeInTheDocument(), { timeout: 25000 });
  }, 90000);

  it("reads correctly for an unnamed couple (no \"You\u2019s\", \"You retires\", \"You is\"…) and logs no React warnings", async () => {
    const errs = vi.spyOn(console, "error").mockImplementation(() => {});
    renderPlanner();
    fireEvent.click(screen.getByRole("radio", { name: /Me \+ partner/ }));
    for (const re of [/What would it take/, /Social Security timing|When to claim/, /If one partner dies early/, /Assumptions/]) {
      const b = screen.queryByRole("button", { name: re });
      if (b && b.getAttribute("aria-expanded") === "false") fireEvent.click(b);
    }
    await waitFor(() => expect(document.body.textContent).toMatch(/simulated markets/), { timeout: 25000 });
    await new Promise((r) => setTimeout(r, 1500));
    const txt = document.body.textContent;
    expect(txt).not.toMatch(/You\u2019s|You retires|You is\b|You gets|You stops|You dies|until You\b/);
    expect(errs.mock.calls.filter((c) => /unique "key"/.test(String(c[0])))).toEqual([]);
    errs.mockRestore();
  }, 60000);

  it("won't let the surviving-spouse test put a death before the person's current age", async () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("radio", { name: /Me \+ partner/ }));
    fireEvent.click(await screen.findByRole("button", { name: /If one partner dies early/ }));
    const group = await screen.findByRole("radiogroup", { name: "Who dies first in the test" });
    fireEvent.click(within(group).getByRole("radio", { name: "You" }));
    const typed = await screen.findByLabelText("Age at death (You) (type a value)");
    // the "Current age" input of the first person
    const ageIn = screen.getAllByLabelText(/Current age/)[0];
    fireEvent.change(ageIn, { target: { value: "70" } });
    fireEvent.blur(ageIn);
    await waitFor(() => expect(Number(screen.getByLabelText("Age at death (You) (type a value)").value)).toBeGreaterThanOrEqual(70));
    fireEvent.change(typed, { target: { value: "55" } });
    fireEvent.blur(typed);
    await waitFor(() => expect(Number(screen.getByLabelText("Age at death (You) (type a value)").value)).toBeGreaterThanOrEqual(70));
  }, 60000);

  it("unnamed-couple wording holds in the insight card and the Social Security table too", async () => {
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify({ p: { hh: 2, spend: 115000, people: [{ age: 38, claimAge: 65, retAge: 62 }, { age: 42, retAge: 65 }] } })));
    renderPlanner();
    await waitFor(() => expect(document.body.textContent).toMatch(/(To reach|For) 85% odds:/), { timeout: 40000 });
    for (const b of screen.queryAllByRole("button", { name: /Social Security|claim/i })) if (b.getAttribute("aria-expanded") === "false") fireEvent.click(b);
    const txt = document.body.textContent;
    expect(txt).toMatch(/of your pay|you retire at|raises your monthly/);
    expect(txt).not.toMatch(/You\u2019s|You retires|You is\b|You gets|You stops|until You\b/);
  }, 90000);

  it("already-retired flow opens Social Security options and shows 3-tile retiree summary", async () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("radio", { name: "Already retired" }));
    // Social Security & pension opens automatically and offers a direct link to enter the exact check
    expect(screen.getByRole("button", { name: /Social Security & pension/ })).toHaveAttribute("aria-expanded", "true");
    const strip = within(document.querySelector(".stat-strip"));
    expect(strip.getByText(/SS & pension/i)).toBeInTheDocument();
    expect(strip.getByText(/From savings/i)).toBeInTheDocument();
    expect(strip.getByText(/Total outflow/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Know your monthly Social Security check/ }));
    expect(screen.queryByLabelText(/Final salary/)).toBeNull();
  }, 20000);
});
