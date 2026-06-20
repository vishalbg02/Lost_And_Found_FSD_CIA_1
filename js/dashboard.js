/* ============================================================
   dashboard.js — Student app controller (lost + found)
   ------------------------------------------------------------
   Auth-guards the page, loads the campus feed, drives the
   Lost/Found report form (validation + image compression),
   search/filter + All/Lost/Found/Mine segments, owner CRUD,
   and logout. Reuses validation.js, store.js, and ui.js.
   ============================================================ */

import { requireAuth, logOut, isAdmin } from "./auth.js";
import { addReport, getReports, updateStatus, deleteReport, seedIfEmpty } from "./store.js";
import {
  isRequired, isEmail, maxLen, minLen, notFutureDate, validateImageFile, compressImage
} from "./validation.js";
import {
  renderReports, renderSkeletons, renderStats, computeStats,
  filterReports, setResultsMeta, showToast
} from "./ui.js";

let currentUser = null;
let allReports = [];
let reportType = "lost";       // form: "lost" | "found"
let seg = "all";               // feed: "all" | "lost" | "found" | "mine"
let pendingDeleteId = null;

const el = {
  userEmail: document.getElementById("userEmail"),
  userAvatar: document.getElementById("userAvatar"),
  welcomeName: document.getElementById("welcomeName"),
  logoutBtn: document.getElementById("logoutBtn"),
  navToggle: document.getElementById("navToggle"),
  navMenu: document.getElementById("navMenu"),
  year: document.getElementById("year"),
  // form
  form: document.getElementById("reportForm"),
  submitBtn: document.getElementById("submitBtn"),
  typeLost: document.getElementById("typeLost"),
  typeFound: document.getElementById("typeFound"),
  itemName: document.getElementById("itemName"),
  category: document.getElementById("category"),
  date: document.getElementById("date"),
  location: document.getElementById("location"),
  reporterName: document.getElementById("reporterName"),
  email: document.getElementById("email"),
  phone: document.getElementById("phone"),
  heldAt: document.getElementById("heldAt"),
  heldAtField: document.getElementById("heldAtField"),
  lblDate: document.getElementById("lbl-date"),
  lblLocation: document.getElementById("lbl-location"),
  description: document.getElementById("description"),
  image: document.getElementById("image"),
  descCount: document.getElementById("desc-count"),
  imagePreview: document.getElementById("imagePreview"),
  imagePreviewImg: document.getElementById("imagePreviewImg"),
  imageRemove: document.getElementById("imageRemove"),
  // reports
  grid: document.getElementById("reportsGrid"),
  empty: document.getElementById("emptyState"),
  resultsMeta: document.getElementById("resultsMeta"),
  search: document.getElementById("searchInput"),
  filterCategory: document.getElementById("filterCategory"),
  filterStatus: document.getElementById("filterStatus"),
  segBtns: [...document.querySelectorAll(".seg__btn")],
  stat: {
    total: document.getElementById("statTotal"),
    active: document.getElementById("statActive"),
    recovered: document.getElementById("statRecovered")
  },
  // modal
  modal: document.getElementById("deleteModal"),
  modalItem: document.getElementById("modalItem"),
  confirmDelete: document.getElementById("confirmDelete")
};

/* ------------------------------------------------------------ INIT */
init();

async function init() {
  el.year.textContent = new Date().getFullYear();
  el.date.max = new Date().toISOString().slice(0, 10);

  currentUser = await requireAuth();
  // Admins belong in the admin panel
  if (isAdmin(currentUser)) { window.location.replace("admin.html"); return; }
  hydrateUser(currentUser);

  setupNav();
  setupTypeToggle();
  setupForm();
  setupToolbar();
  setupGridActions();
  setupModal();

  await loadReports();
}

function hydrateUser(user) {
  el.userEmail.textContent = user.email;
  el.userAvatar.textContent = (user.email[0] || "U").toUpperCase();
  const name = user.email.split("@")[0];
  el.welcomeName.textContent = name ? `, ${name}` : "";
  el.email.value = user.email;
}

/* ------------------------------------------------------------ LOAD */
async function loadReports() {
  renderSkeletons(el.grid, 6);
  try {
    await seedIfEmpty();
    allReports = await getReports();
  } catch (err) {
    console.error(err);
    showToast("error", "Couldn't load reports", "Check your connection and Firestore rules.");
    allReports = [];
  }
  renderStats(computeStats(allReports), el.stat);
  applyFilters();
}

function applyFilters() {
  const type = seg === "lost" || seg === "found" ? seg : "all";
  const scope = seg === "mine" ? "mine" : "all";
  const filtered = filterReports(allReports, {
    search: el.search.value, category: el.filterCategory.value,
    status: el.filterStatus.value, type, scope, uid: currentUser?.uid
  });
  const byId = Object.fromEntries(allReports.map((r) => [r.id, r]));
  renderReports(filtered, { gridEl: el.grid, emptyEl: el.empty, currentUid: currentUser?.uid, byId });
  setResultsMeta(el.resultsMeta, filtered.length, allReports.length);
}

