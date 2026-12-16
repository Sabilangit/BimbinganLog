import { Router } from 'express';
import { query, queryOne, execute } from '../db/index.js';
import { hashPassword, newId } from '../lib/crypto.js';
import { validateLecturerInput, validateStudentInput, validateSupervisorsPayload } from '../lib/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { attachStudentMeta } from './students.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

async function replaceSupervisors(studentId, supervisors) {
  await execute('DELETE FROM student_supervisors WHERE student_id = $1', [studentId]);
  for (const sup of supervisors) {
    const lec = await queryOne('SELECT id FROM lecturers WHERE id = $1', [sup.lecturerId]);
    if (!lec) throw Object.assign(new Error('Dosen pembimbing tidak ditemukan.'), { status: 404 });
    await execute(
      'INSERT INTO student_supervisors (id, student_id, lecturer_id, role) VALUES ($1, $2, $3, $4)',
      [newId(), studentId, sup.lecturerId, sup.role],
    );
  }
}

router.post('/students', async (req, res, next) => {
  try {
    const err = validateStudentInput(req.body, { isCreate: true });
    if (err) return res.status(400).json({ error: err });

    if (Array.isArray(req.body.supervisors)) {
      const supErr = validateSupervisorsPayload(req.body.supervisors);
      if (supErr) return res.status(400).json({ error: supErr });
    }

    const email = String(req.body.email).trim().toLowerCase();
    const nim = String(req.body.nim).trim();
    const dupEmail = await queryOne('SELECT id FROM users WHERE LOWER(email) = $1', [email]);
    if (dupEmail) return res.status(409).json({ error: 'Email sudah terdaftar.' });
    const dupNim = await queryOne('SELECT id FROM students WHERE nim = $1', [nim]);
    if (dupNim) return res.status(409).json({ error: 'NIM sudah terdaftar.' });

    const userId = newId();
    const studentId = newId();
    const passwordHash = hashPassword(String(req.body.password || 'password123'));

    await execute(
      'INSERT INTO users (id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, $5)',
      [userId, String(req.body.name).trim(), email, passwordHash, 'mahasiswa'],
    );
    await execute(
      `INSERT INTO students (id, user_id, nim, study_program, thesis_title, progress, thesis_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        studentId,
        userId,
        nim,
        String(req.body.studyProgram ?? req.body.study_program).trim(),
        req.body.thesisTitle ?? req.body.thesis_title ?? null,
        Number(req.body.progress ?? 0),
        String(req.body.thesisStatus ?? req.body.thesis_status ?? 'aktif').trim(),
      ],
    );

    if (Array.isArray(req.body.supervisors) && req.body.supervisors.length) {
      await replaceSupervisors(studentId, req.body.supervisors);
    }

    const row = await queryOne(
      'SELECT st.*, u.name, u.email FROM students st JOIN users u ON u.id = st.user_id WHERE st.id = $1',
      [studentId],
    );
    const [enriched] = await attachStudentMeta([row]);
    res.status(200).json(enriched);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    next(e);
  }
});

router.patch('/students/:id', async (req, res, next) => {
  try {
    const existing = await queryOne('SELECT * FROM students WHERE id = $1', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Mahasiswa tidak ditemukan.' });

    const err = validateStudentInput(req.body);
    if (err) return res.status(400).json({ error: err });

    const email = String(req.body.email).trim().toLowerCase();
    const nim = String(req.body.nim).trim();
    const dupEmail = await queryOne('SELECT id FROM users WHERE LOWER(email) = $1 AND id != $2', [email, existing.user_id]);
    if (dupEmail) return res.status(409).json({ error: 'Email sudah terdaftar.' });
    const dupNim = await queryOne('SELECT id FROM students WHERE nim = $1 AND id != $2', [nim, existing.id]);
    if (dupNim) return res.status(409).json({ error: 'NIM sudah terdaftar.' });

    if (Array.isArray(req.body.supervisors)) {
      const supErr = validateSupervisorsPayload(req.body.supervisors);
      if (supErr) return res.status(400).json({ error: supErr });
    }

    await execute('UPDATE users SET name = $1, email = $2 WHERE id = $3', [
      String(req.body.name).trim(),
      email,
      existing.user_id,
    ]);
    await execute(
      `UPDATE students SET nim = $1, study_program = $2, thesis_title = $3, thesis_status = $4, progress = $5 WHERE id = $6`,
      [
        nim,
        String(req.body.studyProgram ?? req.body.study_program).trim(),
        req.body.thesisTitle ?? req.body.thesis_title ?? null,
        String(req.body.thesisStatus ?? req.body.thesis_status ?? existing.thesis_status).trim(),
        Number(req.body.progress ?? existing.progress),
        existing.id,
      ],
    );

    if (Array.isArray(req.body.supervisors)) {
      await replaceSupervisors(existing.id, req.body.supervisors);
    }

    const row = await queryOne(
      'SELECT st.*, u.name, u.email FROM students st JOIN users u ON u.id = st.user_id WHERE st.id = $1',
      [existing.id],
    );
    const [enriched] = await attachStudentMeta([row]);
    res.json(enriched);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    next(e);
  }
});

router.delete('/students/:id', async (req, res, next) => {
  try {
    const existing = await queryOne('SELECT id FROM students WHERE id = $1', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Mahasiswa tidak ditemukan.' });
    // Soft deactivate agar riwayat bimbingan tidak hilang (DATA_MODEL §04)
    await execute("UPDATE students SET thesis_status = 'belum_aktif' WHERE id = $1", [existing.id]);
    res.json({ id: existing.id, thesis_status: 'belum_aktif' });
  } catch (e) {
    next(e);
  }
});

router.put('/students/:id/supervisors', async (req, res, next) => {
  try {
    const student = await queryOne('SELECT id FROM students WHERE id = $1', [req.params.id]);
    if (!student) return res.status(404).json({ error: 'Mahasiswa tidak ditemukan.' });

    const supervisors = req.body?.supervisors;
    const supErr = validateSupervisorsPayload(supervisors);
    if (supErr) return res.status(400).json({ error: supErr });

    for (const sup of supervisors) {
      const lec = await queryOne('SELECT id FROM lecturers WHERE id = $1', [sup.lecturerId]);
      if (!lec) return res.status(404).json({ error: 'Dosen pembimbing tidak ditemukan.' });
    }

    await replaceSupervisors(student.id, supervisors);
    const row = await queryOne(
      'SELECT st.*, u.name, u.email FROM students st JOIN users u ON u.id = st.user_id WHERE st.id = $1',
      [student.id],
    );
    const [enriched] = await attachStudentMeta([row]);
    res.json(enriched);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    next(e);
  }
});

router.post('/lecturers', async (req, res, next) => {
  try {
    const err = validateLecturerInput(req.body);
    if (err) return res.status(400).json({ error: err });

    const email = String(req.body.email).trim().toLowerCase();
    const nidn = String(req.body.nidn).trim();
    const dupEmail = await queryOne('SELECT id FROM users WHERE LOWER(email) = $1', [email]);
    if (dupEmail) return res.status(409).json({ error: 'Email sudah terdaftar.' });
    const dupNidn = await queryOne('SELECT id FROM lecturers WHERE nidn = $1', [nidn]);
    if (dupNidn) return res.status(409).json({ error: 'NIDN sudah terdaftar.' });

    const userId = newId();
    const lecturerId = newId();
    const passwordHash = hashPassword(String(req.body.password || 'password123'));

    await execute(
      'INSERT INTO users (id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, $5)',
      [userId, String(req.body.name).trim(), email, passwordHash, 'dosen'],
    );
    await execute(
      'INSERT INTO lecturers (id, user_id, nidn, account_status) VALUES ($1, $2, $3, $4)',
      [lecturerId, userId, nidn, String(req.body.accountStatus ?? req.body.account_status ?? 'aktif').trim()],
    );

    const row = await queryOne(
      'SELECT l.*, u.name, u.email FROM lecturers l JOIN users u ON u.id = l.user_id WHERE l.id = $1',
      [lecturerId],
    );
    res.status(200).json({ ...row, student_count: 0 });
  } catch (e) {
    next(e);
  }
});

router.patch('/lecturers/:id', async (req, res, next) => {
  try {
    const existing = await queryOne('SELECT * FROM lecturers WHERE id = $1', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Dosen tidak ditemukan.' });

    const err = validateLecturerInput(req.body);
    if (err) return res.status(400).json({ error: err });

    const email = String(req.body.email).trim().toLowerCase();
    const nidn = String(req.body.nidn).trim();
    const dupEmail = await queryOne('SELECT id FROM users WHERE LOWER(email) = $1 AND id != $2', [email, existing.user_id]);
    if (dupEmail) return res.status(409).json({ error: 'Email sudah terdaftar.' });
    const dupNidn = await queryOne('SELECT id FROM lecturers WHERE nidn = $1 AND id != $2', [nidn, existing.id]);
    if (dupNidn) return res.status(409).json({ error: 'NIDN sudah terdaftar.' });

    await execute('UPDATE users SET name = $1, email = $2 WHERE id = $3', [
      String(req.body.name).trim(),
      email,
      existing.user_id,
    ]);
    await execute('UPDATE lecturers SET nidn = $1, account_status = $2 WHERE id = $3', [
      nidn,
      String(req.body.accountStatus ?? req.body.account_status ?? existing.account_status).trim(),
      existing.id,
    ]);

    const row = await queryOne(
      `SELECT l.*, u.name, u.email, (SELECT COUNT(*) FROM student_supervisors ss WHERE ss.lecturer_id = l.id) AS student_count
       FROM lecturers l JOIN users u ON u.id = l.user_id WHERE l.id = $1`,
      [existing.id],
    );
    res.json({ ...row, student_count: Number(row.student_count || 0) });
  } catch (e) {
    next(e);
  }
});

router.delete('/lecturers/:id', async (req, res, next) => {
  try {
    const existing = await queryOne('SELECT id FROM lecturers WHERE id = $1', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Dosen tidak ditemukan.' });
    await execute("UPDATE lecturers SET account_status = 'nonaktif' WHERE id = $1", [existing.id]);
    res.json({ id: existing.id, account_status: 'nonaktif' });
  } catch (e) {
    next(e);
  }
});

router.get('/stats', async (_req, res, next) => {
  try {
    const students = await query('SELECT progress, thesis_status FROM students');
    const lecturers = await query('SELECT account_status FROM lecturers');
    const supervisions = await query('SELECT date FROM supervisions');

    const totalStudents = students.length;
    const activeStudents = students.filter((s) => s.thesis_status !== 'belum_aktif').length;
    const inactiveStudents = students.filter((s) => s.thesis_status === 'belum_aktif').length;
    const highProgress = students.filter((s) => Number(s.progress) >= 75).length;

    const progressDistribution = [
      { label: '0–24%', count: students.filter((s) => s.progress < 25).length },
      { label: '25–49%', count: students.filter((s) => s.progress >= 25 && s.progress < 50).length },
      { label: '50–74%', count: students.filter((s) => s.progress >= 50 && s.progress < 75).length },
      { label: '75–100%', count: students.filter((s) => s.progress >= 75).length },
    ];

    const months = [
      { key: '2026-07', label: 'Jul' },
      { key: '2026-08', label: 'Agu' },
      { key: '2026-09', label: 'Sep' },
      { key: '2026-10', label: 'Okt' },
      { key: '2026-11', label: 'Nov' },
      { key: '2026-12', label: 'Des' },
    ];
    const monthlySupervisions = months.map((m) => ({
      month: m.label,
      count: supervisions.filter((sv) => String(sv.date).startsWith(m.key)).length,
    }));

    res.json({
      totalStudents,
      totalLecturers: lecturers.length,
      activeLecturers: lecturers.filter((l) => l.account_status === 'aktif').length,
      totalSupervisions: supervisions.length,
      activeStudents,
      inactiveStudents,
      highProgress,
      progressDistribution,
      monthlySupervisions,
    });
  } catch (e) {
    next(e);
  }
});

router.get('/activity', async (req, res, next) => {
  try {
    const { q, action } = req.query;
    const where = [];
    const params = [];
    const push = (cond, val) => {
      params.push(val);
      where.push(cond.replace('?', `$${params.length}`));
    };
    if (action) push('a.action = ?', action);
    if (q) {
      const pattern = `%${String(q).trim()}%`;
      params.push(pattern);
      const p = `$${params.length}`;
      where.push(`(a.detail ILIKE ${p} OR u.name ILIKE ${p})`);
    }
    const rows = await query(
      `SELECT a.*, u.name AS actor_name, u.role AS actor_role
       FROM activity_logs a
       JOIN users u ON u.id = a.user_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY a.created_at DESC`,
      params,
    );
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

export default router;
