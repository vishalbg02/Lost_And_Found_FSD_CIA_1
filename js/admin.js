/* ============================================================
   admin.js — Admin console controller
   ------------------------------------------------------------
   Admin-guards the page, shows an overview, lists ALL reports
   with management controls (change any status, delete any), and
   lets the admin MATCH a lost item with a found one (links both,
   sets Matched, reveals both contacts). Reuses ui.js + store.js.
   ============================================================ */

import { requireAdmin, logOut } from "./auth.js";
import {
  getReports, updateStatus, deleteReport, matchReports, unmatchReports, seedIfEmpty
} from "./store.js";
import {
  renderReports, renderSkeletons, renderStats, computeStats,
  filterReports, setResultsMeta, showToast
} from "./ui.js";

let admin = null;
let allReports = [];
let segType = "all";            // "all" | "lost" | "found"
let pendingDeleteId = null;
let pendingMatch = null;        // { id, type }

const el = {
  userEmail: document.getElementById("userEmail"),
  userAvatar: document.getElementById("userAvatar"),
  logoutBtn: document.getElementById("logoutBtn"),
  navToggle: document.getElementById("navToggle"),
  navMenu: document.getElementById("navMenu"),
  year: document.getElementById("year"),
  grid: document.getElementById("reportsGrid"),
  empty: document.getElementById("emptyState"),
  resultsMeta: document.getElementById("resultsMeta"),
  search: document.getElementById("searchInput"),
  filterStatus: document.getElementById("filterStatus"),
  segBtns: [...document.querySelectorAll(".seg__btn")],
  stat: {
    total: document.getElementById("statTotal"),
    lost: document.getElementById("statLost"),
    found: document.getElementById("statFound"),
    active: document.getElementById("statActive"),
    matched: document.getElementById("statMatched"),
    recovered: document.getElementById("statRecovered")
  },
  // modals
  matchModal: document.getElementById("matchModal"),
  matchDesc: document.getElementById("matchDesc"),
  matchList: document.getElementById("matchList"),
  deleteModal: document.getElementById("deleteModal"),
  modalItem: document.getElementById("modalItem"),
  confirmDelete: document.getElementById("confirmDelete")
};

/* ------------------------------------------------------------ INIT */
init();

async function init() {
  el.year.textContent = new Date().getFullYear();
  admin = await requireAdmin();
  hydrate(admin);
  setupNav();
  setupToolbar();
  setupGridActions();
  setupModals();
  await loadReports();
}

function hydrate(user) {
  el.userEmail.textContent = user.email;
  el.userAvatar.textContent = (user.email[0] || "A").toUpperCase();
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
  const filtered = filterReports(allReports, {
    search: el.search.value, status: el.filterStatus.value, type: segType
  });
  const byId = Object.fromEntries(allReports.map((r) => [r.id, r]));
  renderReports(filtered, { gridEl: el.grid, emptyEl: el.empty, isAdminView: true, byId });
  setResultsMeta(el.resultsMeta, filtered.length, allReports.length);
}

/* ------------------------------------------------------------ TOOLBAR */
function setupToolbar() {
  el.search.addEventListener("input", debounce(applyFilters, 180));
  el.filterStatus.addEventListener("change", applyFilters);
  el.segBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      segType = btn.dataset.seg;
      el.segBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      applyFilters();
    })
  );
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
      showToast("error", "Update failed", "Could not update this report.");
    }
  });

  el.grid.addEventListener("click", (e) => {
    const del = e.target.closest('[data-action="delete"]');
    if (del) { pendingDeleteId = del.dataset.id; el.modalItem.textContent = del.dataset.name || "this item"; openModal(el.deleteModal); return; }

    const match = e.target.closest('[data-action="match"]');
    if (match) { openMatch(match.dataset.id, match.dataset.type, match.dataset.name); return; }

    const unmatch = e.target.closest('[data-action="unmatch"]');
    if (unmatch) { handleUnmatch(unmatch.dataset.id, unmatch.dataset.partner); }
  });
}

/* ------------------------------------------------------------ MATCH */
function openMatch(id, type, name) {
  pendingMatch = { id, type };
  const wantType = type === "lost" ? "found" : "lost";
  el.matchDesc.textContent = `Pick a ${wantType} report to pair with “${name}”.`;

  const candidates = allReports.filter((r) => r.type === wantType && !r.matchedWith && r.id !== id);
  if (!candidates.length) {
    el.matchList.innerHTML = `<p class="match-row__empty">No unmatched ${wantType} reports available right now.</p>`;
  } else {
    el.matchList.innerHTML = candidates.map((c) => `
      <div class="match-row">
        <div class="match-row__info">
          <p class="match-row__name">${escapeHtml(c.itemName)}</p>
          <p class="match-row__meta">${escapeHtml(c.category)} · ${escapeHtml(c.location)} · ${escapeHtml(c.reporterName || c.email)}</p>
        </div>
        <button class="btn btn--primary" data-pick="${c.id}">Match</button>
      </div>`).join("");
  }
  openModal(el.matchModal);

  el.matchList.querySelectorAll("[data-pick]").forEach((btn) =>
    btn.addEventListener("click", () => confirmMatch(btn.dataset.pick), { once: true })
  );
}

async function confirmMatch(otherId) {
  if (!pendingMatch) return;
  const a = pendingMatch.id;
  try {
    await matchReports(a, otherId);
    [a, otherId].forEach((id) => {
      const r = allReports.find((x) => x.id === id);
      if (r) { r.status = "Matched"; r.matchedWith = id === a ? otherId : a; }
    });
    renderStats(computeStats(allReports), el.stat);
    applyFilters();
    showToast("success", "Items matched", "Both reports are now linked and marked Matched.");
  } catch (err) {
    console.error(err);
    showToast("error", "Match failed", "Could not link these reports.");
  } finally {
    pendingMatch = null;
    closeModal(el.matchModal);
  }
}

async function handleUnmatch(id, partnerId) {
  try {
    await unmatchReports(id, partnerId);
    [id, partnerId].forEach((x) => {
      const r = allReports.find((y) => y.id === x);
      if (r) r.matchedWith = null;
    });
    applyFilters();
    showToast("success", "Unmatched", "The link between the reports was removed.");
  } catch (err) {
    console.error(err);
    showToast("error", "Couldn't unmatch", "Please try again.");
  }
}

/* ------------------------------------------------------------ MODALS */
function setupModals() {
  [el.matchModal, el.deleteModal].forEach((m) =>
    m.querySelectorAll("[data-close]").forEach((n) => n.addEventListener("click", () => closeModal(m)))
  );
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!el.matchModal.hidden) closeModal(el.matchModal);
    if (!el.deleteModal.hidden) closeModal(el.deleteModal);
  });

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
      showToast("error", "Delete failed", "Please try again.");
    } finally {
      el.confirmDelete.disabled = false;
      pendingDeleteId = null;
      closeModal(el.deleteModal);
    }
  });
}
function openModal(m) { m.hidden = false; }
function closeModal(m) { m.hidden = true; }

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
function escapeHtml(s = "") {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function debounce(fn, wait) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), wait); }; }
