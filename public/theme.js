try {
  var t = localStorage.getItem("fundly-theme");
  if (t === "dark" || t === "light") document.documentElement.dataset.theme = t;
} catch (e) {}
