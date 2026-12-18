// Replaces the browser's own dropdown list (which cannot be styled) with one in the site colours.
// The real <select> stays in the page, hidden, so the form still reads its value.
(() => {
  const sel = document.getElementById("area");
  if (!sel) return;
  try {
    const want = new URLSearchParams(location.search).get("area");
    const i = want ? [...sel.options].findIndex((o) => o.textContent === want) : -1;
    if (i >= 0) sel.selectedIndex = i;
  } catch (e) {}
  const label = document.querySelector('label[for="area"]');
  const wrap = document.createElement("div");
  wrap.className = "dd";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "dd-btn";
  btn.setAttribute("aria-haspopup", "listbox");
  btn.setAttribute("aria-expanded", "false");
  if (label) { label.id = label.id || "area-label"; btn.setAttribute("aria-labelledby", label.id); }
  const list = document.createElement("ul");
  list.className = "dd-list";
  list.setAttribute("role", "listbox");
  list.tabIndex = -1;
  list.hidden = true;
  if (label) list.setAttribute("aria-labelledby", label.id);

  const items = [...sel.options].map((o, i) => {
    const li = document.createElement("li");
    li.setAttribute("role", "option");
    li.id = "area-opt-" + i;
    li.textContent = o.textContent;
    li.addEventListener("click", () => { choose(i); close(true); });
    list.appendChild(li);
    return li;
  });

  let active = sel.selectedIndex;
  const paint = () => {
    items.forEach((li, i) => {
      li.setAttribute("aria-selected", String(i === sel.selectedIndex));
      li.classList.toggle("active", i === active);
    });
    list.setAttribute("aria-activedescendant", items[active].id);
    items[active].scrollIntoView({ block: "nearest" });
  };
  const choose = (i) => { sel.selectedIndex = i; active = i; btn.textContent = items[i].textContent; paint(); };
  const open = () => { list.hidden = false; btn.setAttribute("aria-expanded", "true"); active = sel.selectedIndex; paint(); list.focus(); };
  const close = (refocus) => { list.hidden = true; btn.setAttribute("aria-expanded", "false"); if (refocus) btn.focus(); };

  btn.addEventListener("click", () => (list.hidden ? open() : close(true)));
  btn.addEventListener("keydown", (e) => {
    if (["ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); open(); }
  });
  list.addEventListener("keydown", (e) => {
    const k = e.key;
    if (k === "ArrowDown") { e.preventDefault(); active = Math.min(active + 1, items.length - 1); paint(); }
    else if (k === "ArrowUp") { e.preventDefault(); active = Math.max(active - 1, 0); paint(); }
    else if (k === "Home") { e.preventDefault(); active = 0; paint(); }
    else if (k === "End") { e.preventDefault(); active = items.length - 1; paint(); }
    else if (k === "Enter" || k === " ") { e.preventDefault(); choose(active); close(true); }
    else if (k === "Escape") { e.preventDefault(); close(true); }
    else if (k === "Tab") { close(false); }
  });
  list.addEventListener("blur", () => setTimeout(() => { if (!wrap.contains(document.activeElement)) close(false); }, 0));
  if (label) label.addEventListener("click", () => btn.focus());

  sel.parentNode.insertBefore(wrap, sel);
  wrap.append(btn, list, sel);
  sel.hidden = true;
  sel.tabIndex = -1;
  choose(sel.selectedIndex);
})();
