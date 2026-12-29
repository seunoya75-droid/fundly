import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { describe, it, expect, beforeEach } from "vitest";
import App from "../../src/App.jsx";
import { setActiveTheme, dropPendingUrl, encodeB64 } from "../../src/ui.jsx";

beforeEach(() => { cleanup(); dropPendingUrl(); setActiveTheme("light"); sessionStorage.clear(); localStorage.clear(); history.replaceState(null, "", "/"); });

const monthly = () => screen.getAllByRole("textbox", { name: /Child 1.*Monthly contribution/ })[0];
const type = (el, value) => { fireEvent.change(el, { target: { value } }); fireEvent.blur(el); };
// A new page in the same tab: the old one is gone, sessionStorage stays.
const open = (path, before) => { before?.unmount(); history.pushState(null, "", path); return render(<App />); };
const friend = `#p=${encodeB64({ c: [{ name: "", age: 5, start: 1000, monthly: 111 }], r: 7, i: 2.5, d: false, a: 0 })}`;
const typedOnOhio = () => { const page = open("/529-tax-deduction/ohio/"); type(monthly(), "777"); return page; };

describe("A typed plan survives moving between pages", () => {
  it("opening a second state guide, then the home page", () => {
    const texas = open("/529-tax-deduction/texas/", typedOnOhio());
    expect(monthly().value).not.toBe("777"); // the guide shows its own sample
    open("/", texas);
    expect(monthly().value).toBe("777");
  });
  it("the logo on a second guide page", async () => {
    open("/529-tax-deduction/texas/", typedOnOhio());
    fireEvent.click(screen.getByRole("link", { name: "Fundly home" }));
    expect(location.pathname).toBe("/");
    expect(monthly().value).toBe("777");
  });
  it("opening someone else's link, then the home page", () => {
    const theirs = open(`/s/plan/${friend}`, typedOnOhio());
    expect(monthly().value).toBe("111");
    open("/", theirs);
    expect(monthly().value).toBe("777");
  });
  it("opening someone else's link at the home address", () => {
    const theirs = open(`/${friend}`, typedOnOhio());
    open("/", theirs);
    expect(monthly().value).toBe("777");
  });
  it("an in-page anchor opened by address, then reloaded", () => {
    open("/#how", typedOnOhio());
    expect(monthly().value).toBe("777");
  });
  it("Back to the plain home address", () => {
    render(<App />);
    history.pushState(null, "", `/${friend}`);
    fireEvent(window, new PopStateEvent("popstate"));
    type(monthly(), "888");
    history.pushState(null, "", "/");
    fireEvent(window, new PopStateEvent("popstate"));
    expect(monthly().value).toBe("888");
  });
});

describe("The plan on screen", () => {
  it("survives a reload after switching planners, even if it was only opened", async () => {
    localStorage.setItem("fundly-goal", "college");
    const own = typedOnOhio();
    const theirs = open(`/${friend}`, own);
    fireEvent.click(screen.getByRole("radio", { name: /retirement/i }));
    await screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    theirs.unmount(); render(<App />); // reload
    await screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    fireEvent.click(screen.getByRole("radio", { name: /college/i }));
    expect(monthly().value).toBe("111");
  });
  it("is not swapped by the logo when the guide address carried it", () => {
    const a = typedOnOhio();
    const address = location.pathname + location.hash;
    const texas = open("/529-tax-deduction/texas/", a);
    type(monthly(), "888");
    open(address, texas); // back to the Ohio entry
    expect(monthly().value).toBe("777");
    fireEvent.click(screen.getByRole("link", { name: "Fundly home" }));
    expect(monthly().value).toBe("777");
  });
});

describe("What is not the visitor's own stays put", () => {
  it("a shared plan is what the goal switch brings back while it is open", async () => {
    open(`/s/plan/${friend}`, typedOnOhio());
    fireEvent.click(screen.getByRole("radio", { name: /retirement/i }));
    await screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    fireEvent.click(screen.getByRole("radio", { name: /college/i }));
    expect(monthly().value).toBe("111");
  });
  it("editing a shared plan makes it the visitor's own", () => {
    const theirs = open(`/s/plan/${friend}`, typedOnOhio());
    type(monthly(), "222");
    open("/", theirs);
    expect(monthly().value).toBe("222");
  });
  it("a share page never shows the recipient's plan", () => {
    open("/s/template/", typedOnOhio());
    expect(monthly().value).not.toBe("777");
  });
});
