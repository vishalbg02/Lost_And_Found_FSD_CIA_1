/* ============================================================
   ui.js — DOM rendering & view helpers (shared)
   ------------------------------------------------------------
   Renders report cards (lost + found, with contacts, matching,
   and owner/admin controls), computes stats, filters the list,
   and shows toasts. Used by the dashboard and admin panel.
   ============================================================ */

import { STATUSES } from "./config.js";

/* ---------- Utilities ---------- */
function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return esc(iso);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

const STATUS_CLASS = {
  "Reported": "badge--reported", "Under Review": "badge--review",
  "Matched": "badge--matched", "Recovered": "badge--recovered"
};
function statusBadge(status) {
  return `<span class="badge ${STATUS_CLASS[status] || "badge--reported"}">${esc(status)}</span>`;
}

/* Inline icons */
const ICONS = {
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>`,
  cal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
  mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"></rect><path d="m22 7-10 6L2 7"></path></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>`,
  box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>`,
  link: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
  warn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`
};

/* ---------- Report cards ---------- */
export function renderReports(list, opts) {
  const { gridEl, emptyEl, currentUid = null, isAdminView = false, byId = {} } = opts;
  if (!list.length) {
    gridEl.innerHTML = "";
    if (emptyEl) emptyEl.hidden = false;
    return;
  }
  if (emptyEl) emptyEl.hidden = true;
  gridEl.innerHTML = list.map((r) => cardHTML(r, { currentUid, isAdminView, byId })).join("");
}

function cardHTML(r, { currentUid, isAdminView, byId }) {
  const owned = currentUid && r.uid === currentUid;
  const canManage = owned || isAdminView;
  const isFound = r.type === "found";

  const media = r.imageURL
    ? `<img src="${esc(r.imageURL)}" alt="Photo of ${esc(r.itemName)}" loading="lazy" />`
    : `<div class="rcard__placeholder" aria-hidden="true">${ICONS.search}</div>`;

  const subject = encodeURIComponent(`FindIt: ${isFound ? "Claiming" : "Found"} "${r.itemName}"`);
  const contact = `
    <div class="rcard__contact">
      <div class="rcard__contact-info">
        <span class="rcard__contact-name">${ICONS.user}${esc(r.reporterName || "Anonymous")}</span>
        ${r.phone ? `<span class="rcard__contact-row">${ICONS.phone}${esc(r.phone)}</span>` : ""}
      </div>
      <a class="rcard__contact-btn" href="mailto:${esc(r.email)}?subject=${subject}">${ICONS.mail}Contact</a>
    </div>`;

  const heldRow = isFound && r.heldAt
    ? `<span class="rcard__meta-row">${ICONS.box}Kept at ${esc(r.heldAt)}</span>` : "";

  const partner = r.matchedWith && byId[r.matchedWith] ? byId[r.matchedWith] : null;
  const matchedBlock = partner ? `
    <div class="rcard__matched">
      ${ICONS.link}
      <div>
        <strong>Matched with ${partner.type === "found" ? "found" : "lost"} item</strong>
        <span>${esc(partner.itemName)} · ${esc(partner.reporterName || partner.email)}</span>
      </div>
    </div>` : "";

  let controls = "";
  if (canManage) {
    const matchBtn = isAdminView
      ? (partner
          ? `<button class="rcard__btn" data-action="unmatch" data-id="${r.id}" data-partner="${r.matchedWith}">Unmatch</button>`
          : `<button class="rcard__btn rcard__btn--accent" data-action="match" data-id="${r.id}" data-type="${r.type}" data-name="${esc(r.itemName)}">${ICONS.link}Match</button>`)
      : "";
    controls = `
      <div class="rcard__owner">
        <label class="visually-hidden" for="st-${r.id}">Update status</label>
        <select class="rcard__status" id="st-${r.id}" data-action="status" data-id="${r.id}">
          ${STATUSES.map((s) => `<option ${s === r.status ? "selected" : ""}>${s}</option>`).join("")}
        </select>
        ${matchBtn}
        <button class="rcard__delete" data-action="delete" data-id="${r.id}" data-name="${esc(r.itemName)}" aria-label="Delete report">${ICONS.trash}</button>
      </div>`;
  }

  const dateLabel = isFound ? "Found on" : "Lost on";
  const ownTag = owned && !isAdminView ? `<span class="rcard__mine">Your report</span>` : "";

  return `
    <article class="rcard rcard--${r.type}${owned ? " rcard--owned" : ""}">
      <div class="rcard__media">
        ${media}
        <span class="rcard__type rcard__type--${r.type}">${isFound ? "Found" : "Lost"}</span>
        ${ownTag}
      </div>
      <div class="rcard__body">
        <div class="rcard__top">
          <div>
            <h3 class="rcard__name">${esc(r.itemName)}</h3>
            <span class="rcard__cat">${esc(r.category)}</span>
          </div>
          ${statusBadge(r.status)}
        </div>
        <p class="rcard__desc">${esc(r.description)}</p>
        <div class="rcard__meta">
          <span class="rcard__meta-row">${ICONS.pin}${esc(r.location)}</span>
          <span class="rcard__meta-row">${ICONS.cal}${dateLabel} ${formatDate(r.date)}</span>
          ${heldRow}
        </div>
        ${matchedBlock}
        ${contact}
        ${controls}
      </div>
    </article>`;
}

