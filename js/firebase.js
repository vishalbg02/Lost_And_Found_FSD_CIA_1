/* ============================================================
   firebase.js — Firebase initialization (Auth + Firestore)
   ------------------------------------------------------------
   Initializes the modern (v10, modular) Firebase SDK from the
   gstatic CDN and re-exports every Auth/Firestore helper the
   rest of the app needs, so each module imports from one place.
   ============================================================ */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, addDoc, getDocs,
  doc, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

/* ------------------------------------------------------------
   Firebase project: lost-found-cia
   ------------------------------------------------------------ */
const firebaseConfig = {
  apiKey: "AIzaSyCsu4RgymNPS7CzBG7BU7oxyseLjNLtVKA",
  authDomain: "lost-found-cia.firebaseapp.com",
  projectId: "lost-found-cia",
  storageBucket: "lost-found-cia.firebasestorage.app",
  messagingSenderId: "937361006743",
  appId: "1:937361006743:web:f7e8a25939ed4c4a4c89d2",
  measurementId: "G-W23X0078LN"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

/* Single source of imports for the rest of the app */
export {
  db, auth,
  // Firestore
  collection, addDoc, getDocs, doc, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp,
  // Auth
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
};
