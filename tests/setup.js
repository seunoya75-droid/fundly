import "@testing-library/jest-dom/vitest";
// jsdom lacks a few browser APIs the planner touches.
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";
configure({ asyncUtilTimeout: 10000 });
afterEach(() => { cleanup(); history.replaceState(null, "", "/"); });
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
window.scrollTo = () => {};
Element.prototype.scrollIntoView ??= function () {};
