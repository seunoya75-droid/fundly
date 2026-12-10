import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import RetirementPlanner from "../../src/Retirement.jsx";
import { setActiveTheme } from "../../src/ui.jsx";

const renderPlanner = () => render(<RetirementPlanner theme="light" setTheme={() => {}} goalPicker={null} />);
beforeEach(() => { setActiveTheme("light"); history.replaceState(null, "", "/"); sessionStorage.clear(); });

describe("Retirement planner smoke", () => {
  it("switches to a couple without crashing and offers the surviving-spouse test", async () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("radio", { name: /Me \+ partner/ }));
    // Assumptions panel holds the couple-only control
    fireEvent.click(await screen.findByRole("button", { name: /Assumptions/ }));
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
    fireEvent.click(await screen.findByRole("button", { name: /Assumptions/ }));
    expect(screen.queryByRole("radiogroup", { name: "Who dies first in the test" })).toBeNull();
  }, 20000);
});
