import { Router } from 'express';
import { query } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { q, status } = req.query;
    const where = [];
    const params = [];
    const push = (cond, val) => {
      params.push(val);
      where.push(cond.replace('?', `$${params.length}`));
    };

    if (status) push('l.account_status = ?', status);
    if (q) {
      const pattern = `%${String(q).trim()}%`;
      params.push(pattern);
      const p = `$${params.length}`;
      where.push(`(u.name ILIKE ${p} OR l.nidn ILIKE ${p} OR u.email ILIKE ${p})`);
    }

    const rows = await query(
      `SELECT l.*, u.name, u.email, u.photo_url,
        (SELECT COUNT(*) FROM student_supervisors ss WHERE ss.lecturer_id = l.id) AS student_count
       FROM lecturers l
       JOIN users u ON u.id = l.user_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY u.name ASC`,
      params,
    );

    res.json(rows.map((r) => ({ ...r, student_count: Number(r.student_count || 0) })));
  } catch (e) {
    next(e);
  }
});

export default router;