/* ------------------------------------------------------------ TYPE TOGGLE */
function setupTypeToggle() {
  el.typeLost.addEventListener("click", () => setType("lost"));
  el.typeFound.addEventListener("click", () => setType("found"));
}

function setType(type) {
  reportType = type;
  const found = type === "found";
  el.typeLost.classList.toggle("is-active", !found);
  el.typeFound.classList.toggle("is-active", found);
  el.typeLost.setAttribute("aria-selected", String(!found));
  el.typeFound.setAttribute("aria-selected", String(found));

  el.lblDate.innerHTML = found ? 'Date Found <span class="req" aria-hidden="true">*</span>'
                               : 'Date Lost <span class="req" aria-hidden="true">*</span>';
  el.lblLocation.innerHTML = found ? 'Where Found <span class="req" aria-hidden="true">*</span>'
                                   : 'Last Seen Location <span class="req" aria-hidden="true">*</span>';
  el.location.placeholder = found ? "e.g. Found near the main gate" : "e.g. Central Library, 2nd floor";
  el.heldAtField.hidden = !found;
  if (!found) { el.heldAt.value = ""; clearError("heldAt"); }
}

/* ------------------------------------------------------------ TOOLBAR */
function setupToolbar() {
  el.search.addEventListener("input", debounce(applyFilters, 180));
  el.filterCategory.addEventListener("change", applyFilters);
  el.filterStatus.addEventListener("change", applyFilters);

  el.segBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      seg = btn.dataset.seg;
      el.segBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      applyFilters();
    })
  );
}

/* ------------------------------------------------------------ FORM */
function setupForm() {
  const updateCount = () => {
    const len = el.description.value.length;
    el.descCount.textContent = `${len} / 300`;
    el.descCount.classList.toggle("is-near", len > 270);
  };
  el.description.addEventListener("input", updateCount);
  updateCount();

  ["itemName", "category", "date", "location", "reporterName", "email", "phone", "heldAt", "description"]
    .forEach((k) => {
      el[k].addEventListener("input", () => clearError(k));
      el[k].addEventListener("change", () => clearError(k));
    });

  el.image.addEventListener("change", handleImageChange);
  el.imageRemove.addEventListener("click", clearImage);

  el.form.addEventListener("reset", () => {
    clearAllErrors();
    clearImage();
    setTimeout(() => { updateCount(); el.email.value = currentUser?.email || ""; }, 0);
  });

  el.form.addEventListener("submit", handleSubmit);
}

function handleImageChange() {
  const file = el.image.files[0];
  const check = validateImageFile(file);
  if (!check.valid) { setError("image", check.message); clearImage(); return; }
  clearError("image");
  if (!file) { clearImage(); return; }
  el.imagePreviewImg.src = URL.createObjectURL(file);
  el.imagePreview.hidden = false;
}
function clearImage() {
  el.image.value = "";
  el.imagePreview.hidden = true;
  el.imagePreviewImg.removeAttribute("src");
}

async function handleSubmit(e) {
  e.preventDefault();
  clearAllErrors();
  const found = reportType === "found";

  const v = {
    type: reportType,
    itemName: el.itemName.value.trim(),
    category: el.category.value,
    date: el.date.value,
    location: el.location.value.trim(),
    reporterName: el.reporterName.value.trim(),
    email: el.email.value.trim(),
    phone: el.phone.value.trim(),
    heldAt: el.heldAt.value.trim(),
    description: el.description.value.trim()
  };

  const checks = {
    itemName: combine(isRequired(v.itemName, "Item name"), maxLen(v.itemName, 60, "Item name")),
    category: isRequired(v.category, "Category"),
    date: notFutureDate(v.date, found ? "Date found" : "Date lost"),
    location: combine(isRequired(v.location, found ? "Location" : "Location"), maxLen(v.location, 80, "Location")),
    reporterName: combine(isRequired(v.reporterName, "Your name"), minLen(v.reporterName, 2, "Your name")),
    email: isEmail(v.email),
    phone: validatePhone(v.phone),
    description: combine(isRequired(v.description, "Description"), minLen(v.description, 10, "Description"), maxLen(v.description, 300, "Description"))
  };
  if (found) checks.heldAt = combine(isRequired(v.heldAt, "This field"), maxLen(v.heldAt, 80, "This field"));

  let ok = true, firstInvalid = null;
  for (const [k, res] of Object.entries(checks)) {
    if (!res.valid) { ok = false; setError(k, res.message); firstInvalid ||= el[k]; }
  }
  if (!ok) {
    showToast("error", "Please fix the highlighted fields", "Some details are missing or invalid.");
    firstInvalid?.focus();
    return;
  }

  setLoading(true);
  try {
    const imageURL = await compressImage(el.image.files[0]);
    const saved = await addReport({ ...v, imageURL }, currentUser);

    allReports.unshift(saved);
    renderStats(computeStats(allReports), el.stat);

    el.search.value = "";
    el.filterCategory.value = "";
    el.filterStatus.value = "";
    selectSeg("all");

    el.form.reset();
    setType("lost");
    clearImage();
    el.email.value = currentUser.email;

    showToast("success", "Report submitted!", `"${saved.itemName}" (${found ? "found" : "lost"}) is now live.`);
    document.getElementById("reports").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) {
    console.error(err);
    showToast("error", "Submission failed", err.message || "Please try again.");
  } finally {
    setLoading(false);
  }
}

