/* Zero-FOUC theme & progressive-enhancement initializer (external for strict script-src 'self' CSP) */
(function () {
  var root = document.documentElement;
  root.classList.add("js");
  var stored = null;
  try {
    stored = localStorage.getItem("is-theme");
  } catch (e) {}
  var theme =
    stored === "light" || stored === "dark"
      ? stored
      : window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark";
  root.setAttribute("data-theme", theme);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "light" ? "#f4f2f3" : "#0f0d0e");
  }
})();
