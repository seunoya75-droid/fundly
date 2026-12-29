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

describe("Only the visitor's own changes are saved", () => {
  const switchTo = async (name) => {
    fireEvent.click(screen.getByRole("radio", { name }));
    if (name.test("retirement")) await screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
  };
  const logo = () => fireEvent.click(screen.getByRole("link", { name: "Fundly home" }));
  const dollars = () => fireEvent.click(screen.getAllByRole("button", { name: /Today.s \$/ })[0]);

  it("a second guide, then a goal switch there and back", async () => {
    const texas = open("/529-tax-deduction/texas/", typedOnOhio());
    await switchTo(/retirement/i);
    await switchTo(/college/i);
    expect(monthly().value).toBe("777");
    texas.unmount();
  });
  it("the dollar view on a guide, a reload, then the logo", () => {
    const texas = open("/529-tax-deduction/texas/", typedOnOhio());
    dollars();
    texas.unmount(); render(<App />);
    logo();
    expect(monthly().value).toBe("777");
  });
  it("Reset on a guide does not clear the saved plan", () => {
    const texas = open("/529-tax-deduction/texas/", typedOnOhio());
    fireEvent.click(screen.getByRole("button", { name: /Reset$/ }));
    logo();
    expect(monthly().value).toBe("777");
    open("/", texas);
    expect(monthly().value).toBe("777");
  });
  it("Reset on the saved plan itself forgets it", () => {
    const own = typedOnOhio();
    const home = open("/", own);
    fireEvent.click(screen.getByRole("button", { name: /Reset$/ }));
    open("/", home);
    expect(monthly().value).not.toBe("777");
  });
  it("a page that holds an older plan reads the newer saved one", async () => {
    render(<App />);
    type(monthly(), "500");
    await switchTo(/retirement/i);
    const newer = `#p=${encodeB64({ c: [{ name: "", age: 5, start: 1000, monthly: 999 }], r: 7, i: 2.5, d: false, a: 0 })}`;
    sessionStorage.setItem("fundly-hashes", JSON.stringify({ college: newer }));
    await switchTo(/college/i);
    expect(monthly().value).toBe("999");
  });
  it("after a reload, a goal switch brings back the saved plan", async () => {
    const theirs = open(`/${friend}`, typedOnOhio());
    await switchTo(/retirement/i);
    theirs.unmount(); render(<App />);
    await screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    await switchTo(/college/i);
    expect(monthly().value).toBe("777");
  });
  it("with nothing saved, a switch there and back keeps what was shown", async () => {
    open(`/s/plan/${friend}`);
    await switchTo(/retirement/i);
    await switchTo(/college/i);
    expect(monthly().value).toBe("111");
  });
  it("the logo after Back opens the newest saved plan", () => {
    const a = typedOnOhio();
    const address = location.pathname + location.hash;
    const texas = open("/529-tax-deduction/texas/", a);
    type(monthly(), "888");
    open(address, texas); // back to the Ohio entry
    expect(monthly().value).toBe("777");
    logo();
    expect(monthly().value).toBe("888");
  });
});

describe("What is not the visitor's own stays put", () => {
  it("only looking at a shared plan never replaces the saved one", async () => {
    open(`/s/plan/${friend}`, typedOnOhio());
    fireEvent.click(screen.getByRole("radio", { name: /retirement/i }));
    await screen.findByRole("textbox", { name: /Current age \(type a value\)/ });
    fireEvent.click(screen.getByRole("radio", { name: /college/i }));
    expect(monthly().value).toBe("777");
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
