/**
 * firebase.js  –  Firebase initialisation + Firestore helpers
 * Uses CDN ESM (type="module") – no bundler needed.
 *
 * Exposes window.FirebaseDB so legacy scripts can call it.
 */

import { initializeApp }        from "https://www.gstatic.com/firebasejs/10.11.0/firebase-app.js";
import { getAnalytics }         from "https://www.gstatic.com/firebasejs/10.11.0/firebase-analytics.js";
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  setDoc,
  addDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js";

// ── Config (provided by user) ─────────────────────────────────────────────
const firebaseConfig = {
  apiKey:            "AIzaSyACJ9J3Qn4_hkU3sY0J9xdKXH1SzLrUtZk",
  authDomain:        "campus-navigation-system-c8a82.firebaseapp.com",
  projectId:         "campus-navigation-system-c8a82",
  storageBucket:     "campus-navigation-system-c8a82.firebasestorage.app",
  messagingSenderId: "179908641255",
  appId:             "1:179908641255:web:debe428082825224713d42",
  measurementId:     "G-Q82H0L3JKC",
};

// ── Initialise ────────────────────────────────────────────────────────────
const app       = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db        = getFirestore(app);

console.log("✅ Firebase connected:", app.name);

// ── Collection names ──────────────────────────────────────────────────────
const COLS = {
  departments: "departments",
  facilities:  "facilities",
  rooms:       "customRooms",
};

// ── Generic helpers ───────────────────────────────────────────────────────

/** Fetch all docs from a collection, returns array of {id, ...data} */
async function getAll(colName) {
  const snap = await getDocs(collection(db, colName));
  return snap.docs.map(d => ({ _id: d.id, ...d.data() }));
}

/** Save (merge) a document by its Firestore doc id */
async function save(colName, docId, data) {
  const ref = doc(db, colName, docId);
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

/** Add a new document (auto-id), returns the new doc id */
async function add(colName, data) {
  const ref = await addDoc(collection(db, colName), { ...data, createdAt: serverTimestamp() });
  return ref.id;
}

/** Delete a document by Firestore doc id */
async function remove(colName, docId) {
  await deleteDoc(doc(db, colName, docId));
}

/** Seed Firestore from the static CampusData if a collection is empty */
async function seedIfEmpty(colName, items) {
  const existing = await getAll(colName);
  if (existing.length > 0) return; // already seeded
  for (const item of items) {
    const { id, ...rest } = item;
    await setDoc(doc(db, colName, id), { ...rest, _campusId: id, createdAt: serverTimestamp() });
  }
  console.log(`✅ Seeded '${colName}' with ${items.length} records.`);
}

// ── Expose as global so admin.js (non-module) can reach it ────────────────
window.FirebaseDB = {
  db, getAll, save, add, remove, seedIfEmpty, COLS,
};

// Signal ready (admin.js listens for this)
window.dispatchEvent(new Event("firebaseReady"));
