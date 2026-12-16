import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { query, queryOne, execute } from '../db/index.js';
import { newId } from '../lib/crypto.js';
import { parseMultipartUpload, UPLOAD_DIR } from '../lib/upload.js';
import { validateDocumentReview } from '../lib/validate.js';
import { createNotification, logActivity, requireAuth } from '../middleware/auth.js';
import { getSupervisorLink, getSupervisorUserIds, requireRole } from '../middleware/roles.js';

const router = Router();
router.use(requireAuth);

async function attachComments(docs) {
  if (!docs.length) return docs;
  const ids = docs.map((d) => d.id);
  const placeholders = ids.map((_, i) => `$${i + 1}`).join(', ');
  const comments = await query(
    `SELECT c.*, u.name AS author_name, u.role AS author_role
     FROM comments c JOIN users u ON u.id = c.author_id
     WHERE c.document_id IN (${placeholders})
     ORDER BY c.created_at ASC`,
    ids,
  );
  const byDoc = new Map();
  for (const c of comments) {
    if (!byDoc.has(c.document_id)) byDoc.set(c.document_id, []);
    byDoc.get(c.document_id).push(c);
  }
  return docs.map((d) => ({ ...d, comments: byDoc.get(d.id) || [] }));
}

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
      push('d.student_id = ?', req.user.studentId);
    } else if (req.user.role === 'dosen') {
      push(
        'EXISTS (SELECT 1 FROM student_supervisors ss WHERE ss.student_id = d.student_id AND ss.lecturer_id = ?)',
        req.user.lecturerId,
      );
    }

    if (studentId && req.user.role !== 'mahasiswa') push('d.student_id = ?', studentId);
    if (status) push('d.review_status = ?', status);
    if (q) {
      const pattern = `%${String(q).trim()}%`;
      params.push(pattern);
      const p = `$${params.length}`;
      where.push(`(d.file_name ILIKE ${p} OR su.name ILIKE ${p})`);
    }

    let supSelect = '';
    if (req.user.role === 'dosen') {
      params.push(req.user.lecturerId);
      supSelect = `, (SELECT ss.role FROM student_supervisors ss WHERE ss.student_id = d.student_id AND ss.lecturer_id = $${params.length}) AS my_supervisor_role`;
    }

    const sql = `
      SELECT d.*, su.name AS student_name, st.nim AS student_nim, st.thesis_title${supSelect}
      FROM documents d
      JOIN students st ON st.id = d.student_id
      JOIN users su ON su.id = st.user_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY d.uploaded_at DESC, d.version DESC
    `;
    const docs = await query(sql, params);
    res.json(await attachComments(docs));
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const doc = await queryOne(
      `SELECT d.*, su.name AS student_name, st.nim AS student_nim, st.study_program, st.thesis_title
       FROM documents d
       JOIN students st ON st.id = d.student_id
       JOIN users su ON su.id = st.user_id
       WHERE d.id = $1`,
      [req.params.id],
    );
    if (!doc) return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });

    let myRole = null;
    if (req.user.role === 'mahasiswa' && doc.student_id !== req.user.studentId) {
      return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });
    }
    if (req.user.role === 'dosen') {
      const link = await getSupervisorLink(doc.student_id, req.user.lecturerId);
      if (!link) return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });
      myRole = link.role;
    }

    const [enriched] = await attachComments([doc]);
    const supervisors = await getSupervisorUserIds(doc.student_id);
    res.json({ ...enriched, my_supervisor_role: myRole, supervisors });
  } catch (e) {
    next(e);
  }
});

router.post('/', requireRole('mahasiswa'), async (req, res, next) => {
  try {
    const { file } = await parseMultipartUpload(req, { fieldName: 'file', required: true });
    const maxRow = await queryOne(
      'SELECT COALESCE(MAX(version), 0) AS max_ver FROM documents WHERE student_id = $1',
      [req.user.studentId],
    );
    const nextVersion = Number(maxRow?.max_ver || 0) + 1;
    const id = newId();
    const fileUrl = `/api/documents/${id}/download?stored=${encodeURIComponent(file.storedName)}`;

    await execute(
      `INSERT INTO documents (id, student_id, file_name, file_url, version, review_status)
       VALUES ($1, $2, $3, $4, $5, 'menunggu')`,
      [id, req.user.studentId, file.originalName, fileUrl, nextVersion],
    );
    await execute("UPDATE students SET thesis_status = 'menunggu_pemeriksaan' WHERE id = $1", [req.user.studentId]);

    const supervisors = await getSupervisorUserIds(req.user.studentId);
    for (const s of supervisors) {
      await createNotification(s.user_id, `${req.user.name} mengunggah dokumen versi ${nextVersion}`);
    }
    await logActivity(req.user.id, 'upload_dokumen', `${req.user.name} mengunggah ${file.originalName}`);

    res.status(200).json({
      id,
      file_name: file.originalName,
      file_url: fileUrl,
      version: nextVersion,
      reviewStatus: 'menunggu',
      review_status: 'menunggu',
    });
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    next(e);
  }
});

