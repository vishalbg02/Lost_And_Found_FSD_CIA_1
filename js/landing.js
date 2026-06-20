/* ============================================================
   landing.js — Marketing page interactions
   ------------------------------------------------------------
   Mobile nav, FAQ accordion, scroll-reveal animations, and
   auth-aware CTAs (swap to "Open dashboard" when signed in).
   ============================================================ */

import { watchAuth, homeFor } from "./auth.js";

/* ---------- Footer year ---------- */
document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- Mobile nav ---------- */
const navToggle = document.getElementById("navToggle");
const navMenu = document.getElementById("navMenu");
navToggle.addEventListener("click", () => {
  const open = navMenu.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", String(open));
});
navMenu.querySelectorAll("a").forEach((link) =>
  link.addEventListener("click", () => {
    navMenu.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  })
);

/* ---------- FAQ accordion ---------- */
document.querySelectorAll(".acc-q").forEach((btn) => {
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") === "true";
    // close all
    document.querySelectorAll(".acc-q").forEach((b) => {
      b.setAttribute("aria-expanded", "false");
      b.nextElementSibling.style.maxHeight = null;
    });
    // open this one
    if (!open) {
      btn.setAttribute("aria-expanded", "true");
      const panel = btn.nextElementSibling;
      panel.style.maxHeight = panel.scrollHeight + "px";
    }
  });
});

/* ---------- Scroll-reveal ---------- */
const reveals = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add("is-visible"));
}

/* ---------- Auth-aware CTAs ---------- */
watchAuth((user) => {
  if (!user) return;
  const actions = document.getElementById("navActions");
  if (actions) {
    const dest = homeFor(user);
    const label = dest === "admin.html" ? "Open admin console" : "Open dashboard";
    actions.innerHTML = `<a class="btn btn--primary" href="${dest}">${label}</a>`;
  }
});
