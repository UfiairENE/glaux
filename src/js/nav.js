// Mobile menu toggle. No dependencies.
(() => {
  const header = document.getElementById("site-header");
  const btn = header && header.querySelector(".nav-toggle");
  if (!btn) return;
  const set = (open) => {
    header.classList.toggle("open", open);
    document.documentElement.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", String(open));
  };
  btn.addEventListener("click", () => set(!header.classList.contains("open")));
  header.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.classList.contains("open")) {
      set(false);
      btn.focus();
    }
  });
  // Tapping the blurred page behind the menu closes it.
  document.querySelectorAll("main, .site-footer").forEach((el) =>
    el.addEventListener("click", (e) => {
      if (header.classList.contains("open")) { e.preventDefault(); e.stopPropagation(); set(false); }
    }, true)
  );
  header.querySelectorAll("#site-nav a").forEach((a) => a.addEventListener("click", () => set(false)));
  window.matchMedia("(min-width: 900px)").addEventListener("change", (m) => m.matches && set(false));
})();
