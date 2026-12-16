import { Router } from 'express';
import { query, queryOne } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { getSupervisorLink } from '../middleware/roles.js';

const router = Router();
router.use(requireAuth);

export async function attachStudentMeta(rows) {
  if (!rows.length) return rows;
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map((_, i) => `$${i + 1}`).join(', ');
  const supRows = await query(
    `SELECT ss.student_id, ss.lecturer_id, ss.role, u.name, u.email, l.nidn
     FROM student_supervisors ss
     JOIN lecturers l ON l.id = ss.lecturer_id
     JOIN users u ON u.id = l.user_id
     WHERE ss.student_id IN (${placeholders})
     ORDER BY ss.role ASC`,
    ids,
  );
  const map = new Map();
  for (const s of supRows) {
    if (!map.has(s.student_id)) map.set(s.student_id, []);
    map.get(s.student_id).push(s);
  }
  return rows.map((r) => ({ ...r, supervisors: map.get(r.id) || [] }));
}

router.get('/', async (req, res, next) => {
  try {
    const { q, status } = req.query;
    const where = [];
    const params = [];
    const push = (cond, val) => {
      params.push(val);
      where.push(cond.replace('?', `$${params.length}`));
    };

    if (req.user.role === 'mahasiswa') {
      push('st.id = ?', req.user.studentId);
    } else if (req.user.role === 'dosen') {
      push(
        'EXISTS (SELECT 1 FROM student_supervisors ss WHERE ss.student_id = st.id AND ss.lecturer_id = ?)',
        req.user.lecturerId,
      );
    }

    if (status) push('st.thesis_status = ?', status);
    if (q) {
      const pattern = `%${String(q).trim()}%`;
      params.push(pattern);
      const p = `$${params.length}`;
      where.push(`(u.name ILIKE ${p} OR st.nim ILIKE ${p} OR COALESCE(st.thesis_title, '') ILIKE ${p})`);
    }

    const rows = await query(
      `SELECT st.*, u.name, u.email, u.photo_url,
        (SELECT COUNT(*) FROM supervisions sv WHERE sv.student_id = st.id) AS total_supervisions,
        (SELECT COUNT(*) FROM revisions rv WHERE rv.student_id = st.id AND rv.status != 'selesai') AS open_revisions,
        (SELECT COUNT(*) FROM revisions rv WHERE rv.student_id = st.id AND rv.status = 'selesai') AS done_revisions,
        (SELECT COUNT(*) FROM documents d WHERE d.student_id = st.id AND d.review_status = 'menunggu') AS pending_documents
       FROM students st
       JOIN users u ON u.id = st.user_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY u.name ASC`,
      params,
    );

    const formatted = rows.map((r) => ({
      ...r,
      total_supervisions: Number(r.total_supervisions || 0),
      open_revisions: Number(r.open_revisions || 0),
      done_revisions: Number(r.done_revisions || 0),
      pending_documents: Number(r.pending_documents || 0),
    }));
    res.json(await attachStudentMeta(formatted));
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const student = await queryOne(
      `SELECT st.*, u.name, u.email, u.photo_url
       FROM students st JOIN users u ON u.id = st.user_id
       WHERE st.id = $1`,
      [req.params.id],
    );
    if (!student) return res.status(404).json({ error: 'Mahasiswa tidak ditemukan.' });

    if (req.user.role === 'mahasiswa' && student.id !== req.user.studentId) {
      return res.status(403).json({ error: 'Anda tidak memiliki akses.' });
    }
    if (req.user.role === 'dosen') {
      const link = await getSupervisorLink(student.id, req.user.lecturerId);
      if (!link) return res.status(403).json({ error: 'Anda bukan pembimbing mahasiswa ini.' });
    }

    const [enriched] = await attachStudentMeta([student]);
    const supervisions = await query(
      `SELECT sv.*, lu.name AS lecturer
       FROM supervisions sv JOIN lecturers l ON l.id = sv.lecturer_id JOIN users lu ON lu.id = l.user_id
       WHERE sv.student_id = $1 ORDER BY sv.date DESC`,
      [student.id],
    );
    const revisions = await query(
      `SELECT r.*, lu.name AS lecturer_name
       FROM revisions r JOIN lecturers l ON l.id = r.lecturer_id JOIN users lu ON lu.id = l.user_id
       WHERE r.student_id = $1 ORDER BY r.due_date ASC`,
      [student.id],
    );
    const documents = await query(
      'SELECT * FROM documents WHERE student_id = $1 ORDER BY version DESC',
      [student.id],
    );
    res.json({ ...enriched, supervisions, revisions, documents });
  } catch (e) {
    next(e);
  }
});

export default router;
