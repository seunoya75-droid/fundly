import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, within, fireEvent, waitFor, cleanup } from "@testing-library/react";
import CollegePlanner from "../../src/College.jsx";
import { setActiveTheme } from "../../src/ui.jsx";
import { encodeState, childDefaults } from "../../src/collegeMath.js";

const renderPlanner = () => render(<CollegePlanner theme="light" setTheme={() => {}} goalPicker={null} />);
const taxToggle = () => screen.getAllByRole("button", { name: /State tax benefit/ }).find((b) => b.hasAttribute("aria-expanded"));
const viewTab = (name) => within(screen.getByRole("tablist", { name: "Chart view" })).getByRole("tab", { name });

beforeEach(() => { setActiveTheme("light"); history.replaceState(null, "", "/"); });

describe("Reset", () => {
  it("clears focus, state tax and the rate override; re-adding a 3rd child starts on Combined", () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("button", { name: "3 children" }));
    fireEvent.click(viewTab("Child 3"));
    expect(viewTab("Child 3")).toHaveAttribute("aria-selected", "true");

    fireEvent.click(taxToggle());
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "NY" } });
    fireEvent.change(screen.getByLabelText("State marginal tax rate (percent)"), { target: { value: "9" } });

    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    expect(screen.getByRole("button", { name: "2 children" })).toHaveAttribute("aria-pressed", "true");
    expect(taxToggle()).toHaveAttribute("aria-expanded", "false");
    expect(location.hash).toBe(""); // back to the default plan, clean URL

    fireEvent.click(screen.getByRole("button", { name: "3 children" }));
    expect(viewTab("Combined")).toHaveAttribute("aria-selected", "true");
    fireEvent.click(taxToggle());
    expect(screen.getByRole("combobox")).toHaveValue("");
    expect(screen.queryByLabelText("State marginal tax rate (percent)")).toBeNull();
  });
});

describe("State tax in share links", () => {
  it("restores state, filing and rate override from the link, and clamps a typed 500%", () => {
    const plan = { c: [childDefaults(0)], s: "In-state public", r: 8, i: 2.5, d: false, a: 0, ts: "NY", tj: false, tr: 6 };
    history.replaceState(null, "", "/#p=" + encodeState(plan));
    renderPlanner();
    expect(taxToggle()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("combobox")).toHaveValue("NY");
    expect(screen.getByRole("button", { name: "Single" })).toHaveAttribute("aria-pressed", "true");
    const rate = screen.getByLabelText("State marginal tax rate (percent)");
    expect(rate).toHaveValue(6);
    fireEvent.change(rate, { target: { value: "500" } });
    expect(JSON.parse(atob(location.hash.slice(3)))).toMatchObject({ tr: 15 }); // clamped in the plan right away
    fireEvent.blur(rate);
    expect(rate).toHaveValue(15); // and in the box once typing is done
    expect(location.hash).toContain("#p="); // the URL now carries the tax settings
    expect(JSON.parse(atob(location.hash.slice(3)))).toMatchObject({ ts: "NY", tj: false, tr: 15 });
  });
});

describe("State tax rate box", () => {
  it("can be cleared and retyped (it doesn't snap back while typing)", () => {
    const plan = { c: [childDefaults(0)], s: "In-state public", r: 8, i: 2.5, d: false, a: 0, ts: "OH", tj: true };
    history.replaceState(null, "", "/#p=" + encodeState(plan));
    renderPlanner();
    const rate = screen.getByLabelText("State marginal tax rate (percent)");
    fireEvent.change(rate, { target: { value: "" } });
    expect(rate).toHaveValue(null); // empty while typing
    fireEvent.change(rate, { target: { value: "6" } });
    expect(rate).toHaveValue(6);
  });
});

describe("Lock to goal", () => {
  it("reaches 100% of the goal in Future $ and in Today's $", () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("button", { name: "1 child" }));
    const sw = screen.getAllByRole("switch")[0];
    expect(sw).toHaveAttribute("aria-checked", "false");
    fireEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");
    expect(screen.getAllByText(/goal reached/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /Today’s \$/ }));
    expect(screen.getAllByText(/goal reached/).length).toBeGreaterThan(0);
  });
});

