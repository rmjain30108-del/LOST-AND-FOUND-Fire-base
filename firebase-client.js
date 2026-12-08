// Firebase browser SDK (modular API) loaded from Google's official CDN.
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
  onSnapshot,
  query,
  where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

let app;
let auth;
let db;

export function firebaseIsConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !String(firebaseConfig.apiKey).startsWith("YOUR_") &&
    !String(firebaseConfig.authDomain).startsWith("YOUR_") &&
    !String(firebaseConfig.projectId).startsWith("YOUR_") &&
    !String(firebaseConfig.appId).startsWith("YOUR_")
  );
}

export async function initializeFirebase() {
  if (!firebaseIsConfigured()) {
    throw new Error("Firebase is not configured yet. Add your web app settings in js/firebase-config.js.");
  }
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  await setPersistence(auth, browserLocalPersistence);
  return { auth, db };
}

function requireReady() {
  if (!auth || !db) throw new Error("Firebase has not been initialized.");
}

export function observeAuth(callback) {
  requireReady();
  return onAuthStateChanged(auth, callback);
}

export function createAccount(email, password) {
  requireReady();
  return createUserWithEmailAndPassword(auth, email, password);
}

export function login(email, password) {
  requireReady();
  return signInWithEmailAndPassword(auth, email, password);
}

export function logout() {
  requireReady();
  return signOut(auth);
}

export function sendPasswordReset(email) {
  requireReady();
  return sendPasswordResetEmail(auth, email);
}

export async function readProfile(uid) {
  requireReady();
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

export function writeProfile(uid, profile) {
  requireReady();
  return setDoc(doc(db, "users", uid), profile, { merge: true });
}

export function watchReports(onData, onError) {
  requireReady();
  return onSnapshot(collection(db, "reports"), (snapshot) => {
    const records = snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }));
    records.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    onData(records);
  }, onError);
}

export function watchNotifications(uid, onData, onError) {
  requireReady();
  const q = query(collection(db, "notifications"), where("targetOwnerId", "==", uid));
  return onSnapshot(q, (snapshot) => {
    const records = snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }));
    records.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    onData(records);
  }, onError);
}

export async function createReport(report) {
  requireReady();
  const { id, characteristics, ...publicData } = report;
  const batch = writeBatch(db);
  batch.set(doc(db, "reports", id), publicData);
  batch.set(doc(db, "reportDetails", id), {
    ownerId: report.ownerId,
    characteristics,
    characteristicCount: report.characteristicCount,
    createdAt: report.createdAt
  });
  await batch.commit();
}

export function updateReport(reportId, changes) {
  requireReady();
  return updateDoc(doc(db, "reports", reportId), changes);
}

export function markNotificationRead(notificationId) {
  requireReady();
  return updateDoc(doc(db, "notifications", notificationId), { read: true });
}

export async function createClaim(claim) {
  requireReady();
  const { id, ...data } = claim;
  return setDoc(doc(db, "claims", id), data);
}

export async function readClaims(reportId) {
  requireReady();
  const q = query(
    collection(db, "claims"),
    where("reportId", "==", reportId),
    where("reportOwnerId", "==", auth.currentUser.uid)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }))
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
}

export function updateClaimStatus(claimId, status) {
  requireReady();
  return updateDoc(doc(db, "claims", claimId), { status });
}