router.get('/:id/download', async (req, res, next) => {
  try {
    const doc = await queryOne('SELECT * FROM documents WHERE id = $1', [req.params.id]);
    if (!doc) return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });

    if (req.user.role === 'mahasiswa' && doc.student_id !== req.user.studentId) {
      return res.status(403).json({ error: 'Anda tidak berhak mengunduh dokumen ini.' });
    }
    if (req.user.role === 'dosen') {
      const link = await getSupervisorLink(doc.student_id, req.user.lecturerId);
      if (!link) return res.status(403).json({ error: 'Anda bukan pembimbing mahasiswa ini.' });
    }

    const qIndex = doc.file_url.indexOf('stored=');
    if (qIndex !== -1) {
      const stored = decodeURIComponent(doc.file_url.slice(qIndex + 7));
      const fullPath = path.join(UPLOAD_DIR, path.basename(stored));
      if (fs.existsSync(fullPath)) {
        return res.download(fullPath, doc.file_name);
      }
    }

    // Fallback ringkas untuk file contoh bawaan seed
    const content = `BimbinganLog - Pratinjau Dokumen Skripsi\nNama File: ${doc.file_name}\nVersi: v${doc.version}\nStatus: ${doc.review_status}\nCatatan: ${doc.lecturer_note || '-'}\n`;
    res.setHeader('Content-Disposition', `attachment; filename="${doc.file_name}"`);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.send(Buffer.from(content, 'utf8'));
  } catch (e) {
    next(e);
  }
});

router.post('/:id/comments', requireRole('dosen'), async (req, res, next) => {
  try {
    const doc = await queryOne(
      'SELECT d.*, st.user_id AS student_user_id FROM documents d JOIN students st ON st.id = d.student_id WHERE d.id = $1',
      [req.params.id],
    );
    if (!doc) return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });

    const link = await getSupervisorLink(doc.student_id, req.user.lecturerId);
    if (!link) return res.status(403).json({ error: 'Anda bukan dosen pembimbing mahasiswa ini.' });

    const commentText = String(req.body?.comment || req.body?.body || '').trim();
    if (!commentText) return res.status(400).json({ error: 'Komentar wajib diisi.' });

    const id = newId();
    await execute(
      'INSERT INTO comments (id, author_id, document_id, body) VALUES ($1, $2, $3, $4)',
      [id, req.user.id, doc.id, commentText],
    );
    await createNotification(doc.student_user_id, `${req.user.name} memberi komentar pada dokumen ${doc.file_name}`);

    res.json({ id, body: commentText, author_name: req.user.name });
  } catch (e) {
    next(e);
  }
});

router.post('/:id/review', requireRole('dosen'), async (req, res, next) => {
  try {
    const err = validateDocumentReview(req.body);
    if (err) return res.status(400).json({ error: err });

    const doc = await queryOne(
      `SELECT d.*, st.user_id AS student_user_id, st.progress AS student_progress, u.name AS student_name
       FROM documents d
       JOIN students st ON st.id = d.student_id
       JOIN users u ON u.id = st.user_id
       WHERE d.id = $1`,
      [req.params.id],
    );
    if (!doc) return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });

    const link = await getSupervisorLink(doc.student_id, req.user.lecturerId);
    if (!link) return res.status(403).json({ error: 'Anda bukan dosen pembimbing mahasiswa ini.' });
    if (link.role !== 'pembimbing_1') {
      return res.status(403).json({
        error: 'Status final dokumen hanya dapat ditentukan oleh Pembimbing 1. Pembimbing 2 dapat memberikan komentar.',
      });
    }

    const decision = String(req.body.decision).trim();
    const comment = String(req.body.comment).trim();

    await execute(
      'UPDATE documents SET review_status = $1, lecturer_note = $2 WHERE id = $3',
      [decision, comment, doc.id],
    );
    await execute(
      'INSERT INTO comments (id, author_id, document_id, body) VALUES ($1, $2, $3, $4)',
      [newId(), req.user.id, doc.id, comment],
    );

    const nextThesisStatus = decision === 'disetujui' ? 'disetujui' : 'revisi';
    const nextProgress = decision === 'disetujui'
      ? Math.min(100, Number(doc.student_progress || 0) + 10)
      : Number(doc.student_progress || 0);
    await execute(
      'UPDATE students SET thesis_status = $1, progress = $2 WHERE id = $3',
      [nextThesisStatus, nextProgress, doc.student_id],
    );

    const statusMsg = decision === 'disetujui' ? 'telah disetujui' : 'memerlukan revisi';
    await createNotification(doc.student_user_id, `Dokumen versi ${doc.version} ${statusMsg} oleh ${req.user.name}`);
    await logActivity(
      req.user.id,
      decision === 'disetujui' ? 'setujui_dokumen' : 'tambah_revisi',
      `${req.user.name} ${decision === 'disetujui' ? 'menyetujui' : 'meminta revisi'} dokumen ${doc.student_name} (v${doc.version})`,
    );

    res.json({ id: doc.id, review_status: decision, lecturer_note: comment });
  } catch (e) {
    next(e);
  }
});

export default router;
