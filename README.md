<div align="center">

# 🔍 FindIt — Smart Digital Lost & Found Portal

**One organized campus portal to report lost & found items, exchange contacts, and track recoveries — managed by an admin who matches them.**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat&logo=firebase&logoColor=black)
![No Frameworks](https://img.shields.io/badge/Frameworks-None-C2683D?style=flat)
![Status](https://img.shields.io/badge/Status-Complete-16A34A?style=flat)

</div>

---

## 📖 Overview

In colleges and universities, students lose belongings — ID cards, wallets, keys, earbuds, chargers — every day, and rely on scattered WhatsApp groups, notice boards, and word of mouth to recover them. It's disorganized, slow, and items are often lost for good.

**FindIt** replaces that chaos with a single, trustworthy portal. Students **report what they've lost or found**, leave a contact, and track each item's status from *Reported* all the way to *Recovered*. A dedicated **admin** oversees the whole feed and **matches lost items with the found ones** — connecting the two people involved.

> Built as an **MCA Continuous Internal Assessment (CIA)** project for Full Stack Development, using only **semantic HTML5, modern CSS3, and vanilla JavaScript** on top of **Firebase** (Authentication + Cloud Firestore) — **no frameworks, no UI libraries**.

---

## 📑 Table of Contents

- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Firebase Setup](#-firebase-setup)
- [User Roles & Demo Accounts](#-user-roles--demo-accounts)
- [Data Model](#-data-model)
- [Demo Walkthrough](#-demo-walkthrough)
- [Accessibility](#-accessibility)
- [Limitations & Future Scope](#-limitations--future-scope)
- [Concepts Demonstrated](#-concepts-demonstrated)
- [Author](#-author)

---

## ✨ Key Features

| Area | What it does |
|------|--------------|
| 🔐 **Authentication** | Firebase Email/Password sign-up & login, with role-based routing and protected pages. |
| 📝 **Lost & Found reporting** | A single guided form with a **Lost / Found** toggle, full client-side validation, and automatic client-side **image compression**. |
| 📇 **Contact exchange** | Every card shows the reporter's/finder's name, email & phone with a one-click **Contact** button (opens email). |
| 🗂️ **Campus feed** | Filter by **All · Lost · Found · My Reports**, plus live search and category/status filters — all without page reloads. |
| 🔄 **Status tracking** | Reported → Under Review → Matched → Recovered, editable by the owner (and admin). |
| 🛡️ **Admin console** | Overview dashboard + manage **any** report + **match a lost item with a found one** (links both, reveals both contacts). |
| 📊 **Statistics** | Live counts computed from Firestore (Total, Active, Matched, Recovered, Lost, Found). |
| 🎨 **Premium UI** | A warm, editorial "Sand & Clay" design system with serif display type, soft shadows, and full responsiveness. |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Markup** | Semantic HTML5 |
| **Styling** | Modern CSS3 — custom properties (design tokens), Grid & Flexbox, responsive media queries |
| **Logic** | Vanilla JavaScript (ES Modules) — no frameworks |
| **Auth** | Firebase Authentication (Email/Password) |
| **Database** | Cloud Firestore (modern modular SDK v10) |
| **Fonts** | Instrument Serif (display) + Inter (body) |
| **Browser APIs** | FileReader, Canvas (image compression), IntersectionObserver |

---

## 📁 Project Structure

```
CIA 1/
├── index.html          # Public landing / marketing page
├── login.html          # Login + Sign up (role-aware routing)
├── dashboard.html      # Student app: report lost/found, browse feed, manage own
├── admin.html          # Admin console: manage all, match lost ↔ found
├── css/
│   ├── styles.css      # Design tokens + shared components (nav, buttons, footer, toasts)
│   ├── landing.css     # Landing-page sections
│   ├── auth.css        # Auth page (split layout)
│   ├── dashboard.css   # Dashboard + report cards
│   └── admin.css       # Admin console specifics
├── js/
│   ├── config.js       # ADMIN_EMAILS, STATUSES, CATEGORIES
│   ├── firebase.js     # Init App + Auth + Firestore; re-exports SDK helpers
│   ├── auth.js         # sign-up/login/logout, role guards (requireAuth / requireAdmin)
│   ├── store.js        # Firestore CRUD on `reports` + matchReports + seedIfEmpty
│   ├── validation.js   # Field validators + Canvas image compression
│   ├── ui.js           # Card rendering (lost/found, contacts, matching), stats, filtering, toasts
│   ├── landing.js      # Landing interactions (nav, FAQ, scroll-reveal)
│   ├── auth-page.js    # Login/signup controller
│   ├── dashboard.js    # Student app controller
│   └── admin.js        # Admin console controller
└── README.md
```

---

## 🚀 Getting Started

The app uses **ES Modules**, so it must be served over `http://` (not opened as a `file://` path).

**Option A — Python (built-in):**
```bash
cd "CIA 1"
python3 -m http.server 5500
```
Then open <http://localhost:5500>.

**Option B — VS Code Live Server:** open the folder, install the *Live Server* extension, right-click `index.html` → **Open with Live Server**.

---

## 🔥 Firebase Setup

The app is already wired to a Firebase project in `js/firebase.js`. To run it on your own project, replace the `firebaseConfig` object, then in the [Firebase Console](https://console.firebase.google.com/):

1. **Authentication → Sign-in method → Email/Password → Enable.**
2. **Firestore Database → Create database.**
3. **Firestore → Rules** — anyone signed in can read/create; only the owner *or the admin* can update/delete:

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /reports/{doc} {
      allow read, create: if request.auth != null;
      allow update, delete: if request.auth != null &&
        (resource.data.uid == request.auth.uid ||
         request.auth.token.email == "admin@findit.edu");
    }
  }
}
```

The first time the `reports` collection is empty, `seedIfEmpty()` adds a demo mix of lost + found samples (with contacts) so the feed and matching work out of the box.

---

## 👥 User Roles & Demo Accounts

| Role | Can do | Account |
|------|--------|---------|
| **Student** | Report lost/found, browse & search the feed, contact others, manage **own** reports | `demo.viva@college.edu` / `findit123` (or sign up) |
| **Admin** | Everything above + manage **any** report + **match** lost ↔ found + overview stats | `admin@findit.edu` / `admin123` |

The admin is defined in `js/config.js` (`ADMIN_EMAILS`) and enforced server-side in the Firestore rules. Admins are automatically routed to the **Admin Console**; students to the **Dashboard**.

---

## 🗃️ Data Model

**Collection:** `reports`

```json
{
  "type":        "lost | found",
  "uid":         "<auth user id, or null for seeds>",
  "reporterName":"Arjun Mehta",
  "email":       "arjun.m@college.edu",
  "phone":       "+91 98765 43210",
  "itemName":    "Black Leather Wallet",
  "category":    "Wallet",
  "description": "Slim bifold wallet with college ID inside.",
  "date":        "2026-06-19",
  "location":    "Cafeteria, near the billing counter",
  "heldAt":      "Security office (found items only)",
  "imageURL":    "data:image/jpeg;base64,…",
  "status":      "Reported | Under Review | Matched | Recovered",
  "matchedWith": "<paired report id, or null>",
  "createdAt":   "<server timestamp>"
}
```

Images are compressed in the browser (Canvas) and stored as Base64 strings directly in the document — no Firebase Storage / billing required.

---

## 🎬 Demo Walkthrough

1. **Student:** sign up → report an item using the **Found** toggle (note the contact + "where kept" fields), then a **Lost** item.
2. Browse the **All / Lost / Found / My Reports** segments, search, and click a **Contact** button. Change your own report's status; delete one.
3. **Admin:** log in as `admin@findit.edu` → **Admin Console** → review overview stats.
4. **Match** a lost item with a found one → both flip to **Matched** and each card reveals the other party's contact.
5. As a student, try opening `admin.html` → you're redirected to the dashboard (role guard).

---

## ♿ Accessibility

Skip links, fully keyboard-navigable nav/forms, visible `:focus-visible` rings, `aria-*` attributes, `role="alert"` validation messages, an accessible confirmation dialog, and descriptive `alt` text on every image.

---

## ⚠️ Limitations & Future Scope

**Current limitations**
- Image upload is limited by the Firestore 1 MB document size (mitigated by client-side compression).
- Admin role is identified by a configured email rather than Firebase custom claims.
- No in-app messaging — contact is exchanged via email/phone.
- No automated lost↔found suggestion engine (matching is manual by the admin).

**Future scope**
- Push/email notifications when an item's status changes or a match is found.
- AI-assisted automatic matching (image + text similarity).
- In-app chat between owner and finder.
- QR-coded collection slips and security-desk handover tracking.
- Analytics dashboard (recovery rate, hot-spot locations, category trends).
- Native mobile app and college SSO integration.

---

## 🧠 Concepts Demonstrated

**HTML5** — semantic structure, forms, input types, accessibility, multi-page navigation
**CSS3** — design tokens, Grid/Flexbox, responsive (1440 / 1024 / 768 / 375), serif display type, scroll-reveal
**JavaScript** — ES Modules, event handling & delegation, form validation, DOM rendering, debounced search, multi-criteria filtering, role-based access, error handling, toasts
**Browser APIs** — FileReader, Canvas, IntersectionObserver
**Firebase** — Email/Password Authentication + Firestore CRUD and relationships (matching)

---

## 👤 Author

**Vishal** · Master of Computer Applications (MCA)
Full Stack Development — Continuous Internal Assessment (CIA) Project

---

<div align="center">
<sub>FindIt — Smart Digital Lost &amp; Found Ecosystem · Built with HTML, CSS, JavaScript &amp; Firebase</sub>
</div>
