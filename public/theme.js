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
  // Buttons marked data-icon show the same moon / sun as the planners.
  var icon = function (body) {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>";
  };
  var MOON = icon('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>');
  var SUN = icon('<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>');
  var label = function () {
    var next = dark() ? "light" : "dark";
    if (b.hasAttribute("data-icon")) {
      b.innerHTML = dark() ? SUN : MOON;
      b.title = "Switch to " + next + " mode";
    } else b.textContent = dark() ? "Light theme" : "Dark theme";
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