function selectSeg(which) {
  seg = which;
  el.segBtns.forEach((b) => {
    const on = b.dataset.seg === which;
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-selected", String(on));
  });
  applyFilters();
}

/* ------------------------------------------------------------ GRID ACTIONS */
function setupGridActions() {
  el.grid.addEventListener("change", async (e) => {
    const sel = e.target.closest('[data-action="status"]');
    if (!sel) return;
    const id = sel.dataset.id, newStatus = sel.value;
    const report = allReports.find((r) => r.id === id);
    const prev = report?.status;
    try {
      await updateStatus(id, newStatus);
      if (report) report.status = newStatus;
      renderStats(computeStats(allReports), el.stat);
      applyFilters();
      showToast("success", "Status updated", `Marked as "${newStatus}".`);
    } catch (err) {
      console.error(err);
      sel.value = prev;
      showToast("error", "Update failed", "You can only edit your own reports.");
    }
  });

  el.grid.addEventListener("click", (e) => {
    const btn = e.target.closest('[data-action="delete"]');
    if (!btn) return;
    pendingDeleteId = btn.dataset.id;
    el.modalItem.textContent = btn.dataset.name || "this item";
    openModal();
  });
}

/* ------------------------------------------------------------ MODAL */
function setupModal() {
  el.modal.querySelectorAll("[data-close]").forEach((n) => n.addEventListener("click", closeModal));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !el.modal.hidden) closeModal(); });

  el.confirmDelete.addEventListener("click", async () => {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    el.confirmDelete.disabled = true;
    try {
      await deleteReport(id);
      allReports = allReports.filter((r) => r.id !== id);
      renderStats(computeStats(allReports), el.stat);
      applyFilters();
      showToast("success", "Report deleted", "The report has been removed.");
    } catch (err) {
      console.error(err);
      showToast("error", "Delete failed", "You can only delete your own reports.");
    } finally {
      el.confirmDelete.disabled = false;
      pendingDeleteId = null;
      closeModal();
    }
  });
}
function openModal() { el.modal.hidden = false; el.confirmDelete.focus(); }
function closeModal() { el.modal.hidden = true; pendingDeleteId = null; }

/* ------------------------------------------------------------ NAV + LOGOUT */
function setupNav() {
  el.navToggle.addEventListener("click", () => {
    const open = el.navMenu.classList.toggle("is-open");
    el.navToggle.setAttribute("aria-expanded", String(open));
  });
  el.navMenu.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      el.navMenu.classList.remove("is-open");
      el.navToggle.setAttribute("aria-expanded", "false");
    })
  );
  el.logoutBtn.addEventListener("click", async () => {
    await logOut();
    window.location.replace("login.html");
  });
}

/* ------------------------------------------------------------ HELPERS */
function setError(key, msg) {
  const e = document.getElementById(`err-${key}`);
  if (e) e.textContent = msg;
  el[key]?.closest(".field")?.classList.add("is-invalid");
  el[key]?.setAttribute("aria-invalid", "true");
}
function clearError(key) {
  const e = document.getElementById(`err-${key}`);
  if (e) e.textContent = "";
  el[key]?.closest(".field")?.classList.remove("is-invalid");
  el[key]?.removeAttribute("aria-invalid");
}
function clearAllErrors() {
  ["itemName", "category", "date", "location", "reporterName", "email", "phone", "heldAt", "description", "image"]
    .forEach(clearError);
}
function setLoading(loading) {
  el.submitBtn.disabled = loading;
  el.submitBtn.textContent = loading ? "Submitting…" : "Submit Report";
}
function validatePhone(phone) {
  if (!phone) return { valid: true, message: "" }; // optional
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15
    ? { valid: true, message: "" }
    : { valid: false, message: "Enter a valid phone number." };
}
function combine(...results) { return results.find((r) => !r.valid) || { valid: true, message: "" }; }
function debounce(fn, wait) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), wait); }; }