describe("Phone quick start", () => {
  it("shows the solved monthly amount while child 1 is locked to the goal", () => {
    renderPlanner();
    fireEvent.click(screen.getAllByRole("switch")[0]);
    fireEvent.click(screen.getByRole("button", { name: /Enter your own numbers|Adjust your numbers/ }));
    const quick = screen.getByRole("textbox", { name: /Quick start.*Monthly contribution/ });
    const card = screen.getAllByRole("textbox", { name: /Monthly contribution/ }).find((el) => el !== quick);
    expect(quick.value).toBe(card.value);
  });
});

describe("Negative return", () => {
  it("renders single- and multi-child views without crashing and says 'market loss'", () => {
    const kid = (o) => ({ ...childDefaults(0), start: 200000, monthly: 100, ...o });
    history.replaceState(null, "", "/#p=" + encodeState({ c: [kid({ age: 5 }), kid({ age: 10, start: 5000 })], s: "In-state public", r: -5, i: 2.5, d: false, a: 0 }));
    renderPlanner();
    expect(screen.getAllByText(/market loss/).length).toBeGreaterThan(0);
    fireEvent.click(viewTab("Child 1"));
    expect(screen.getAllByText(/market loss/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/\$-\d/); // never "$-99,845"
  });
});

describe("Hardening", () => {
  it("a crafted school name like 'toString' falls back to In-state", () => {
    history.replaceState(null, "", "/#p=" + btoa(JSON.stringify({ c: [childDefaults(0)], s: "toString", r: 8, i: 2.5, d: false, a: 0 })));
    renderPlanner();
    expect(screen.getByRole("button", { name: "In-state public" })).toHaveAttribute("aria-pressed", "true");
    expect(document.body.textContent).not.toMatch(/NaN/);
  });

  it("a slider grabbed by pointer (no focus, as in Safari) still re-fits after typing a bigger value", () => {
    renderPlanner();
    const slider = screen.getAllByRole("slider", { name: /Monthly.*\(slider\)/ })[0];
    const box = screen.getAllByRole("textbox", { name: /Monthly/ })[0];
    const max0 = Number(slider.getAttribute("max"));
    fireEvent.pointerDown(slider);
    fireEvent.change(slider, { target: { value: String(Math.round(max0 / 2)) } });
    expect(Number(slider.getAttribute("max"))).toBe(max0); // frozen while dragging
    fireEvent.pointerUp(slider);
    fireEvent.change(box, { target: { value: String(max0 * 3) } });
    expect(Number(slider.getAttribute("max"))).toBeGreaterThanOrEqual(max0 * 3);
  });
});

describe("Keyboard and ARIA", () => {
  it("Export menu: focus moves in, arrows move, Escape closes and returns focus", async () => {
    renderPlanner();
    const btn = screen.getByRole("button", { name: /Export/ });
    fireEvent.click(btn);
    const menu = screen.getByRole("menu");
    const items = within(menu).getAllByRole("menuitem");
    await waitFor(() => expect(document.activeElement).toBe(items[0]));
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(btn);
  });

  it("segmented controls, switches and drawers expose their state", () => {
    renderPlanner();
    expect(screen.getByRole("button", { name: "2 children" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "1 child" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "In-state public" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Private" }));
    expect(screen.getByRole("button", { name: "Private" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Future \$/ })).toHaveAttribute("aria-pressed", "true");
    for (const sw of screen.getAllByRole("switch")) expect(sw).toHaveAttribute("aria-checked");
    const adv = screen.getByRole("button", { name: /Assumptions/ });
    expect(adv).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(adv);
    expect(adv).toHaveAttribute("aria-expanded", "true");
  });

  it("the chart is a keyboard slider over age", () => {
    renderPlanner();
    const chart = screen.getByRole("slider", { name: /Fund growth by age/ });
    expect(chart).toHaveAttribute("aria-valuenow", "18");
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(chart).toHaveAttribute("aria-valuenow", "17");
    expect(chart.getAttribute("aria-valuetext")).toMatch(/^Age 17: \$/);
    fireEvent.keyDown(chart, { key: "Home" });
    expect(chart).toHaveAttribute("aria-valuenow", "4"); // youngest default child
    fireEvent.keyDown(chart, { key: "End" });
    expect(chart).toHaveAttribute("aria-valuenow", "18");
  });

  it("announces plan changes in a polite live region", async () => {
    renderPlanner();
    const live = document.querySelector('[aria-live="polite"]');
    expect(live.textContent).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "1 child" }));
    await waitFor(() => expect(live.textContent).toMatch(/^Projected at 18: \$[\d,]+, \d+% of the goal\.$/), { timeout: 2000 });
  });
});

describe("Numbers on screen follow first principles", () => {
  // Child 1 defaults: age 4, $450/mo; in-state public $32,030/yr today (College Board figure in COLLEGE); 5%/yr cost inflation.
  const plan = { c: [childDefaults(0)], s: "In-state public", r: 8, i: 2.5, d: false, a: 30, ts: "OH", tj: true };
  const fourYr = 32030 * Math.pow(1.05, 14) * (Math.pow(1.05, 4) - 1) / 0.05; // years 14…17 from now
  const goalFuture = 0.7 * fourYr;                                              // 30% expected aid
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const load = () => { history.replaceState(null, "", "/#p=" + encodeState(plan)); renderPlanner(); };

  it("the goal is the inflated four-year cost net of expected aid", () => {
    load();
    expect(document.body.textContent).toContain(money(goalFuture));
  });
  it("Today's $ divides the goal back by inflation without changing the plan", () => {
    load();
    fireEvent.click(screen.getByRole("button", { name: /Today/ }));
    expect(document.body.textContent).toContain(money(goalFuture / Math.pow(1.025, 14)));
  });
  it("the balance at 18 is the future value at the annual return, and Today's $ deflates it by inflation", () => {
    load();
    const i = Math.pow(1.08, 1 / 12) - 1, g = Math.pow(1 + i, 168), fv = 2000 * g + (450 * (g - 1)) / i; // $2,000 + $450/mo for 14 years at 8%
    expect(document.body.textContent).toContain(money(fv));
    fireEvent.click(screen.getByRole("button", { name: /Today/ }));
    expect(document.body.textContent).toContain(money(fv / Math.pow(1.025, 14)));
  });
  it("the lifetime state tax benefit adds up each year of contributions (Ohio: $4,000 × 2.75% × 14 years)", () => {
    load();
    expect(document.body.textContent).toContain("roughly " + money(4000 * 0.0275 * 14));
  });
});

describe("Scrubbing with children of different ages", () => {
  it("compares only children who exist at the scrubbed age with their own goals", () => {
    const plan = { c: [{ ...childDefaults(0), age: 4 }, { ...childDefaults(1), age: 10 }], s: "In-state public", r: 7, i: 2.5, d: false, a: 0 };
    history.replaceState(null, "", "/#p=" + encodeState(plan));
    renderPlanner();
    const slider = () => screen.getByRole("slider", { name: /Fund growth by age/ });
    const scrubTo4 = () => { slider().focus(); for (let k = 0; k < 14; k++) fireEvent.keyDown(slider(), { key: "ArrowLeft" }); return slider().getAttribute("aria-valuetext"); };
    const pct = (t) => Number(/(\d+)% of/.exec(t)[1]);
    const combined = scrubTo4();
    expect(combined).toMatch(/^Age 4:/);
    fireEvent.click(viewTab("Child 1"));
    const alone = scrubTo4();
    expect(pct(combined)).toBe(pct(alone)); // child 2 has no point at 4, so it adds neither balance nor goal
  });
});

describe("CSV export accuracy and injection hardening", () => {
  it("combined funded % in CSV matches hero/PDF (nominal basis) in Today's $ for children of different ages", () => {
    const plan = {
      c: [
        { name: "Young", age: 2, start: 0, monthly: 100, lock: false, goalOverride: null },
        { name: "Older", age: 15, start: 0, monthly: 100, lock: true, goalOverride: null },
      ],
      s: "In-state public", r: 7, i: 5, d: true, a: 0,
    };
    history.replaceState(null, "", "/#p=" + encodeState(plan));
    renderPlanner();
    const heroMatch = screen.getByText(/% of your combined goal/).textContent.match(/(\d+)%/);
    expect(heroMatch).not.toBeNull();
    const heroPct = Number(heroMatch[1]);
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
      const combLine = captured.split("\r\n").find((l) => l.startsWith("# Combined,"));
      expect(combLine).toBeDefined();
      const csvPct = Number(/funded (\d+)%/.exec(combLine)[1]);
      expect(csvPct).toBe(heroPct);
    } finally {
      blobSpy.mockRestore(); URL.createObjectURL = origCreate; URL.revokeObjectURL = origRevoke; clickSpy.mockRestore();
    }
  });

  it("neutralizes crafted newline and comma formula payloads in College CSV metadata rows", () => {
    const bad = {
      c: [
        { name: "a\r\n=CMD|'/C calc'!A0", age: 4, start: 0, monthly: 200, lock: false },
        { name: "b,=1+1", age: 9, start: 0, monthly: 200, lock: false },
      ],
      s: "In-state public", r: 7, i: 2.5, d: false, a: 0,
    };
    history.replaceState(null, "", "/#p=" + btoa(JSON.stringify(bad)));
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
      const lines = captured.replace(/^\uFEFF/, "").split("\r\n");
      expect(lines.some((l) => /^["']?=/.test(l))).toBe(false);
      const bLine = lines.find((l) => l.includes("b,=1+1"));
      expect(bLine).toBeDefined();
      expect(bLine.startsWith('"# b,=1+1",')).toBe(true);
    } finally {
      blobSpy.mockRestore(); URL.createObjectURL = origCreate; URL.revokeObjectURL = origRevoke; clickSpy.mockRestore();
    }
  });

  it("preserves starting principal and labels real erosion honestly in Today's $ when return is below inflation", () => {
    const plan = {
      c: [{ name: "Lump", age: 4, start: 10000, monthly: 0, lock: false, goalOverride: null }],
      s: "In-state public", r: 0, i: 2.5, d: true, a: 0,
    };
    history.replaceState(null, "", "/#p=" + encodeState(plan));
    renderPlanner();
    expect(document.body.textContent).toContain("$10,000");
    expect(document.body.textContent).toMatch(/loss after inflation/i);
    expect(document.body.textContent).not.toMatch(/market loss/i);
  });

  it("3-mode Share menu copies full /s/plan/, anonymized /s/anon/, or stripped /s/template/ link", async () => {
    const plan = {
      c: [{ name: "SecretName", age: 3, start: 88888, monthly: 777, lock: false, goalOverride: 300000 }],
      s: "Private", r: 7, i: 2.5, d: false, a: 10, ts: "NY", tj: true,
    };
    history.replaceState(null, "", "/#p=" + encodeState(plan));
    renderPlanner();
    const copiedUrls = [];
    const origClipboard = navigator.clipboard;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn(async (u) => { copiedUrls.push(u); }) },
    });
    try {
      const shareBtn = screen.getByRole("button", { name: /Share plan/ });
      fireEvent.click(shareBtn);
      fireEvent.click(screen.getByRole("menuitem", { name: /Copy full plan link/ }));
      await waitFor(() => expect(copiedUrls.length).toBe(1));
      expect(copiedUrls[0]).toContain("/s/plan/#p=");

      fireEvent.click(shareBtn);
      fireEvent.click(screen.getByRole("menuitem", { name: /Copy anonymized link/ }));
      await waitFor(() => expect(copiedUrls.length).toBe(2));
      expect(copiedUrls[1]).toContain("/s/anon/#p=");
      const anonDecoded = JSON.parse(decodeURIComponent(atob(copiedUrls[1].split("#p=")[1])));
      expect(anonDecoded.c[0].name).toBe("");
      expect(anonDecoded.c[0].start).toBe(88888);
      expect(anonDecoded.c[0].monthly).toBe(777);

      fireEvent.click(shareBtn);
      fireEvent.click(screen.getByRole("menuitem", { name: /Copy blank template/ }));
      await waitFor(() => expect(copiedUrls.length).toBe(3));
      expect(copiedUrls[2]).toContain("/s/template/#p=");
      const hash = copiedUrls[2].split("#p=")[1];
      const decoded = JSON.parse(decodeURIComponent(atob(hash)));
      expect(decoded.c[0].name).toBe("");
      expect(decoded.c[0].start).not.toBe(88888);
      expect(decoded.c[0].monthly).not.toBe(777);
      expect(decoded.c[0].goalOverride).toBeNull();
      expect(decoded.ts).toBe("NY");
      expect(decoded.s).toBe("Private");
    } finally {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: origClipboard });
    }
  });

  it("shows in-state plan requirement for non-parity credit states like Indiana", () => {
    const plan = { c: [childDefaults(0)], s: "In-state public", r: 7, i: 2.5, d: false, a: 0, ts: "IN", tj: true };
    history.replaceState(null, "", "/#p=" + encodeState(plan));
    renderPlanner();
    expect(document.body.textContent).toContain("Requires the in-state plan.");
  });
});

