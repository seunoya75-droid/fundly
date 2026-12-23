try {
  var t = localStorage.getItem("fundly-theme");
  if (t === "dark" || t === "light") document.documentElement.dataset.theme = t;
} catch (e) {}
// Light/dark button on the reading pages (the app has its own). Saves the same choice the app reads.
document.addEventListener("DOMContentLoaded", function () {
  var b = document.querySelector("[data-theme-toggle]");
  if (!b) return;
  var root = document.documentElement;
  var dark = function () {
    return root.dataset.theme ? root.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  };
  var label = function () {
    var next = dark() ? "light" : "dark";
    b.textContent = dark() ? "Light theme" : "Dark theme";
    b.setAttribute("aria-label", "Switch to " + next + " theme");
  };
  b.addEventListener("click", function () {
    var next = dark() ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("fundly-theme", next); } catch (e) {}
    label();
  });
  b.hidden = false;
  label();
});
