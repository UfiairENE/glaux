// Cookie choice banner. Remembers Accept or Reject on this device only.
// Values: "all", "necessary" or "rejected". Load anything optional only when it is "all".
(() => {
  const KEY = "glauxsec-consent";
  const bar = document.getElementById("cookie-banner");
  if (!bar) return;
  document.querySelectorAll("[data-cookie-open]").forEach((b) => b.addEventListener("click", () => { bar.hidden = false; }));
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  window.glauxConsent = saved;
  if (saved === "all" || saved === "necessary" || saved === "rejected") return;
  bar.hidden = false;
  bar.querySelectorAll("[data-consent]").forEach((b) =>
    b.addEventListener("click", () => {
      const choice = b.dataset.consent;
      window.glauxConsent = choice;
      try { localStorage.setItem(KEY, choice); } catch (e) {}
      bar.hidden = true;
      document.dispatchEvent(new CustomEvent("glaux:consent", { detail: choice }));
    })
  );
})();
