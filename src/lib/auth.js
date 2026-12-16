import { users, students, lecturers } from '../data/index.js';

// Autentikasi SIMULASI (sampai backend T15). Sesi disimpan di storage: "ingat saya" → localStorage, selain itu sessionStorage.
const KEY = 'bimbinganlog.session';

export const ROLE_HOME = { mahasiswa: '/mahasiswa', dosen: '/dosen', admin: '/admin' };
export const ROLE_LABEL = { mahasiswa: 'Mahasiswa', dosen: 'Dosen Pembimbing', admin: 'Admin Prodi' };

function findUser(identifier) {
  const id = identifier.trim().toLowerCase();
  const byEmail = users.find((u) => u.email.toLowerCase() === id);
  if (byEmail) return byEmail;
  const s = students.find((x) => x.nim === id);
  if (s) return users.find((u) => u.id === s.user_id);
  const l = lecturers.find((x) => x.nidn === id);
  if (l) return users.find((u) => u.id === l.user_id);
  return null;
}

/** Mengembalikan { user } atau { error }. */
export function login(identifier, password, remember = false) {
  const user = findUser(identifier);
  if (!user || user.password !== password) return { error: 'Email/NIM atau password salah.' };
  const lecturer = lecturers.find((l) => l.user_id === user.id);
  if (lecturer?.account_status === 'nonaktif') return { error: 'Akun Anda dinonaktifkan. Hubungi Admin Prodi.' };
  const session = { id: user.id, name: user.name, role: user.role };
  clearSession();
  (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(session));
  return { user: session };
}

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
}

/** Validasi form login. Mengembalikan objek error per field. */
export function validateLogin({ identifier, password }) {
  const e = {};
  if (!identifier.trim()) e.identifier = 'Email atau NIM wajib diisi.';
  if (!password) e.password = 'Password wajib diisi.';
  return e;
}
