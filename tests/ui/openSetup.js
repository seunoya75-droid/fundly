import { fireEvent, screen } from "@testing-library/react";

// Setup groups fold into summary rows (only the saved balances start open on the untouched example). Tests that reach into a group set every
// group open explicitly first.
export const openSetup = () => screen.getAllByRole("button").filter((b) => b.classList.contains("setup-toggle") && b.hasAttribute("aria-expanded")).forEach((b) => {
  if (b.getAttribute("aria-expanded") === "true") fireEvent.click(b);
  fireEvent.click(b);
});