export function renderSkeletons(gridEl, n = 6) {
  gridEl.innerHTML = Array.from({ length: n }, () => `<div class="skeleton-card"></div>`).join("");
}

/* ---------- Statistics (count-up) ---------- */
export function renderStats(values, els) {
  for (const key of Object.keys(els)) {
    if (els[key]) countUp(els[key], values[key] ?? 0);
  }
}
function countUp(el, target) {
  const start = parseInt(el.textContent, 10) || 0;
  if (start === target) { el.textContent = target; return; }
  const steps = 16, inc = (target - start) / steps;
  let cur = start, i = 0;
  const t = setInterval(() => {
    i++; cur += inc;
    el.textContent = i >= steps ? target : Math.round(cur);
    if (i >= steps) clearInterval(t);
  }, 18);
}

/** Compute the standard stat numbers from a report list. */
export function computeStats(list) {
  const total = list.length;
  const lost = list.filter((r) => r.type === "lost").length;
  const found = list.filter((r) => r.type === "found").length;
  const recovered = list.filter((r) => r.status === "Recovered").length;
  const matched = list.filter((r) => r.status === "Matched").length;
  const active = total - recovered;
  return { total, lost, found, recovered, matched, active };
}

/* ---------- Filtering ---------- */
export function filterReports(list, { search = "", category = "", status = "", type = "all", scope = "all", uid = null }) {
  const q = search.trim().toLowerCase();
  return list.filter((r) => {
    const matchSearch = !q ||
      r.itemName.toLowerCase().includes(q) ||
      r.location.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q) ||
      (r.reporterName || "").toLowerCase().includes(q);
    const matchCat = !category || r.category === category;
    const matchStatus = !status || r.status === status;
    const matchType = type === "all" || r.type === type;
    const matchScope = scope !== "mine" || (uid && r.uid === uid);
    return matchSearch && matchCat && matchStatus && matchType && matchScope;
  });
}

export function setResultsMeta(metaEl, shown, total) {
  if (!metaEl) return;
  metaEl.textContent = shown === total
    ? `Showing all ${total} report${total === 1 ? "" : "s"}`
    : `Showing ${shown} of ${total} reports`;
}

/* ---------- Toasts ---------- */
export function showToast(type, title, message = "") {
  const stack = document.getElementById("toastStack");
  if (!stack) return;
  const icon = type === "success" ? ICONS.check : type === "error" ? ICONS.warn : ICONS.info;
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.setAttribute("role", "status");
  toast.innerHTML = `
    <span class="toast__icon" aria-hidden="true">${icon}</span>
    <div class="toast__body">
      <p class="toast__title">${esc(title)}</p>
      ${message ? `<p class="toast__msg">${esc(message)}</p>` : ""}
    </div>`;
  stack.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("is-leaving");
    toast.addEventListener("animationend", () => toast.remove(), { once: true });
  }, 4000);
}
