import { initializeApp, getApps, deleteApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let app = null;
let auth = null;
let db = null;

export function getFirebase() {
  if (!isFirebaseConfigured) {
    throw new Error('Konfigurasi Firebase belum diisi di environment variables (.env).');
  }
  if (!app) {
    app = getApps().find((a) => a.name === '[DEFAULT]') || initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
  return { app, auth, db };
}

/** Buat akun Auth baru dari panel Admin tanpa mengeluarkan sesi Admin yang sedang login. */
export async function withSecondaryAuth(fn) {
  const helperName = `admin-helper-${Date.now()}`;
  const helperApp = initializeApp(firebaseConfig, helperName);
  const helperAuth = getAuth(helperApp);
  try {
    return await fn(helperAuth);
  } finally {
    await deleteApp(helperApp).catch(() => {});
  }
}
