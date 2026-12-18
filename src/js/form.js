// Contact form: checks the fields, then opens a ready-to-send email.
// No server, no third party. The visitor presses send in their own mail app or in Gmail.
(() => {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const TO = "contact@glauxsec.com";
  const ok = document.getElementById("sent");
  const bad = document.getElementById("error");
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const show = (el, text) => {
    [ok, bad].forEach((a) => a.classList.remove("show"));
    if (text) el.querySelector("span").textContent = text;
    el.classList.add("show");
    el.setAttribute("tabindex", "-1");
    el.focus();
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    // One line only for single-line fields, so nothing can add extra headers.
    const one = (id) => form.elements[id].value.replace(/[\r\n\u0000-\u001F\u007F]+/g, " ").trim();
    const name = one("name");
    const email = one("email");
    const company = one("company");
    const area = form.elements.area.value;
    const message = form.elements.message.value.trim();

    if (!name) return show(bad, "Please enter your name.");
    if (!EMAIL_RE.test(email)) return show(bad, "Please enter a valid email address.");
    if (message.length < 10) return show(bad, "Please write a little more in your message.");

    const subject = `Website enquiry from ${name}`;
    const body = `Name: ${name}\nEmail: ${email}\nCompany: ${company || "-"}\nInterested in: ${area}\n\n${message}`;
    const q = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    window.location.href = `mailto:${TO}?${q}`;
    show(ok);
  });
})();
