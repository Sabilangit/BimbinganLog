import { Router } from 'express';
import { query, queryOne, execute } from '../db/index.js';
import { newId } from '../lib/crypto.js';
import { validateRevisionBody, validateRevisionStatus } from '../lib/validate.js';
import { createNotification, logActivity, requireAuth } from '../middleware/auth.js';
import { getSupervisorLink, getSupervisorUserIds, requireRole } from '../middleware/roles.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { studentId, status, q } = req.query;
    const where = [];
    const params = [];
    const push = (cond, val) => {
      params.push(val);
      where.push(cond.replace('?', `$${params.length}`));
    };

    if (req.user.role === 'mahasiswa') {
      if (!req.user.studentId) return res.json([]);
      push('r.student_id = ?', req.user.studentId);
    } else if (req.user.role === 'dosen') {
      push(
        'EXISTS (SELECT 1 FROM student_supervisors ss WHERE ss.student_id = r.student_id AND ss.lecturer_id = ?)',
        req.user.lecturerId,
      );
    }

    if (studentId && req.user.role !== 'mahasiswa') push('r.student_id = ?', studentId);
    if (status) push('r.status = ?', status);
    if (q) {
      const pattern = `%${String(q).trim()}%`;
      params.push(pattern);
      const p = `$${params.length}`;
      where.push(`(r.title ILIKE ${p} OR r.chapter ILIKE ${p} OR su.name ILIKE ${p})`);
    }

    const sql = `
      SELECT r.*, su.name AS student_name, st.nim AS student_nim, lu.name AS lecturer_name
      FROM revisions r
      JOIN students st ON st.id = r.student_id
      JOIN users su ON su.id = st.user_id
      JOIN lecturers l ON l.id = r.lecturer_id
      JOIN users lu ON lu.id = l.user_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY r.due_date ASC, r.given_at DESC
    `;
    res.json(await query(sql, params));
  } catch (e) {
    next(e);
  }
});

router.post('/', requireRole('dosen'), async (req, res, next) => {
  try {
    const err = validateRevisionBody(req.body);
    if (err) return res.status(400).json({ error: err });

    const { studentId, supervisionId, title, description, chapter, dueDate, priority = 'sedang' } = req.body;
    const link = await getSupervisorLink(studentId, req.user.lecturerId);
    if (!link) return res.status(403).json({ error: 'Anda bukan dosen pembimbing mahasiswa tersebut.' });

    const student = await queryOne(
      'SELECT st.id, st.user_id, u.name FROM students st JOIN users u ON u.id = st.user_id WHERE st.id = $1',
      [studentId],
    );
    if (!student) return res.status(404).json({ error: 'Mahasiswa tidak ditemukan.' });

    const id = newId();
    const givenAt = new Date().toISOString().slice(0, 10);
    await execute(
      `INSERT INTO revisions (id, student_id, lecturer_id, supervision_id, title, description, chapter, given_at, due_date, status, priority)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'belum_dikerjakan', $10)`,
      [
        id,
        studentId,
        req.user.lecturerId,
        supervisionId || null,
        String(title).trim(),
        String(description).trim(),
        String(chapter).trim(),
        givenAt,
        String(dueDate).trim(),
        priority,
      ],
    );

    await createNotification(student.user_id, `${req.user.name} menambahkan revisi: ${String(title).trim()}`);
    await logActivity(req.user.id, 'tambah_revisi', `${req.user.name} menambah revisi "${String(title).trim()}" untuk ${student.name}`);

    res.status(200).json({ id, status: 'belum_dikerjakan' });
  } catch (e) {
    next(e);
  }
});

router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const rev = await queryOne(
      `SELECT r.*, st.user_id AS student_user_id, st.progress AS student_progress, u.name AS student_name
       FROM revisions r
       JOIN students st ON st.id = r.student_id
       JOIN users u ON u.id = st.user_id
       WHERE r.id = $1`,
      [req.params.id],
    );
    if (!rev) return res.status(404).json({ error: 'Revisi tidak ditemukan.' });

    const nextStatus = String(req.body?.status || '').trim();
    const check = validateRevisionStatus(nextStatus, req.user.role);
    if (check) return res.status(check.code).json({ error: check.error });

    if (req.user.role === 'mahasiswa') {
      if (rev.student_id !== req.user.studentId) {
        return res.status(403).json({ error: 'Anda tidak berhak mengubah revisi mahasiswa lain.' });
      }
    } else if (req.user.role === 'dosen') {
      const link = await getSupervisorLink(rev.student_id, req.user.lecturerId);
      if (!link) return res.status(403).json({ error: 'Anda bukan pembimbing mahasiswa tersebut.' });
    }

    await execute('UPDATE revisions SET status = $1 WHERE id = $2', [nextStatus, rev.id]);

    if (nextStatus === 'selesai' && rev.status !== 'selesai') {
      const nextProgress = Math.min(100, Number(rev.student_progress || 0) + 5);
      await execute('UPDATE students SET progress = $1 WHERE id = $2', [nextProgress, rev.student_id]);
    }

    const STATUS_LABEL = {
      belum_dikerjakan: 'Belum Dikerjakan',
      sedang_dikerjakan: 'Sedang Dikerjakan',
      menunggu_pemeriksaan: 'Menunggu Pemeriksaan',
      selesai: 'Selesai',
    };
    await logActivity(
      req.user.id,
      'ubah_status_revisi',
      `${req.user.name} mengubah status "${rev.title}" menjadi ${STATUS_LABEL[nextStatus]}`,
    );

    if (req.user.role === 'mahasiswa' && nextStatus === 'menunggu_pemeriksaan') {
      const supervisors = await getSupervisorUserIds(rev.student_id);
      for (const s of supervisors) {
        await createNotification(s.user_id, `${req.user.name} menandai revisi "${rev.title}" siap diperiksa`);
      }
    } else if (req.user.role === 'dosen') {
      await createNotification(rev.student_user_id, `${req.user.name} mengubah status revisi "${rev.title}" menjadi ${STATUS_LABEL[nextStatus]}`);
    }

    res.json({ id: rev.id, status: nextStatus });
  } catch (e) {
    next(e);
  }
});

export default router;
