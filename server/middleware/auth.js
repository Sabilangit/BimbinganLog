import { queryOne, execute } from '../db/index.js';
import { verifySession, newId } from '../lib/crypto.js';

export const COOKIE_NAME = 'bimbinganlog.sid';

export function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export async function loadSessionUser(req) {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  if (!token) return null;
  const payload = verifySession(token);
  if (!payload?.userId) return null;

  const user = await queryOne(
    'SELECT id, name, email, role, photo_url, created_at FROM users WHERE id = $1',
    [payload.userId],
  );
  if (!user) return null;

  if (user.role === 'mahasiswa') {
    const student = await queryOne('SELECT * FROM students WHERE user_id = $1', [user.id]);
    return { ...user, studentId: student?.id || null, student };
  }
  if (user.role === 'dosen') {
    const lecturer = await queryOne('SELECT * FROM lecturers WHERE user_id = $1', [user.id]);
    if (lecturer?.account_status === 'nonaktif') return null;
    return { ...user, lecturerId: lecturer?.id || null, lecturer };
  }
  return user;
}

export async function requireAuth(req, res, next) {
  try {
    const user = await loadSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export async function logActivity(userId, action, detail) {
  await execute(
    'INSERT INTO activity_logs (id, user_id, action, detail) VALUES ($1, $2, $3, $4)',
    [newId(), userId, action, detail],
  );
}

export async function createNotification(userId, message) {
  await execute(
    'INSERT INTO notifications (id, user_id, message, is_read) VALUES ($1, $2, $3, $4)',
    [newId(), userId, message, false],
  );
}