describe("Chart parity, Reset undo, and investment fees", () => {
  it("names a focused child's bands on the chart instead of in a legend, and keeps the Contributed / Growth figures below it", () => {
    renderPlanner();
    fireEvent.click(viewTab("Child 1"));
    // The legend row only exists for a goal line now; the two bands are labelled inside the chart
    const legend = document.querySelector(".u-college-sections-ResultCard-24");
    if (legend) {
      expect(within(legend).queryByText("Contributed")).toBeNull();
      expect(within(legend).queryByText("Compound growth")).toBeNull();
    }
    const line = document.querySelector(".college-breakdown");
    expect(line.textContent).toMatch(/Contributed/);
    expect(line.textContent).toMatch(/Growth/);
  });

  it("shows an Undo toast after Reset and restores the previous plan on Undo", () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("button", { name: "Private" }));
    expect(screen.getByRole("button", { name: "Private" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    expect(screen.getByRole("button", { name: "In-state public" })).toHaveAttribute("aria-pressed", "true");
    const undoBtn = screen.getByRole("button", { name: "Undo" });
    fireEvent.click(undoBtn);
    expect(screen.getByRole("button", { name: "Private" })).toHaveAttribute("aria-pressed", "true");
  });

  it("models optional investment fees in College Assumptions and shows dollar fee drag", () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("button", { name: /Assumptions/ }));
    const feeBox = screen.getByLabelText(/Investment fees \(expense ratio\) \(type a value\)/);
    fireEvent.change(feeBox, { target: { value: "0.5" } });
    fireEvent.blur(feeBox);
    expect(document.body.textContent).toMatch(/net 6\.5%/i);
    expect(document.body.textContent).toMatch(/Reduces your balance at 18 by about \$[\d,]+/i);
  });
});

