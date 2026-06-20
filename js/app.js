/* ============================================================
   app.js — Application entry point
   ------------------------------------------------------------
   Wires up all DOM events: form submission + validation, image
   preview, live search/filtering, stats, mobile nav, and toasts.
   ============================================================ */

import { addReport, getReports } from "./store.js";
import {
  isRequired, isEmail, maxLen, minLen, notFutureDate,
  validateImageFile, compressImage
} from "./validation.js";
import {
  renderReports, renderSkeletons, renderStats,
  filterReports, setResultsMeta, showToast
} from "./ui.js";

/* In-memory cache of all reports (source of truth for filtering) */
let allReports = [];

/* ---------- Element references ---------- */
const els = {
  form: document.getElementById("reportForm"),
  submitBtn: document.getElementById("submitBtn"),
  // fields
  itemName: document.getElementById("itemName"),
  category: document.getElementById("category"),
  dateLost: document.getElementById("dateLost"),
  location: document.getElementById("location"),
  email: document.getElementById("email"),
  description: document.getElementById("description"),
  image: document.getElementById("image"),
  descCount: document.getElementById("desc-count"),
  // image preview
  imagePreview: document.getElementById("imagePreview"),
  imagePreviewImg: document.getElementById("imagePreviewImg"),
  imageRemove: document.getElementById("imageRemove"),
  // reports + toolbar
  grid: document.getElementById("reportsGrid"),
  empty: document.getElementById("emptyState"),
  resultsMeta: document.getElementById("resultsMeta"),
  search: document.getElementById("searchInput"),
  filterCategory: document.getElementById("filterCategory"),
  filterStatus: document.getElementById("filterStatus"),
  // stats
  stat: {
    total: document.getElementById("statTotal"),
    active: document.getElementById("statActive"),
    recovered: document.getElementById("statRecovered")
  },
  heroMeta: document.getElementById("heroMeta"),
  // nav
  navToggle: document.getElementById("navToggle"),
  navMenu: document.getElementById("navMenu"),
  year: document.getElementById("year")
};

/* ------------------------------------------------------------
   INIT
   ------------------------------------------------------------ */
document.addEventListener("DOMContentLoaded", init);

async function init() {
  els.year.textContent = new Date().getFullYear();
  els.dateLost.max = new Date().toISOString().slice(0, 10); // no future dates

  setupNav();
  setupFormInteractions();
  setupToolbar();

  await loadReports();
}

/* ------------------------------------------------------------
   LOAD + RENDER
   ------------------------------------------------------------ */
async function loadReports() {
  renderSkeletons(els.grid, 6);
  try {
    allReports = await getReports();
  } catch (err) {
    console.error(err);
    showToast("error", "Couldn't load reports", "Please check your connection and refresh.");
    allReports = [];
  }
  renderStats(allReports, els.stat);
  renderHeroMeta();
  applyFilters();
}

function applyFilters() {
  const filtered = filterReports(allReports, {
    search: els.search.value,
    category: els.filterCategory.value,
    status: els.filterStatus.value
  });
  renderReports(filtered, els.grid, els.empty, els.resultsMeta);
  setResultsMeta(els.resultsMeta, filtered.length, allReports.length);
}

function renderHeroMeta() {
  const total = allReports.length;
  const recovered = allReports.filter((r) => r.status === "Recovered").length;
  els.heroMeta.innerHTML =
    `<span><strong>${total}</strong> items reported</span>` +
    `<span><strong>${recovered}</strong> reunited with owners</span>`;
}

/* ------------------------------------------------------------
   TOOLBAR (search + filters) — dynamic, no reload
   ------------------------------------------------------------ */
function setupToolbar() {
  els.search.addEventListener("input", debounce(applyFilters, 180));
  els.filterCategory.addEventListener("change", applyFilters);
  els.filterStatus.addEventListener("change", applyFilters);
}

/* ------------------------------------------------------------
   FORM — live interactions
   ------------------------------------------------------------ */
function setupFormInteractions() {
  // Live character counter
  const updateCount = () => {
    const len = els.description.value.length;
    els.descCount.textContent = `${len} / 300`;
    els.descCount.classList.toggle("is-near", len > 270);
  };
  els.description.addEventListener("input", updateCount);
  updateCount();

  // Clear inline error as the user fixes a field
  ["itemName", "category", "dateLost", "location", "email", "description"].forEach((key) => {
    els[key].addEventListener("input", () => clearError(key));
    els[key].addEventListener("change", () => clearError(key));
  });

  // Image preview
  els.image.addEventListener("change", handleImageChange);
  els.imageRemove.addEventListener("click", clearImage);

  // Reset
  els.form.addEventListener("reset", () => {
    clearAllErrors();
    clearImage();
    setTimeout(updateCount, 0);
  });

  // Submit
  els.form.addEventListener("submit", handleSubmit);
}

