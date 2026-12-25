/* Menu and contact form. */
(function () {
  "use strict";
  const btn = document.querySelector(".menu-btn"), nav = document.querySelector(".nav");
  btn.addEventListener("click", () => { const open = nav.classList.toggle("open"); btn.setAttribute("aria-expanded", open); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { btn.click(); btn.focus(); } });
  const form = document.querySelector("#contact-form");
  if (!form) return;
  const q = form.querySelector(".sum-q"), out = form.querySelector(".form-status");
  let answer;
  const ask = () => { const a = 2 + Math.floor(Math.random() * 8), b = 1 + Math.floor(Math.random() * 9); answer = a + b; q.textContent = `${a} + ${b} =`; form.check.value = ""; };
  ask(); form.querySelector(".sum-new").addEventListener("click", ask);
  const rules = { name: v => v.trim().length > 1 || "Enter your name.", mobile: v => /^(\+?91)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, "")) || "Enter a 10-digit Indian mobile number.", email: v => /^\S+@\S+\.\S+$/.test(v.trim()) || "Enter an email address like name@example.com.", service: v => v !== "" || "Choose a service.", message: v => v.trim() !== "" || "Write a short message.", check: v => Number(v) === answer || "That answer is not right. Try the sum again." };
  form.addEventListener("submit", e => {
    e.preventDefault(); let first;
    for (const k in rules) {
      const el = form.elements[k], res = rules[k](el.value), msg = document.getElementById("err-" + k);
      msg.textContent = res === true ? "" : res; el.setAttribute("aria-invalid", res !== true);
      if (res !== true && !first) first = el;
    }
    out.textContent = "";
    if (first) { first.focus(); return; }
    const to = form.dataset.email;
    if (!to) { out.className = "form-status todo"; out.textContent = "Your details look right, but nothing has been sent. This form starts working once the real office email is added."; ask(); return; }
    const f = form.elements, body = `Name: ${f.name.value}\nMobile: ${f.mobile.value}\nEmail: ${f.email.value}\nService: ${f.service.value}\n\n${f.message.value}`;
    location.href = `mailto:${to}?subject=${encodeURIComponent("Website enquiry: " + f.service.value)}&body=${encodeURIComponent(body)}`;
    out.className = "form-status"; out.textContent = "Your email app should now be open with the message filled in. Press Send there to finish."; ask();
  });
})();
