/* ============================================================
   store.js — Firestore data layer (lost + found, full C-R-U-D)
   ------------------------------------------------------------
   A single API over the `reports` collection. Each document has
   a `type` ("lost" | "found"), reporter/finder contact details,
   and an optional `matchedWith` link set when an admin pairs a
   lost item with the found one. Includes a one-time seeder.
   ============================================================ */

import {
  db, collection, addDoc, getDocs, doc, updateDoc, deleteDoc,
  query, orderBy, serverTimestamp
} from "./firebase.js";

const COLLECTION = "reports";

/* ------------------------------------------------------------ CREATE */
export async function addReport(report, user) {
  const record = {
    type: report.type === "found" ? "found" : "lost",
    uid: user?.uid || null,
    reporterName: report.reporterName || "",
    email: report.email || user?.email || "",
    phone: report.phone || "",
    itemName: report.itemName,
    category: report.category,
    description: report.description,
    date: report.date,
    location: report.location,
    heldAt: report.heldAt || "",
    imageURL: report.imageURL || "",
    status: "Reported",
    matchedWith: null,
    createdAt: serverTimestamp()
  };
  const ref = await addDoc(collection(db, COLLECTION), record);
  return { id: ref.id, ...record, createdAt: Date.now() };
}

/* ------------------------------------------------------------ READ */
export async function getReports() {
  const q = query(collection(db, COLLECTION), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => normalize(d.id, d.data()));
}

/* ------------------------------------------------------------ UPDATE */
export async function updateStatus(id, status) {
  await updateDoc(doc(db, COLLECTION, id), { status });
}

/* ------------------------------------------------------------ DELETE */
export async function deleteReport(id) {
  await deleteDoc(doc(db, COLLECTION, id));
}

/* ------------------------------------------------------------ MATCH (admin)
   Links a lost report to a found report (both directions) and
   moves both to "Matched". On unmatch, clears the link. */
export async function matchReports(idA, idB) {
  await Promise.all([
    updateDoc(doc(db, COLLECTION, idA), { matchedWith: idB, status: "Matched" }),
    updateDoc(doc(db, COLLECTION, idB), { matchedWith: idA, status: "Matched" })
  ]);
}

export async function unmatchReports(idA, idB) {
  const ops = [updateDoc(doc(db, COLLECTION, idA), { matchedWith: null })];
  if (idB) ops.push(updateDoc(doc(db, COLLECTION, idB), { matchedWith: null }));
  await Promise.all(ops);
}

/* ------------------------------------------------------------ SEED
   Populates a demo mix of lost + found reports (with contacts) the
   first time the collection is empty. Disable by not calling this. */
export async function seedIfEmpty() {
  const snap = await getDocs(collection(db, COLLECTION));
  if (!snap.empty) return false;
  for (const r of SAMPLE_REPORTS) {
    await addDoc(collection(db, COLLECTION), {
      uid: null,
      matchedWith: null,
      ...r,
      createdAt: serverTimestamp()
    });
  }
  return true;
}

/* ---------- Helpers ---------- */
function normalize(id, data) {
  let createdAt = Date.now();
  if (data.createdAt?.toMillis) createdAt = data.createdAt.toMillis();
  else if (typeof data.createdAt === "number") createdAt = data.createdAt;
  return { id, matchedWith: null, phone: "", heldAt: "", reporterName: "", ...data, createdAt };
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

/* ---------- Sample seed data (lost + found) ---------- */
const SAMPLE_REPORTS = [
  // ---- Lost ----
  {
    type: "lost", reporterName: "Arjun Mehta", email: "arjun.m@college.edu", phone: "+91 98765 43210",
    itemName: "Black Leather Wallet", category: "Wallet",
    description: "Slim bifold wallet with a college ID and two debit cards inside. Small scratch on the front.",
    date: daysAgo(1), location: "Cafeteria, near the billing counter", heldAt: "", imageURL: "", status: "Under Review"
  },
  {
    type: "lost", reporterName: "Neha Sharma", email: "neha.s@college.edu", phone: "",
    itemName: "Apple AirPods Pro", category: "Earbuds",
    description: "White charging case with a faint blue sticker on the lid. Left earbud has a tiny chip.",
    date: daysAgo(2), location: "Library, 2nd floor reading zone", heldAt: "", imageURL: "", status: "Reported"
  },
  {
    type: "lost", reporterName: "Rahul Kapoor", email: "rahul.k@college.edu", phone: "+91 99888 11223",
    itemName: "Student ID Card", category: "ID Card",
    description: "MCA department ID card, roll number ending 4471. Lanyard is navy blue.",
    date: daysAgo(3), location: "Block C corridor", heldAt: "", imageURL: "", status: "Reported"
  },
  {
    type: "lost", reporterName: "Vikram Tiwari", email: "vikram.t@college.edu", phone: "",
    itemName: "Steel Water Bottle", category: "Water Bottle",
    description: "Matte black 1L Milton bottle with a dent near the base and a basketball sticker.",
    date: daysAgo(6), location: "Sports ground bench", heldAt: "", imageURL: "", status: "Reported"
  },
  {
    type: "lost", reporterName: "Priya Sharma", email: "priya.sh@college.edu", phone: "+91 90123 45678",
    itemName: "Casio Scientific Calculator", category: "Calculator",
    description: "FX-991ES Plus. Name 'P. Sharma' written in marker on the back cover.",
    date: daysAgo(5), location: "Exam Hall 2", heldAt: "", imageURL: "", status: "Recovered"
  },
  // ---- Found ----
  {
    type: "found", reporterName: "Security Desk", email: "campus.security@college.edu", phone: "+91 80000 12345",
    itemName: "Set of Keys with Red Tag", category: "Keys",
    description: "Bunch of 3 keys on a ring with a red plastic tag labelled 'Hostel B'.",
    date: daysAgo(2), location: "Found near the main gate", heldAt: "Security Office, Main Gate", imageURL: "", status: "Reported"
  },
  {
    type: "found", reporterName: "Ananya Rao", email: "ananya.r@college.edu", phone: "+91 91234 56780",
    itemName: "Dell Laptop Charger", category: "Charger",
    description: "65W Dell adapter, cable tied with a red twist. Found at a study table.",
    date: daysAgo(4), location: "Computer Lab 1", heldAt: "With me — DM to collect", imageURL: "", status: "Reported"
  },
  {
    type: "found", reporterName: "Library Help Desk", email: "library.desk@college.edu", phone: "+91 80000 67890",
    itemName: "Spectacles in Brown Case", category: "Other",
    description: "Pair of glasses in a brown hard case, found on a reading table.",
    date: daysAgo(3), location: "Central Library", heldAt: "Library Help Desk", imageURL: "", status: "Under Review"
  },
  {
    type: "found", reporterName: "Sana Reddy", email: "sana.r@college.edu", phone: "",
    itemName: "Blue Umbrella", category: "Other",
    description: "Compact navy folding umbrella with a wooden handle. Left at the bus stop.",
    date: daysAgo(5), location: "Bus stop, Gate 2", heldAt: "With me", imageURL: "", status: "Reported"
  }
];
