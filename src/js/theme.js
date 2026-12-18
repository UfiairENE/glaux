// Light / dark theme. Light is the default. The choice is remembered on this device only.
// Loaded in the head (no defer) so the right theme is set before the page paints.
(() => {
  const root = document.documentElement;
  const KEY = "glauxsec-theme";
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  root.dataset.theme = saved === "dark" ? "dark" : "light";

  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    root.classList.add("has-theme");
    const sync = () => {
      const dark = root.dataset.theme === "dark";
      btn.setAttribute("aria-pressed", String(dark));
      btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    };
    btn.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(KEY, root.dataset.theme); } catch (e) {}
      sync();
    });
    sync();
  });
})();