function handleImageChange() {
  const file = els.image.files[0];
  const check = validateImageFile(file);
  if (!check.valid) {
    setError("image", check.message);
    clearImage();
    return;
  }
  clearError("image");
  if (!file) { clearImage(); return; }

  const url = URL.createObjectURL(file);
  els.imagePreviewImg.src = url;
  els.imagePreview.hidden = false;
}

function clearImage() {
  els.image.value = "";
  els.imagePreview.hidden = true;
  els.imagePreviewImg.removeAttribute("src");
}

/* ------------------------------------------------------------
   FORM — validation + submission
   ------------------------------------------------------------ */
async function handleSubmit(e) {
  e.preventDefault();
  clearAllErrors();

  const values = {
    itemName: els.itemName.value.trim(),
    category: els.category.value,
    dateLost: els.dateLost.value,
    location: els.location.value.trim(),
    email: els.email.value.trim(),
    description: els.description.value.trim()
  };

  // Run all checks; collect per-field results
  const checks = {
    itemName: combine(isRequired(values.itemName, "Item name"), maxLen(values.itemName, 60, "Item name")),
    category: isRequired(values.category, "Category"),
    dateLost: notFutureDate(values.dateLost, "Date lost"),
    location: combine(isRequired(values.location, "Location"), maxLen(values.location, 80, "Location")),
    email: isEmail(values.email),
    description: combine(
      isRequired(values.description, "Description"),
      minLen(values.description, 10, "Description"),
      maxLen(values.description, 300, "Description")
    )
  };

  let firstInvalid = null;
  let ok = true;
  for (const [key, res] of Object.entries(checks)) {
    if (!res.valid) {
      ok = false;
      setError(key, res.message);
      if (!firstInvalid) firstInvalid = els[key];
    }
  }

  if (!ok) {
    showToast("error", "Please fix the highlighted fields", "Some details are missing or invalid.");
    firstInvalid?.focus();
    return;
  }

  // Submit
  setLoading(true);
  try {
    const imageURL = await compressImage(els.image.files[0]);
    const saved = await addReport({ ...values, imageURL });

    // Prepend to in-memory list and refresh views
    allReports.unshift(saved);
    renderStats(allReports, els.stat);
    renderHeroMeta();

    // Reset filters so the new card is visible, then re-render
    els.search.value = "";
    els.filterCategory.value = "";
    els.filterStatus.value = "";
    applyFilters();

    els.form.reset();
    clearImage();

    showToast("success", "Report submitted!", `"${saved.itemName}" is now being tracked.`);
    document.getElementById("reports").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) {
    console.error(err);
    showToast("error", "Submission failed", err.message || "Something went wrong. Please try again.");
  } finally {
    setLoading(false);
  }
}

/* ------------------------------------------------------------
   ERROR HELPERS
   ------------------------------------------------------------ */
function setError(key, message) {
  const errEl = document.getElementById(`err-${key}`);
  if (errEl) errEl.textContent = message;
  els[key]?.closest(".field")?.classList.add("is-invalid");
  els[key]?.setAttribute("aria-invalid", "true");
}

function clearError(key) {
  const errEl = document.getElementById(`err-${key}`);
  if (errEl) errEl.textContent = "";
  els[key]?.closest(".field")?.classList.remove("is-invalid");
  els[key]?.removeAttribute("aria-invalid");
}

function clearAllErrors() {
  ["itemName", "category", "dateLost", "location", "email", "description", "image"]
    .forEach(clearError);
}

function setLoading(isLoading) {
  els.submitBtn.disabled = isLoading;
  els.submitBtn.textContent = isLoading ? "Submitting…" : "Submit Report";
}

/* ------------------------------------------------------------
   NAV (mobile menu)
   ------------------------------------------------------------ */
function setupNav() {
  els.navToggle.addEventListener("click", () => {
    const open = els.navMenu.classList.toggle("is-open");
    els.navToggle.setAttribute("aria-expanded", String(open));
  });

  // Close menu after clicking a link (mobile)
  els.navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      els.navMenu.classList.remove("is-open");
      els.navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

/* ------------------------------------------------------------
   UTILITIES
   ------------------------------------------------------------ */
// Returns the first failing result, or a valid result if all pass.
function combine(...results) {
  return results.find((r) => !r.valid) || { valid: true, message: "" };
}

function debounce(fn, wait) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}
