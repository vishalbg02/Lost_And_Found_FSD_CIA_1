/* ============================================================
   auth-page.js — Login / Sign up controller
   ------------------------------------------------------------
   Handles tab switching, validation, password toggle, Firebase
   sign-up / log-in, and redirect to the dashboard on success.
   ============================================================ */

import { signUp, logIn, redirectIfAuthed, homeFor } from "./auth.js";
import { isEmail, isRequired, minLen } from "./validation.js";
import { showToast } from "./ui.js";

let mode = "login"; // "login" | "signup"

const el = {
  tabs: document.querySelector(".auth__tabs"),
  tabLogin: document.getElementById("tabLogin"),
  tabSignup: document.getElementById("tabSignup"),
  title: document.getElementById("authTitle"),
  subtitle: document.getElementById("authSubtitle"),
  form: document.getElementById("authForm"),
  email: document.getElementById("email"),
  password: document.getElementById("password"),
  confirm: document.getElementById("confirm"),
  confirmField: document.getElementById("confirmField"),
  submit: document.getElementById("authSubmit"),
  switch: document.getElementById("authSwitch"),
  switchLink: document.getElementById("switchLink"),
  togglePw: document.getElementById("togglePw")
};

/* If already signed in, go straight to the dashboard */
redirectIfAuthed();

/* Deep link: login.html#signup opens the sign-up tab */
if (location.hash === "#signup") setMode("signup");

/* ---------- Tab switching ---------- */
el.tabLogin.addEventListener("click", () => setMode("login"));
el.tabSignup.addEventListener("click", () => setMode("signup"));
el.switchLink.addEventListener("click", () => setMode(mode === "login" ? "signup" : "login"));

function setMode(next) {
  mode = next;
  const isSignup = mode === "signup";

  el.tabs.classList.toggle("signup", isSignup);
  el.tabLogin.classList.toggle("is-active", !isSignup);
  el.tabSignup.classList.toggle("is-active", isSignup);
  el.tabLogin.setAttribute("aria-selected", String(!isSignup));
  el.tabSignup.setAttribute("aria-selected", String(isSignup));

  el.title.textContent = isSignup ? "Create your account" : "Welcome back";
  el.subtitle.textContent = isSignup
    ? "Sign up to report and track lost items."
    : "Log in to manage and track your reports.";
  el.submit.textContent = isSignup ? "Create account" : "Log in";
  el.confirmField.hidden = !isSignup;
  el.password.setAttribute("autocomplete", isSignup ? "new-password" : "current-password");
  el.switch.innerHTML = isSignup
    ? `Already have an account? <button type="button" id="switchLink">Log in</button>`
    : `New to FindIt? <button type="button" id="switchLink">Create an account</button>`;
  // rebind the freshly-created switch link
  document.getElementById("switchLink").addEventListener("click", () =>
    setMode(mode === "login" ? "signup" : "login")
  );

  clearErrors();
}

/* ---------- Password visibility ---------- */
el.togglePw.addEventListener("click", () => {
  const show = el.password.type === "password";
  el.password.type = show ? "text" : "password";
  el.togglePw.setAttribute("aria-label", show ? "Hide password" : "Show password");
});

/* Clear errors as user types */
["email", "password", "confirm"].forEach((k) =>
  el[k].addEventListener("input", () => clearError(k))
);

/* ---------- Submit ---------- */
el.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearErrors();

  const email = el.email.value.trim();
  const password = el.password.value;
  let ok = true;
  let firstInvalid = null;

  const emailCheck = isEmail(email);
  if (!emailCheck.valid) { ok = false; setError("email", emailCheck.message); firstInvalid ||= el.email; }

  const pwReq = isRequired(password, "Password");
  if (!pwReq.valid) {
    ok = false; setError("password", pwReq.message); firstInvalid ||= el.password;
  } else if (mode === "signup") {
    const pwLen = minLen(password, 6, "Password");
    if (!pwLen.valid) { ok = false; setError("password", pwLen.message); firstInvalid ||= el.password; }
  }

  if (mode === "signup") {
    if (el.confirm.value !== password) {
      ok = false; setError("confirm", "Passwords don't match."); firstInvalid ||= el.confirm;
    }
  }

  if (!ok) { firstInvalid?.focus(); return; }

  setLoading(true);
  const result = mode === "signup" ? await signUp(email, password) : await logIn(email, password);
  setLoading(false);

  if (result.ok) {
    const dest = homeFor(result.user);
    showToast("success", mode === "signup" ? "Account created!" : "Welcome back!",
      dest === "admin.html" ? "Opening the admin console…" : "Redirecting to your dashboard…");
    setTimeout(() => window.location.replace(dest), 600);
  } else {
    // Surface field-specific errors where possible
    if (result.code === "auth/invalid-email") setError("email", result.error);
    else if (result.code === "auth/weak-password") setError("password", result.error);
    else if (result.code === "auth/email-already-in-use") setError("email", result.error);
    showToast("error", "Couldn't sign you in", result.error);
  }
});

/* ---------- Helpers ---------- */
function setError(key, msg) {
  const errEl = document.getElementById(`err-${key}`);
  if (errEl) errEl.textContent = msg;
  el[key]?.closest(".field")?.classList.add("is-invalid");
}
function clearError(key) {
  const errEl = document.getElementById(`err-${key}`);
  if (errEl) errEl.textContent = "";
  el[key]?.closest(".field")?.classList.remove("is-invalid");
}
function clearErrors() { ["email", "password", "confirm"].forEach(clearError); }
function setLoading(loading) {
  el.submit.disabled = loading;
  el.submit.textContent = loading
    ? (mode === "signup" ? "Creating account…" : "Logging in…")
    : (mode === "signup" ? "Create account" : "Log in");
}
