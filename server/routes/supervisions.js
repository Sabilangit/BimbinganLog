import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { query, queryOne, execute } from '../db/index.js';
import { newId } from '../lib/crypto.js';
import { parseMultipartUpload, UPLOAD_DIR } from '../lib/upload.js';
import { validateSupervisionBody } from '../lib/validate.js';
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
      push('sv.student_id = ?', req.user.studentId);
    } else if (req.user.role === 'dosen') {
      push(
        'EXISTS (SELECT 1 FROM student_supervisors ss WHERE ss.student_id = sv.student_id AND ss.lecturer_id = ?)',
        req.user.lecturerId,
      );
    }

    if (studentId && req.user.role !== 'mahasiswa') push('sv.student_id = ?', studentId);
    if (status) push('sv.status = ?', status);
    if (q) {
      const pattern = `%${String(q).trim()}%`;
      params.push(pattern);
      const p = `$${params.length}`;
      where.push(`(sv.topic ILIKE ${p} OR sv.type ILIKE ${p} OR su.name ILIKE ${p} OR lu.name ILIKE ${p})`);
    }

    const sql = `
      SELECT sv.*, su.name AS student_name, st.nim AS student_nim, lu.name AS lecturer
      FROM supervisions sv
      JOIN students st ON st.id = sv.student_id
      JOIN users su ON su.id = st.user_id
      JOIN lecturers l ON l.id = sv.lecturer_id
      JOIN users lu ON lu.id = l.user_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY sv.date DESC, sv.created_at DESC
    `;
    const rows = await query(sql, params);
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

router.post('/', requireRole('mahasiswa'), async (req, res, next) => {
  try {
    let body = req.body || {};
    let attachmentUrl = body.attachmentUrl || null;

    if ((req.headers['content-type'] || '').includes('multipart/form-data')) {
      const { fields, file } = await parseMultipartUpload(req, { fieldName: 'attachment', required: false });
      body = fields;
      if (file) attachmentUrl = `/api/supervisions/attachments/${file.storedName}`;
    }

    const err = validateSupervisionBody(body);
    if (err) return res.status(400).json({ error: err });

    const supervisors = await getSupervisorUserIds(req.user.studentId);
    if (!supervisors.length) {
      return res.status(400).json({ error: 'Anda belum memiliki dosen pembimbing. Hubungi Admin Prodi.' });
    }

    let lecturerId = supervisors[0].lecturer_id;
    if (body.lecturerId) {
      const match = supervisors.find((s) => s.lecturer_id === body.lecturerId);
      if (!match) return res.status(400).json({ error: 'Dosen pembimbing tidak valid.' });
      lecturerId = match.lecturer_id;
    }

    const id = newId();
    await execute(
      `INSERT INTO supervisions (id, student_id, lecturer_id, date, type, topic, discussion, lecturer_notes, status, attachment_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'menunggu', $9)`,
      [
        id,
        req.user.studentId,
        lecturerId,
        String(body.date).trim(),
        String(body.type).trim(),
        String(body.topic).trim(),
        String(body.discussion).trim(),
        body.lecturerNotes ? String(body.lecturerNotes).trim() : null,
        attachmentUrl,
      ],
    );

    if (req.user.student?.thesis_status === 'belum_aktif') {
      await execute("UPDATE students SET thesis_status = 'aktif' WHERE id = $1", [req.user.studentId]);
    }

    for (const sup of supervisors) {
      await createNotification(sup.user_id, `${req.user.name} menambahkan catatan bimbingan "${String(body.topic).trim()}"`);
    }
    await logActivity(req.user.id, 'catatan_baru', `${req.user.name} menambahkan catatan bimbingan "${String(body.topic).trim()}"`);

    res.status(200).json({ id, status: 'menunggu', attachment_url: attachmentUrl });
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    next(e);
  }
});

router.get('/attachments/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const fullPath = path.join(UPLOAD_DIR, safeName);
  if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'Lampiran tidak ditemukan.' });
  res.download(fullPath, safeName.replace(/^[0-9a-f-]{36}-/, ''));
});

router.get('/:id', async (req, res, next) => {
  try {
    const item = await queryOne(
      `SELECT sv.*, su.name AS student_name, st.nim AS student_nim, st.study_program, lu.name AS lecturer
       FROM supervisions sv
       JOIN students st ON st.id = sv.student_id
       JOIN users su ON su.id = st.user_id
       JOIN lecturers l ON l.id = sv.lecturer_id
       JOIN users lu ON lu.id = l.user_id
       WHERE sv.id = $1`,
      [req.params.id],
    );
    if (!item) return res.status(404).json({ error: 'Catatan bimbingan tidak ditemukan.' });

    if (req.user.role === 'mahasiswa' && item.student_id !== req.user.studentId) {
      return res.status(404).json({ error: 'Catatan bimbingan tidak ditemukan.' });
    }
    if (req.user.role === 'dosen') {
      const link = await getSupervisorLink(item.student_id, req.user.lecturerId);
      if (!link) return res.status(404).json({ error: 'Catatan bimbingan tidak ditemukan.' });
    }

    const comments = await query(
      `SELECT c.*, u.name AS author_name, u.role AS author_role
       FROM comments c
       JOIN users u ON u.id = c.author_id
       WHERE c.supervision_id = $1
       ORDER BY c.created_at ASC`,
      [item.id],
    );
    const revisions = await query(
      `SELECT r.*, lu.name AS lecturer_name
       FROM revisions r
       JOIN lecturers l ON l.id = r.lecturer_id
       JOIN users lu ON lu.id = l.user_id
       WHERE r.supervision_id = $1 OR (r.student_id = $2 AND r.given_at = $3)
       ORDER BY r.due_date ASC`,
      [item.id, item.student_id, item.date],
    );

    res.json({ ...item, comments, revisions });
  } catch (e) {
    next(e);
  }
});

router.post('/:id/comments', requireRole('dosen'), async (req, res, next) => {
  try {
    const item = await queryOne(
      `SELECT sv.*, st.user_id AS student_user_id
       FROM supervisions sv JOIN students st ON st.id = sv.student_id
       WHERE sv.id = $1`,
      [req.params.id],
    );
    if (!item) return res.status(404).json({ error: 'Catatan bimbingan tidak ditemukan.' });

    const link = await getSupervisorLink(item.student_id, req.user.lecturerId);
    if (!link) return res.status(403).json({ error: 'Anda bukan pembimbing mahasiswa ini.' });

    const bodyText = String(req.body?.body || '').trim();
    if (!bodyText) return res.status(400).json({ error: 'Komentar atau arahan wajib diisi.' });

    const nextStatus = ['menunggu', 'ditinjau', 'selesai'].includes(req.body?.status) ? req.body.status : 'ditinjau';
    const commentId = newId();
    await execute(
      'INSERT INTO comments (id, author_id, supervision_id, body) VALUES ($1, $2, $3, $4)',
      [commentId, req.user.id, item.id, bodyText],
    );
    await execute(
      'UPDATE supervisions SET lecturer_notes = $1, status = $2 WHERE id = $3',
      [bodyText, nextStatus, item.id],
    );

    await createNotification(item.student_user_id, `${req.user.name} memberi arahan pada bimbingan "${item.topic}"`);
    res.json({ id: commentId, body: bodyText, status: nextStatus });
  } catch (e) {
    next(e);
  }
});

export default router;
