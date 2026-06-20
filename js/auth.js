/* ============================================================
   auth.js — Authentication layer (Firebase Email/Password)
   ------------------------------------------------------------
   Thin, friendly wrapper around Firebase Auth used by the auth
   page and the dashboard. All functions return normalized
   results so callers never touch raw Firebase error objects.
   ============================================================ */

import {
  auth,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "./firebase.js";
import { ADMIN_EMAILS } from "./config.js";

/* ---------- Roles ---------- */

/** True when the signed-in user is configured as an administrator. */
export function isAdmin(user) {
  return !!user && ADMIN_EMAILS.includes((user.email || "").toLowerCase());
}

/** Home page for a user based on their role. */
export function homeFor(user) {
  return isAdmin(user) ? "admin.html" : "dashboard.html";
}

/* ---------- Auth actions ---------- */

export async function signUp(email, password) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return { ok: true, user: cred.user };
  } catch (err) {
    return { ok: false, error: mapAuthError(err.code), code: err.code };
  }
}

export async function logIn(email, password) {
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return { ok: true, user: cred.user };
  } catch (err) {
    return { ok: false, error: mapAuthError(err.code), code: err.code };
  }
}

export async function logOut() {
  try {
    await signOut(auth);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapAuthError(err.code) };
  }
}

/* ---------- Auth state + route guards ---------- */

export function watchAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

/**
 * Used by protected pages (dashboard). Resolves with the user
 * once known; if signed out, redirects to login and never resolves.
 */
export function requireAuth() {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, (user) => {
      if (user) resolve(user);
      else window.location.replace("login.html");
    });
  });
}

/**
 * Used by the admin page. Resolves with the user only if they are
 * an admin; signed-out users go to login, non-admins to the dashboard.
 */
export function requireAdmin() {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, (user) => {
      if (!user) window.location.replace("login.html");
      else if (isAdmin(user)) resolve(user);
      else window.location.replace("dashboard.html");
    });
  });
}

/**
 * Used by the auth page. If already signed in, bounce to the correct
 * home (admin panel or dashboard); otherwise resolve so the form renders.
 */
export function redirectIfAuthed() {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, (user) => {
      if (user) window.location.replace(homeFor(user));
      else resolve(null);
    });
  });
}

/* ---------- Friendly error messages ---------- */

export function mapAuthError(code) {
  const map = {
    "auth/invalid-email": "That email address doesn't look right.",
    "auth/missing-email": "Please enter your email address.",
    "auth/missing-password": "Please enter your password.",
    "auth/email-already-in-use": "An account with this email already exists. Try logging in.",
    "auth/weak-password": "Password should be at least 6 characters.",
    "auth/invalid-credential": "Incorrect email or password. Please try again.",
    "auth/wrong-password": "Incorrect email or password. Please try again.",
    "auth/user-not-found": "No account found for this email. Try signing up.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/network-request-failed": "Network error. Check your connection and retry.",
    "auth/operation-not-allowed":
      "Email/Password sign-in isn't enabled yet. Enable it in Firebase Console → Authentication."
  };
  return map[code] || "Something went wrong. Please try again.";
}
