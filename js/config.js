/* ============================================================
   config.js — Shared app configuration & constants
   ------------------------------------------------------------
   Single source of truth for admin accounts and the option
   lists used across the report form, filters, and admin panel.
   ============================================================ */

/* Accounts treated as administrators. Must match the email used
   in the Firestore security rules so admin powers are enforced
   server-side, not just hidden in the UI. */
export const ADMIN_EMAILS = ["admin@findit.edu"];

/* Report lifecycle */
export const STATUSES = ["Reported", "Under Review", "Matched", "Recovered"];

/* Item categories */
export const CATEGORIES = [
  "ID Card", "Wallet", "Keys", "Earbuds", "Water Bottle",
  "Charger", "Calculator", "Bag", "Documents", "Other"
];
