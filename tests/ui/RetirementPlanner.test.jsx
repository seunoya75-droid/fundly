import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import RetirementPlanner from "../../src/Retirement.jsx";
import { setActiveTheme } from "../../src/ui.jsx";
import { openSetup } from "./openSetup.js";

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
    openSetup();
    const lock = await screen.findByRole("switch", { name: /lock to the saving for an 85% chance · \$[\d,]+\/mo \(\d+% of pay\)/ }, { timeout: 25000 });
    fireEvent.click(lock);
    await waitFor(() => expect(screen.getByRole("switch", { name: /locked at \$[\d,]+\/mo/ })).toBeInTheDocument(), { timeout: 25000 });
    // the 401(k) and other-saving inputs are locked while it's on, with an explicit explanation under Other saving
    expect(screen.getByRole("slider", { name: /401\(k\) \/ 403\(b\) contribution/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /More saving options/ }));
    expect(screen.getByText(/Locked (overflow above your|at \$0 because)/i)).toBeInTheDocument();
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
    await waitFor(() => expect(document.body.textContent).toMatch(/To reach an 85% chance, you could/), { timeout: 40000 });
    fireEvent.click(screen.getByRole("button", { name: "See options" }));
    for (const b of screen.queryAllByRole("button", { name: /Social Security|claim/i })) if (b.getAttribute("aria-expanded") === "false") fireEvent.click(b);
    const txt = document.body.textContent;
    expect(txt).toMatch(/% of pay|You retire at|raises your monthly/);
    expect(txt).not.toMatch(/You\u2019s|You retires|You is\b|You gets|You stops|until You\b/);
  }, 90000);

  it("Apply in the 85% panel can be undone", async () => {
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify({ p: { spend: 72000, people: [{ retAge: 60 }] } })));
    renderPlanner();
    fireEvent.click(await screen.findByRole("button", { name: "See options" }, { timeout: 40000 }));
    const age = () => screen.getByLabelText(/Retire at \(type a value\)/).value;
    fireEvent.click(await screen.findByRole("button", { name: /^Apply: set your retirement age/ }, { timeout: 40000 }));
    await waitFor(() => expect(age()).not.toBe("60"));
    expect(screen.getByText(/^Retirement age set to \d+\.$/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(age()).toBe("60"));
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  }, 90000);

  it("already-retired flow opens Social Security options and shows 3-tile retiree summary", async () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("button", { name: /already retired/i }));
    // Social Security & pension opens automatically and offers a direct link to enter the exact check
    expect(screen.getByRole("button", { name: /^Social Security \$/ })).toHaveAttribute("aria-expanded", "true");
    const strip = within(document.querySelector(".stat-strip"));
    expect(strip.getByText(/SS & pension/i)).toBeInTheDocument();
    expect(strip.getByText(/From savings/i)).toBeInTheDocument();
    expect(strip.getByText(/Total outflow/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Know your monthly Social Security check/ }));
    expect(screen.queryByLabelText(/Final salary/)).toBeNull();
  }, 20000);

  it("does not crash when toggling Couple -> Single -> Couple with Partner selected in the surviving-spouse test", async () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("radio", { name: /Me \+ partner/ }));
    fireEvent.click(await screen.findByRole("button", { name: /If one partner dies early/ }));
    const group = await screen.findByRole("radiogroup", { name: "Who dies first in the test" });
    fireEvent.click(within(group).getByRole("radio", { name: "Partner" }));
    await waitFor(() => expect(screen.getByText(/Surviving-spouse test is on:/)).toBeInTheDocument(), { timeout: 5000 });
    fireEvent.click(screen.getByRole("radio", { name: /Just me/ }));
    await waitFor(() => expect(screen.queryByRole("button", { name: /If one partner dies early/ })).toBeNull());
    fireEvent.click(screen.getByRole("radio", { name: /Me \+ partner/ }));
    expect(await screen.findByRole("button", { name: /If one partner dies early/ })).toBeInTheDocument();
  }, 20000);

  it("shows current saving (not future-year draws) for a mixed working/retired couple", async () => {
    const mixed = {
      p: {
        hh: 2,
        people: [
          { age: 62, retAge: 62, income: 0, claimAge: 67 },
          { age: 58, retAge: 67, income: 100000, defPct: 12, matchPct: 4, otherMo: 350, claimAge: 67 },
        ],
      },
      d: 1,
    };
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify(mixed)));
    renderPlanner();
    const strip = within(document.querySelector(".stat-strip"));
    expect(strip.getByText(/Total saving|Saving now/i)).toBeInTheDocument();
    expect(strip.getByText(/once both retire/i)).toBeInTheDocument();
    expect(strip.queryByText(/this year’s draw/i)).toBeNull();
    expect(strip.queryByText(/guaranteed/i)).toBeNull();
  }, 20000);

  it("neutralizes crafted newline and comma formula payloads in Retirement CSV metadata rows", async () => {
    const crafted = {
      p: {
        hh: 2,
        people: [
          { name: "a\r\n=CMD|'/C calc'!A0" },
          { name: "b,=1+1" },
        ],
      },
      d: 1,
    };
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify(crafted)));
    renderPlanner();
    let captured = "";
    const OrigBlob = globalThis.Blob;
    const origCreate = URL.createObjectURL, origRevoke = URL.revokeObjectURL;
    const blobSpy = vi.spyOn(globalThis, "Blob").mockImplementation(function (parts, opts) {
      if (opts?.type?.startsWith("text/csv")) captured = parts.join("");
      return new OrigBlob(parts, opts);
    });
    URL.createObjectURL = vi.fn(() => "blob:test");
    URL.revokeObjectURL = vi.fn();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    try {
      fireEvent.click(screen.getByRole("button", { name: /Save \/ Export/ }));
      fireEvent.click(screen.getByRole("menuitem", { name: /Download CSV/ }));
      expect(captured).toContain("Fundly retirement projection");
      const lines = captured.replace(/^\uFEFF/, "").split("\r\n");
      expect(lines.some((l) => /^["']?=/.test(l))).toBe(false);
      // Comma in person 2's name must stay inside a quoted Column A comment cell, never leak =1+1 into Column B
      const p2Line = lines.find((l) => l.includes("b,=1+1"));
      expect(p2Line).toBeDefined();
      expect(p2Line.startsWith('"# b,=1+1",')).toBe(true);
    } finally {
      blobSpy.mockRestore(); URL.createObjectURL = origCreate; URL.revokeObjectURL = origRevoke; clickSpy.mockRestore();
    }
  }, 20000);

  it("omits interactive screen-only Social Security panel instructions from the static print report", async () => {
    const onTrack = {
      p: {
        hh: 1,
        spend: 55000,
        people: [{ age: 65, retAge: 65, preTax: 1800000, roth: 400000, taxable: 300000, claimAge: 67, income: 0 }],
      },
      d: 1,
    };
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify(onTrack)));
    renderPlanner();
    await waitFor(() => expect(document.body.textContent).toMatch(/Waiting from 67 to 70/), { timeout: 25000 });
    const printEl = document.querySelector(".print-report");
    expect(printEl).not.toBeNull();
    expect(printEl.textContent).toMatch(/Waiting from 67 to 70/);
    expect(printEl.textContent).not.toMatch(/Open .Social Security timing. below/);
  }, 30000);

  it("never renders NaN when claimAge or a partner's retAge lands at or past planTo (terminal row)", async () => {
    const edge = {
      p: {
        hh: 2,
        planTo: 70,
        people: [
          { age: 60, retAge: 65, income: 90000, claimAge: 70 },
          { age: 60, retAge: 75, income: 70000, claimAge: 70 },
        ],
      },
      d: 1,
    };
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify(edge)));
    renderPlanner();
    fireEvent.click(screen.getByRole("button", { name: /Taxes in retirement/ }));
    fireEvent.click(screen.getByRole("button", { name: /Compare to guidelines/ }));
    // The guidelines give positions, never a second verdict next to the odds.
    expect(document.body.textContent).not.toMatch(/\d of \d on track/);
    expect(screen.queryByRole("button", { name: /Pin to compare/ })).toBeNull();
    expect(document.body.textContent).not.toMatch(/\bNaN\b/);
    expect(screen.getAllByRole("link", { name: /About & FAQ/i }).length).toBeGreaterThan(0);
  }, 20000);

  it("typing multi-digit ages in Field textboxes never clamps on the first digit or switches to Already retired, and shows Example plan pill until edited", () => {
    renderPlanner();
    openSetup();
    expect(screen.getByText("Example plan")).toBeInTheDocument();
    // Toggling the Future $ / Today's $ display lens keeps the Example plan pill visible
    fireEvent.click(screen.getByRole("button", { name: /Future \$/ }));
    expect(screen.getByText("Example plan")).toBeInTheDocument();

    const ageIn = screen.getByLabelText(/Current age \(type a value\)/);
    const retIn = screen.getByLabelText(/Retire at \(type a value\)/);
    const planToIn = screen.getByLabelText(/Plan to age \(type a value\)/);

    // First keystroke "4" (on the way to "45") must NOT snap to "18"
    fireEvent.change(ageIn, { target: { value: "4" } });
    expect(ageIn.value).toBe("4");
    fireEvent.change(ageIn, { target: { value: "45" } });
    expect(ageIn.value).toBe("45");
    fireEvent.blur(ageIn);
    expect(ageIn.value).toBe("45");

    // First keystroke "5" in Retire at (on the way to "55") must NOT snap to age/40 or flip to Already retired
    fireEvent.change(retIn, { target: { value: "5" } });
    expect(retIn.value).toBe("5");
    expect(screen.getByRole("button", { name: /already retired/i })).toBeInTheDocument();
    fireEvent.change(retIn, { target: { value: "55" } });
    fireEvent.blur(retIn);
    expect(retIn.value).toBe("55");
    expect(screen.getByRole("button", { name: /already retired/i })).toBeInTheDocument();

    // Typing "9" -> "90" in Plan to age must NOT snap to "70"
    fireEvent.change(planToIn, { target: { value: "9" } });
    expect(planToIn.value).toBe("9");
    fireEvent.change(planToIn, { target: { value: "90" } });
    fireEvent.blur(planToIn);
    expect(planToIn.value).toBe("90");

    // Out-of-range value clamps on blur (not mid-typing)
    fireEvent.change(planToIn, { target: { value: "20" } });
    expect(planToIn.value).toBe("20");
    fireEvent.blur(planToIn);
    expect(planToIn.value).toBe("70");

    // Once numbers are edited, Example plan pill disappears
    expect(screen.queryByText("Example plan")).toBeNull();
  }, 20000);

  it("retyping the pre-tax balance keeps the Rule of 55 amount typed earlier", () => {
    renderPlanner();
    const retIn = screen.getByLabelText(/Retire at \(type a value\)/);
    fireEvent.change(retIn, { target: { value: "55" } });
    fireEvent.blur(retIn);
    openSetup();
    const eligible = screen.getByLabelText(/eligible current-employer 401\(k\)/i);
    fireEvent.change(eligible, { target: { value: "100000" } });
    fireEvent.blur(eligible);
    const pre = screen.getByLabelText(/Pre-tax \(401\(k\)/);
    // Typing a new balance digit by digit passes through tiny values on the way
    for (const v of ["4", "45", "450", "4500", "45000", "450000"]) fireEvent.change(pre, { target: { value: v } });
    fireEvent.blur(pre);
    expect(screen.getByLabelText(/eligible current-employer 401\(k\)/i).value).toBe("100,000");
  });

  it("suggests spending only from pay the plan still counts", () => {
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify({ p: { hh: 1, people: [{ age: 67, retAge: 67, income: 90000 }] } })));
    renderPlanner();
    expect(screen.queryByRole("group", { name: "Lifestyle spending presets" })).toBeNull();
    expect(screen.queryByText(/of today.s pay/)).toBeNull();
  });

  it("shows the Rule of 55 eligible-plan input for retirement at 55–59 and caps it at pre-tax savings", () => {
    renderPlanner();
    expect(screen.queryByLabelText(/eligible current-employer 401\(k\)/i)).toBeNull();
    const retIn = screen.getByLabelText(/Retire at \(type a value\)/);
    fireEvent.change(retIn, { target: { value: "55" } });
    fireEvent.blur(retIn);
    const eligible = screen.getByLabelText(/eligible current-employer 401\(k\)/i);
    fireEvent.change(eligible, { target: { value: "200000" } });
    fireEvent.blur(eligible);
    expect(eligible.value).toBe("120,000");
    fireEvent.change(screen.getByLabelText(/Pre-tax \(401\(k\), traditional IRA\)/), { target: { value: "50000" } });
    fireEvent.blur(screen.getByLabelText(/Pre-tax \(401\(k\), traditional IRA\)/));
    expect(screen.getByLabelText(/eligible current-employer 401\(k\)/i).value).toBe("50,000");
  }, 20000);

  it("shows shared Joint & taxable savings card for couples with expandable individual brokerages and basis step-up in surviving-spouse test", () => {
    renderPlanner();
    openSetup();
    // Single mode shows Taxable inside You, no Joint card
    expect(screen.getByLabelText(/Taxable \(brokerage, savings\)/)).toBeInTheDocument();
    expect(screen.queryByText(/Joint & taxable/)).toBeNull();

    // Switch to Me + partner -> moves default $15k+$5k cleanly into Joint brokerage & savings ($20,000)
    fireEvent.click(screen.getByRole("radio", { name: "Me + partner" }));
    // The Joint group folds into a summary row after the switch; the summary shows the moved total
    const jointRow = screen.getByRole("button", { name: /^Joint & taxable/ });
    expect(jointRow.textContent).toMatch(/\$20k/);
    fireEvent.click(jointRow);
    const jointBox = screen.getByLabelText(/Joint brokerage/);
    expect(jointBox.value).toBe("20,000");

    // Expand Separate individual brokerages and enter individual amounts
    const indivBtn = screen.getByRole("button", { name: /Separate individual brokerages/ });
    expect(indivBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(indivBtn);
    expect(indivBtn).toHaveAttribute("aria-expanded", "true");
    const yourInd = screen.getByLabelText(/Your individual/);
    const partnerInd = screen.getByLabelText(/Partner’s individual/);
    expect(yourInd.value).toBe("");
    expect(partnerInd.value).toBe("");

    fireEvent.change(jointBox, { target: { value: "100000" } });
    fireEvent.blur(jointBox);
    fireEvent.change(yourInd, { target: { value: "25000" } });
    fireEvent.blur(yourInd);
    expect(screen.getByText(/\$125,000/)).toBeInTheDocument();

    // Open Surviving-spouse panel, enable test, and verify basis step-up options update banner & print report
    fireEvent.click(screen.getByRole("button", { name: /If one partner dies early/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Partner" }));
    expect(screen.getByRole("radio", { name: "Common law" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("note").textContent).toMatch(/common-law basis step-up/i);
    expect(document.querySelector(".print-report").textContent).toMatch(/common-law basis step-up/i);

    fireEvent.click(screen.getByRole("radio", { name: "Community prop." }));
    expect(screen.getByRole("note").textContent).toMatch(/100% community-property basis step-up/i);

    fireEvent.click(screen.getByRole("radio", { name: "None (0%)" }));
    expect(screen.getByRole("note").textContent).toMatch(/no basis step-up/i);

    // Switching back to Just me carries joint + your individual ($125,000) so nothing typed is lost
    fireEvent.click(screen.getByRole("radio", { name: "Just me" }));
    const balRow = screen.getByRole("button", { name: /saved so far/i });
    if (balRow.getAttribute("aria-expanded") === "false") fireEvent.click(balRow);
    expect(screen.getByLabelText(/Taxable \(brokerage, savings\)/).value).toBe("125,000");
  }, 20000);

  it("auto-expands Separate individual brokerages when loading a couple share link with nonzero individual taxable balances", () => {
    const legacy = {
      p: {
        hh: 2,
        people: [
          { age: 55, retAge: 65, taxable: 60000 },
          { age: 53, retAge: 65, taxable: 40000 },
        ],
      },
      d: 1,
    };
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify(legacy)));
    renderPlanner();
    expect(screen.getByRole("button", { name: /Separate individual brokerages/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText(/Your individual/).value).toBe("60,000");
    expect(screen.getByLabelText(/Partner’s individual/).value).toBe("40,000");
  }, 20000);

  it("supports Match vs Automatic employer contribution mode and warns when deferral leaves match on the table", () => {
    renderPlanner();
    openSetup();
    const moreBtn = screen.getByRole("button", { name: /More saving options/ });
    expect(moreBtn.textContent).toMatch(/4% match/);

    // Lower 401(k) contribution to 0% -> shows match-left-on-the-table warning while in Match mode
    const defBox = screen.getByLabelText(/401\(k\) \/ 403\(b\) contribution \(type a value\)/);
    fireEvent.change(defBox, { target: { value: "0" } });
    fireEvent.blur(defBox);
    expect(screen.getByText(/only captures 0% of your 4% match/i)).toBeInTheDocument();

    // Open More saving options -> Match is active, shows capped note, switching to Automatic clears warning & updates pill
    fireEvent.click(moreBtn);
    expect(screen.getByRole("radio", { name: "Match" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(/Capped at your 0% deferral/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Automatic" }));
    expect(screen.getByRole("radio", { name: "Automatic" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(/Non-elective: paid as a % of pay even if you contribute 0%/i)).toBeInTheDocument();
    expect(screen.queryByText(/only captures 0% of your 4% match/i)).toBeNull();

    // Collapse More saving options -> summary shows "4% auto"
    fireEvent.click(moreBtn);
    expect(moreBtn.textContent).toMatch(/4% auto/);

    // Setting Employer contribution to 0% hides the Match / Automatic toggle
    fireEvent.click(moreBtn);
    const empBox = screen.getByLabelText(/Employer contribution \(type a value\)/);
    fireEvent.change(empBox, { target: { value: "0" } });
    fireEvent.blur(empBox);
    expect(screen.queryByRole("radio", { name: "Automatic" })).toBeNull();
  }, 20000);

  it("keeps the Saver’s Match eligibility assumption inside More saving options and off by default", () => {
    renderPlanner();
    openSetup();
    expect(screen.queryByLabelText(/Assume Saver’s Match eligibility/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /More saving options/ }));
    const optIn = screen.getByLabelText(/Assume Saver’s Match eligibility/);
    expect(optIn).not.toBeChecked();
    expect(optIn).toHaveAccessibleName("You — Assume Saver’s Match eligibility");
    fireEvent.click(optIn);
    expect(optIn).toBeChecked();
  });

  it("lets the salary based Social Security estimate use covered-work years", () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("button", { name: /^Social Security \$/ }));
    const years = screen.getByLabelText(/Total years worked \(type a value\)/);
    fireEvent.change(years, { target: { value: "0" } });
    fireEvent.blur(years);
    expect(screen.getByText(/Estimated benefit at 67:/).textContent).toContain("$0/mo");
  });

  it("sets the Rule of 55 SEO preset's default covered years to match its retirement age", () => {
    history.replaceState(null, "", "/early-retirement-rule-of-55/");
    renderPlanner();
    fireEvent.click(screen.getByRole("button", { name: /^Social Security \$/ }));
    expect(screen.getByLabelText(/Total years worked \(type a value\)/).value).toBe("33");
  });

  it("State in retirement dropdown prefills 2026 state tax rates, handles retirement-exempt & SS-taxing states, and syncs community-property basis step-up", () => {
    renderPlanner();
    openSetup();
    const stateSel = screen.getByLabelText("State in retirement");
    expect(stateSel.value).toBe("");
    expect(screen.getByText("3% tax")).toBeInTheDocument();

    // Switch to couple and open survivor panel to verify community-property sync
    fireEvent.click(screen.getByRole("radio", { name: "Me + partner" }));
    fireEvent.click(screen.getByRole("button", { name: /If one partner dies early/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Partner" }));
    expect(screen.getByRole("radio", { name: "Common law" })).toHaveAttribute("aria-checked", "true");

    // Texas -> 0% tax + community-property step-up
    fireEvent.change(stateSel, { target: { value: "TX" } });
    expect(screen.getByText("0% tax")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Community prop." })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(/No state income tax/)).toBeInTheDocument();

    // Illinois -> 0% retirement default (3A) + switches back to Common law + notes general rules before retirement
    fireEvent.change(stateSel, { target: { value: "IL" } });
    expect(screen.getByText("0% tax")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Common law" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(/Qualifying retirement withdrawals are modeled tax-free.*Illinois’s general tax rules apply to wages and realized gains/i)).toBeInTheDocument();

    // Colorado -> 3.2% + Social Security tax note
    fireEvent.change(stateSel, { target: { value: "CO" } });
    expect(screen.getByText("state brackets")).toBeInTheDocument();
    expect(screen.getByText(/Social Security is deductible from 65/i)).toBeInTheDocument();

    // California -> 2.6% + Community prop., then manually override to 6% in Assumptions
    fireEvent.change(stateSel, { target: { value: "CA" } });
    expect(screen.getByText("state brackets")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Community prop." })).toHaveAttribute("aria-checked", "true");

    fireEvent.click(screen.getByRole("button", { name: /Assumptions/ }));
    const assumeState = screen.getByLabelText("State in retirement (Assumptions)");
    expect(assumeState.value).toBe("CA");
    fireEvent.change(assumeState, { target: { value: "NY" } });
    expect(stateSel.value).toBe("NY");
    expect(screen.getByText("state brackets")).toBeInTheDocument();
    fireEvent.change(assumeState, { target: { value: "CA" } });
    const taxBox = screen.getByLabelText(/State income tax \(California\) \(type a value\)/);
    fireEvent.change(taxBox, { target: { value: "6" } });
    fireEvent.blur(taxBox);
    expect(screen.getByText("6% tax")).toBeInTheDocument();
    expect(screen.getAllByText(/Using your custom 6% rate for wages, retirement income, and realized gains in California/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /Use California’s rules again/ }));
    expect(screen.queryByText(/Using your custom/i)).toBeNull();
    expect(screen.queryByRole("button", { name: /rules again/ })).toBeNull();
  }, 20000);

  it("Lifestyle spending quick-fill pills update spend cleanly and Withdrawal strategy cards show bucket order and selection", () => {
    renderPlanner();
    openSetup();
    const spendInput = screen.getByLabelText("Lifestyle spending per year");
    // Default $90k salary -> Lean 50% ($45k), Typical 65% ($59k), Comfortable 80% ($72k)
    const leanBtn = screen.getByRole("button", { name: /Lean/ });
    const typBtn = screen.getByRole("button", { name: /Typical/ });
    const comfBtn = screen.getByRole("button", { name: /Comfortable/ });
    expect(leanBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(typBtn);
    expect(spendInput.value).toBe("59,000");
    expect(typBtn).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(comfBtn);
    expect(spendInput.value).toBe("72,000");
    expect(comfBtn).toHaveAttribute("aria-pressed", "true");

    // Typing a custom amount clears preset highlight
    fireEvent.change(spendInput, { target: { value: "63500" } });
    fireEvent.blur(spendInput);
    expect(comfBtn).toHaveAttribute("aria-pressed", "false");
    expect(typBtn).toHaveAttribute("aria-pressed", "false");

    // Open Withdrawal strategy panel and verify all 3 strategy cards + bucket flow indicators
    fireEvent.click(screen.getByRole("button", { name: /Withdrawal strategy/ }));
    expect(screen.getByRole("radio", { name: /Conventional/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(/Pre-tax ≤22%/)).toBeInTheDocument();
    expect(screen.getByText(/All buckets proportionally/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: /Pre-tax first/ }));
    expect(screen.getByRole("radio", { name: /Pre-tax first/ })).toHaveAttribute("aria-checked", "true");
  }, 20000);

  it("supports keyboard chart scrubbing, live growth breakdown, 401(k) Max button, two-part match, investment fees, and Reset undo", () => {
    renderPlanner();
    openSetup();
    // Keyboard chart scrubbing on Retirement matches College's role="slider"
    const chart = screen.getByRole("slider", { name: /Retirement projection by age/i });
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(screen.getByText(/Inspecting age 66/)).toBeInTheDocument();
    // The footer follows the scrub before retirement, like college's does, and goes back to "At retirement" on reset
    expect(screen.getByText("At age 66:")).toBeInTheDocument();
    expect(screen.queryByText("At retirement:")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByText("At retirement:")).toBeInTheDocument();
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    // Switching tabs clears scrub
    const tabs = screen.getByRole("tablist", { name: "Chart view" });
    fireEvent.click(within(tabs).getByRole("tab", { name: "Income" }));
    expect(screen.queryByText(/Inspecting age/)).toBeNull();
    fireEvent.keyDown(chart, { key: "Home" });
    expect(screen.getByText(/Income \$[\d,]+ vs\. outflow \$[\d,]+/)).toBeInTheDocument();
    fireEvent.click(within(tabs).getByRole("tab", { name: "Savings" }));

    // Growth breakdown appears below Savings legend
    expect(screen.getByText(/At retirement:/)).toBeInTheDocument();
    // The visible line keeps Started with and Growth; what you added (saved + match) opens from one link
    expect(screen.queryByText(/Employer match/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "What you added" }));
    expect(screen.getByText(/Employer match/)).toBeInTheDocument();

    // Live 401(k) dollar echo + Max button
    expect(screen.getByText(/\$9,000\/yr/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Max .* 401\(k\) contribution to 2027 limit/i }));
    expect(Number(screen.getByLabelText(/401\(k\) \/ 403\(b\) contribution \(type a value\)/).value)).toBeCloseTo(28.3, 1);

    // Two-part employer match: 50% match on 4% max requires 8% deferral
    const defBox = screen.getByLabelText(/401\(k\) \/ 403\(b\) contribution \(type a value\)/);
    fireEvent.change(defBox, { target: { value: "5" } });
    fireEvent.blur(defBox);
    fireEvent.click(screen.getByRole("button", { name: /More saving options/ }));
    fireEvent.click(screen.getByRole("radio", { name: "50%" }));
    expect(screen.getByText(/only captures 2\.5% of your 4% match \(needs 8% deferral at 50% match\)/i)).toBeInTheDocument();

    // Investment fees in Assumptions show net return & dollar drag
    fireEvent.click(screen.getByRole("button", { name: /Assumptions/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced assumptions/ }));
    const feeBox = screen.getByLabelText(/Investment fees \(expense ratio\) \(type a value\)/);
    fireEvent.change(feeBox, { target: { value: "0.5" } });
    fireEvent.blur(feeBox);
    expect(document.body.textContent).toMatch(/net 6\.5% \/ 4\.5%/i);
    expect(document.body.textContent).toMatch(/Reduces your balance at retirement by about \$[\d,]+/i);

    // Reset + Undo restores the edited state
    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    expect(screen.getByText("Example plan")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.queryByText("Example plan")).toBeNull();
    expect(screen.getByLabelText(/401\(k\) \/ 403\(b\) contribution \(type a value\)/).value).toBe("5");
  }, 20000);

  it("places How to read this at the top of the chart and offers a −25% crash test on Good vs. bad markets", () => {
    renderPlanner();
    // How to read this lives inside the main ResultCard at the top of the chart
    const how = document.querySelector(".panel-card details.how-to-read.chart-how");
    expect(how).toBeTruthy();
    expect(how.open).toBe(false);

    // Switch to Good vs. bad markets tab and toggle the crash test
    const tabs = screen.getByRole("tablist", { name: "Chart view" });
    fireEvent.click(within(tabs).getByRole("tab", { name: /Good vs\. bad markets/ }));
    expect(screen.getByText(/\d+ markets with good and bad years/i)).toBeInTheDocument();

    const crashBtn = screen.getByRole("button", { name: /Test −25% crash at age 67/i });
    expect(crashBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(crashBtn);
    expect(crashBtn).toHaveAttribute("aria-pressed", "true");
    expect(document.body.textContent).toMatch(/With a −25% crash at age 67:/);
    // Crash test is a local overlay — it does not mark the example plan as edited or mutate the URL hash
    expect(screen.getByText("Example plan")).toBeInTheDocument();
    expect(location.hash).toBe("");
  }, 20000);

  it("handles legacy drift links, IRS-capped match echo, 2-decimal Max button, Escape cancel, and fee-loss label", () => {
    const legacy = {
      p: {
        hh: 1,
        drift: -1,
        people: [{ age: 40, retAge: 67, income: 200000, defPct: 10, matchPct: 6, matchRate: 50 }],
      },
      d: 1,
    };
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify(legacy)));
    renderPlanner();
    openSetup();

    // Legacy non-zero drift surfaces in Assumptions with 1-click Reset to 0%
    fireEvent.click(screen.getByRole("button", { name: /Assumptions/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced assumptions/ }));
    expect(screen.getByLabelText(/Yearly spending change \(type a value\)/)).toHaveValue("-1");
    fireEvent.click(screen.getByRole("button", { name: /Reset to 0%/ }));
    expect(screen.queryByLabelText(/Yearly spending change \(type a value\)/)).toBeNull();

    // 2-decimal Max button at $200k sets 12.75% ($25,500) and hides once maxed
    const maxBtn = screen.getByRole("button", { name: /Max .* 401\(k\) contribution/i });
    fireEvent.click(maxBtn);
    const defBox = screen.getByLabelText(/401\(k\) \/ 403\(b\) contribution \(type a value\)/);
    expect(defBox.value).toBe("12.75");
    expect(screen.queryByRole("button", { name: /Max .* 401\(k\) contribution/i })).toBeNull();

    // High-salary capped employer match echo respects $25,500 IRS cap (50% of $25,500 = $12,750, not $18,000)
    const salBox = screen.getByRole("textbox", { name: /Salary today/ });
    fireEvent.change(salBox, { target: { value: "300000" } });
    fireEvent.blur(salBox);
    fireEvent.change(defBox, { target: { value: "12" } });
    fireEvent.blur(defBox);
    fireEvent.click(screen.getByRole("button", { name: /More saving options/ }));
    expect(document.body.textContent).toContain("+$12,750/yr, capped by $25,500 401(k) limit");

    // Focused Field Escape cancels draft without committing or clamping
    const ageBox = screen.getByLabelText(/Current age \(type a value\)/);
    ageBox.focus();
    fireEvent.change(ageBox, { target: { value: "5" } });
    fireEvent.keyDown(ageBox, { key: "Escape" });
    expect(ageBox.value).toBe("40");
    expect(screen.queryByText(/Adjusted to/i)).toBeNull();

    // Fee-driven negative net return in Future $ reads "Loss after fees"
    fireEvent.click(screen.getByRole("button", { name: /Future \$/ }));
    const retAcc = screen.getByLabelText(/Return before retirement \(type a value\)/);
    const feeIn = screen.getByLabelText(/Investment fees \(expense ratio\) \(type a value\)/);
    fireEvent.change(retAcc, { target: { value: "1" } });
    fireEvent.blur(retAcc);
    fireEvent.change(feeIn, { target: { value: "2" } });
    fireEvent.blur(feeIn);
    expect(document.body.textContent).toMatch(/Loss after fees/);
  }, 20000);
  it("Max at $75k, $150k, $300k and $600k salaries does not trigger a false 'over the limit' warning (float rounding)", () => {
    for (const income of [75000, 150000, 300000, 600000]) {
      history.replaceState(null, "", "/#r=" + btoa(JSON.stringify({ p: { hh: 1, people: [{ age: 40, retAge: 67, income, defPct: 1, matchPct: 0 }] }, d: 1 })));
      const { unmount } = renderPlanner();
    openSetup();
      fireEvent.click(screen.getByRole("button", { name: /Max .* 401\(k\) contribution/i }));
      expect(document.body.textContent).not.toMatch(/over the \$25,500 2027 limit/);
      expect(screen.queryByRole("button", { name: /Max .* 401\(k\) contribution/i })).toBeNull();
      unmount();
    }
  }, 20000);
  it("shows legacy spending drift in the closed Assumptions summary, keeps its box while typing through 0, and Escape keeps an applied in-range value", () => {
    const link = { p: { hh: 1, drift: -1, people: [{ age: 40, retAge: 67, income: 100000, defPct: 10 }] }, d: 1 };
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify(link)));
    renderPlanner();
    expect(document.body.textContent).toMatch(/spending -1%\/yr/);
    fireEvent.click(screen.getByRole("button", { name: /Assumptions/ }));
    fireEvent.click(screen.getByRole("button", { name: /Advanced assumptions/ }));
    const box = screen.getByLabelText(/Yearly spending change \(type a value\)/);
    box.focus();
    fireEvent.change(box, { target: { value: "0" } });
    expect(screen.getByLabelText(/Yearly spending change \(type a value\)/)).toBe(box);
    fireEvent.change(box, { target: { value: "0.5" } });
    expect(box.value).toBe("0.5");
    fireEvent.click(screen.getByRole("button", { name: /Reset to 0%/ }));
    expect(screen.queryByLabelText(/Yearly spending change \(type a value\)/)).toBeNull();

    // Escape ends the edit. An in-range value was already applied (with its knock-on changes), so it stays.
    const age = screen.getByLabelText(/Current age \(type a value\)/);
    age.focus();
    fireEvent.change(age, { target: { value: "45" } });
    fireEvent.keyDown(age, { key: "Escape" });
    expect(age.value).toBe("45");
  }, 20000);

  it("match advice never asks a high earner for more than the IRS limit allows", () => {
    const link = { p: { hh: 1, people: [{ age: 40, retAge: 67, income: 250000, defPct: 10, matchPct: 6, matchRate: 50 }] }, d: 1 };
    history.replaceState(null, "", "/#r=" + btoa(JSON.stringify(link)));
    renderPlanner();
    openSetup();
    fireEvent.click(screen.getByRole("button", { name: /More saving options/ }));
    const text = document.body.textContent;
    expect(text).toContain("Up to 10.2% (the $25,500 limit)");
    expect(text).toContain("$12,750/yr");
    expect(text).not.toMatch(/needs 12%/);
  }, 20000);

  it("less-used assumptions start under Advanced, which says how many were changed", async () => {
    renderPlanner();
    fireEvent.click(await screen.findByRole("button", { name: /Assumptions/ }));
    const toggle = screen.getByRole("button", { name: /Advanced assumptions/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle.textContent).toMatch(/using defaults/);
    expect(screen.queryByLabelText(/Dividends \(type a value\)/)).toBeNull();
    fireEvent.click(toggle);
    const div = screen.getByLabelText(/Dividends \(type a value\)/);
    fireEvent.change(div, { target: { value: "2" } });
    fireEvent.blur(div);
    await waitFor(() => expect(toggle.textContent).toMatch(/1 changed/));
  }, 30000);
});