describe("State tax link", () => {
  it("stays in the hero when the goal is cleared to $0", () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("button", { name: "1 child" }));
    fireEvent.click(screen.getByRole("button", { name: "edit" }));
    const goal = screen.getByRole("textbox", { name: /Set a custom goal/ });
    fireEvent.change(goal, { target: { value: "" } });
    fireEvent.blur(goal);
    expect(screen.queryByRole("button", { name: "Set expected aid" })).toBeNull(); // the progress block is gone
    expect(screen.getByRole("button", { name: "State tax benefit →" })).toBeTruthy();
  });
});

describe("Combined goal wording", () => {
  const open = (kids, aid = 0) => {
    history.replaceState(null, "", "#p=" + btoa(JSON.stringify({ c: kids, s: "In-state public", r: 7, i: 2.5, d: false, a: aid })));
    renderPlanner();
    return document.body.textContent;
  };
  const kid = (o) => ({ name: "", age: 4, start: 2000, monthly: 300, lock: false, goalOverride: null, ...o });

  it("says a child is short when only the total is covered, on screen and in the PDF", () => {
    const text = open([kid({ monthly: 3000 }), kid({ age: 9, monthly: 100 })]);
    expect(text).toMatch(/1\d\d% of your combined goal · \$[\d,]+ sticker · 1 child short/);
    expect(text).not.toContain("all goals reached");
    expect(text).toMatch(/combined college goal \(full sticker price\) · 1 child short/);
  });
  const scrubHome = () => fireEvent.keyDown(screen.getByRole("slider", { name: /Fund growth by age/ }), { key: "Home" });

  it("does not say all goals are reached at an age where a child isn't counted", () => {
    open([kid({ start: 300000 }), kid({ age: 9, monthly: 50 })]);
    scrubHome();
    expect(document.body.textContent).toContain("goal reached for 1 of 2 children");
    expect(document.body.textContent).not.toContain("all goals reached");
  });
  it("leaves a child with no goal out of the combined percentage", () => {
    // The goal line itself: page text runs neighbouring numbers together.
    const heroLine = () => document.querySelector(".u-college-sections-ResultCard-8 span").textContent;
    open([kid({ age: 9 })]);
    const alone = heroLine().match(/^(\d+)%/)[1];
    cleanup();
    open([kid({ monthly: 3000 }), kid({ age: 9 })]);
    fireEvent.click(screen.getAllByRole("button", { name: "edit" })[0]);
    const goal = screen.getByRole("textbox", { name: /Set a custom goal/ });
    fireEvent.change(goal, { target: { value: "" } });
    fireEvent.blur(goal);
    expect(heroLine()).toMatch(new RegExp(`^${alone}% of your combined goal`));
    expect(document.querySelector(".u-college-PrintReport-12").textContent).toMatch(new RegExp(`^${alone}% of the`)); // the PDF agrees
  });
  it("announces the same percentage while scrubbing", async () => {
    open([kid({}), kid({ age: 9 })]);
    fireEvent.click(screen.getByRole("button", { name: "3 children" }));
    const live = () => document.querySelector("[aria-live=polite]").textContent;
    await waitFor(() => expect(live()).toMatch(/combined goal/), { timeout: 2000 });
    const before = live();
    scrubHome();
    await new Promise((r) => setTimeout(r, 1200));
    expect(live()).toBe(before);
  });
  it("says all goals reached only when each child reaches their own", () => {
    expect(open([kid({ monthly: 3000 }), kid({ monthly: 3000 })])).toContain("all goals reached");
  });
  it("calls a typed goal custom, not sticker price or after aid", () => {
    const text = open([kid({ goalOverride: 100000 })], 30);
    expect(text).toContain("$100,000 (custom goal)");
    expect(text).not.toMatch(/\$100,000( sticker| \(after)/);
    expect(text).toMatch(/combined college goal \(custom goal\)/);
  });
  it("says when only some goals are typed", () => {
    expect(open([kid({ goalOverride: 100000 }), kid({ age: 9 })])).toContain("(includes a custom goal)");
  });
});

describe("Changing the number of children", () => {
  const count = (n) => fireEvent.click(screen.getByRole("button", { name: n === 1 ? "1 child" : `${n} children` }));
  const name3 = () => screen.queryByDisplayValue("Robin");
  const typeThird = () => {
    renderPlanner();
    count(3);
    const box = screen.getByPlaceholderText(/Child 3.s name/);
    fireEvent.change(box, { target: { value: "Robin" } });
  };
  it("keeps what was typed for a child removed and added back", () => {
    typeThird();
    count(2);
    expect(name3()).toBeNull();
    count(3);
    expect(name3()).toBeTruthy();
  });
  it("forgets removed children on Reset", () => {
    typeThird();
    count(2);
    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    count(3);
    expect(name3()).toBeNull();
  });
});

describe("Funded percentages and goalless children", () => {
  const clearGoal = (i) => {
    fireEvent.click(screen.getAllByRole("button", { name: "edit" })[i]);
    const box = screen.getByRole("textbox", { name: /Set a custom goal/ });
    fireEvent.change(box, { target: { value: "" } });
    fireEvent.blur(box);
  };
  const heroLine = () => document.querySelector(".u-college-sections-ResultCard-8 span").textContent;

  it("prints one percentage for the example plan: hero, PDF headline and PDF total agree", () => {
    renderPlanner();
    const pct = heroLine().match(/^(\d+)%/)[1];
    expect(document.querySelector(".u-college-PrintReport-12").textContent).toMatch(new RegExp(`^${pct}% of the`));
    const cells = [...document.querySelectorAll(".print-report tr")].at(-1).querySelectorAll("td");
    expect(cells[cells.length - 1].textContent).toBe(`${pct}%`);
  });
  it("says a child without a goal is not counted", () => {
    renderPlanner();
    clearGoal(0);
    expect(heroLine()).toContain("1 child without a goal not counted");
    expect(document.querySelector(".u-college-PrintReport-12").textContent).toContain("1 child without a goal not counted");
  });
  it("offers Undo when Reset would forget a removed child", () => {
    renderPlanner();
    fireEvent.click(screen.getByRole("button", { name: "3 children" }));
    fireEvent.click(screen.getByRole("button", { name: "2 children" }));
    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    expect(screen.getByRole("button", { name: "Undo" })).toBeTruthy();
  });
});

describe("Cleared goals and locks", () => {
  const clearFirstGoal = () => {
    fireEvent.click(screen.getAllByRole("button", { name: "edit" })[0]);
    const box = screen.getByRole("textbox", { name: /Set a custom goal/ });
    fireEvent.change(box, { target: { value: "" } });
    fireEvent.blur(box);
  };
  it("keeps a cleared goal through a reload", async () => {
    const first = renderPlanner();
    clearFirstGoal();
    await waitFor(() => expect(location.hash).toMatch(/^#p=/));
    first.unmount();
    renderPlanner();
    expect(document.querySelector(".u-college-sections-ResultCard-8 span").textContent).toContain("without a goal not counted");
  });
  it("frees the monthly field when a locked child's goal is cleared", () => {
    renderPlanner();
    fireEvent.click(screen.getAllByRole("switch")[0]);
    const monthly = () => screen.getAllByRole("textbox", { name: /Child 1.*Monthly contribution/ })[0];
    expect(monthly().disabled).toBe(true);
    clearFirstGoal();
    expect(monthly().disabled).toBe(false);
  });
});
