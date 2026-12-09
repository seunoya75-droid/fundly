import React from "react";
import { C, F, TopNav } from "./ui.jsx";
export default function RetirementPlanner({ theme, setTheme, goalPicker }) {
  return <div className="screen-view" style={{ maxWidth: 1180, margin: "0 auto" }}><TopNav theme={theme} setTheme={setTheme} />{goalPicker}<h1 style={{ fontFamily: F.serif }}>Retirement (stub)</h1></div>;
}
