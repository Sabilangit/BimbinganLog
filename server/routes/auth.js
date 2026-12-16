import { Router } from 'express';
import { query, queryOne, execute } from '../db/index.js';
import { signSession, verifyPassword } from '../lib/crypto.js';
import { validateLoginBody } from '../lib/validate.js';
import { COOKIE_NAME, loadSessionUser, logActivity, requireAuth } from '../middleware/auth.js';

const router = Router();

const SESSION_DAYS = 7;

async function buildProfilePayload(user) {
  const base = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    photo_url: user.photo_url,
  };
  if (user.role === 'mahasiswa' && user.student) {
    const supervisors = await query(
      `SELECT l.id AS lecturer_id, u.name, u.email, l.nidn, ss.role
       FROM student_supervisors ss
       JOIN lecturers l ON l.id = ss.lecturer_id
       JOIN users u ON u.id = l.user_id
       WHERE ss.student_id = $1
       ORDER BY ss.role ASC`,
      [user.student.id],
    );
    return {
      ...base,
      studentId: user.student.id,
      nim: user.student.nim,
      study_program: user.student.study_program,
      thesis_title: user.student.thesis_title,
      progress: user.student.progress,
      thesis_status: user.student.thesis_status,
      supervisors,
    };
  }
  if (user.role === 'dosen' && user.lecturer) {
    const countRow = await queryOne(
      'SELECT COUNT(*) AS total FROM student_supervisors WHERE lecturer_id = $1',
      [user.lecturer.id],
    );
    return {
      ...base,
      lecturerId: user.lecturer.id,
      nidn: user.lecturer.nidn,
      account_status: user.lecturer.account_status,
      student_count: Number(countRow?.total || 0),
    };
  }
  return base;
}

router.post('/login', async (req, res, next) => {
  try {
    const err = validateLoginBody(req.body);
    if (err) return res.status(400).json({ error: err });

    const identifier = String(req.body.identifier).trim();
    const idLower = identifier.toLowerCase();
    const password = String(req.body.password);
    const remember = Boolean(req.body.remember);

    let user = await queryOne('SELECT * FROM users WHERE LOWER(email) = $1', [idLower]);
    if (!user) {
      user = await queryOne(
        `SELECT u.* FROM users u JOIN students s ON s.user_id = u.id WHERE s.nim = $1`,
        [identifier],
      );
    }
    if (!user) {
      user = await queryOne(
        `SELECT u.* FROM users u JOIN lecturers l ON l.user_id = u.id WHERE l.nidn = $1`,
        [identifier],
      );
    }

    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Email/NIM atau password salah.' });
    }

    if (user.role === 'dosen') {
      const lecturer = await queryOne('SELECT account_status FROM lecturers WHERE user_id = $1', [user.id]);
      if (lecturer?.account_status === 'nonaktif') {
        return res.status(403).json({ error: 'Akun Anda dinonaktifkan. Hubungi Admin Prodi.' });
      }
    }

    const exp = Date.now() + (remember ? SESSION_DAYS : 1) * 24 * 60 * 60 * 1000;
    const token = signSession({ userId: user.id, role: user.role, exp });
    const cookieOpts = {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      ...(remember ? { maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 } : {}),
    };
    res.cookie(COOKIE_NAME, token, cookieOpts);

    await logActivity(user.id, 'login', `${user.name} masuk ke sistem`);
    res.json({ id: user.id, name: user.name, role: user.role });
  } catch (e) {
    next(e);
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

router.get('/me', async (req, res, next) => {
  try {
    const user = await loadSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
    res.json(await buildProfilePayload(user));
  } catch (e) {
    next(e);
  }
});

router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!name || !email) return res.status(400).json({ error: 'Nama dan email wajib diisi.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Format email tidak valid.' });

    const dup = await queryOne('SELECT id FROM users WHERE LOWER(email) = $1 AND id != $2', [email, req.user.id]);
    if (dup) return res.status(409).json({ error: 'Email sudah digunakan akun lain.' });

    await execute('UPDATE users SET name = $1, email = $2 WHERE id = $3', [name, email, req.user.id]);
    if (req.user.role === 'mahasiswa' && 'thesisTitle' in (req.body || {})) {
      const thesisTitle = String(req.body.thesisTitle || '').trim() || null;
      await execute('UPDATE students SET thesis_title = $1 WHERE user_id = $2', [thesisTitle, req.user.id]);
    }
    const updated = await loadSessionUser(req);
    res.json(await buildProfilePayload(updated));
  } catch (e) {
    next(e);
  }
});

export default router;
