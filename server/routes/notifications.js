import { Router } from 'express';
import { query, queryOne, execute } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const rows = await query(
      'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id],
    );
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    await execute('UPDATE notifications SET is_read = $1 WHERE user_id = $2', [true, req.user.id]);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const note = await queryOne('SELECT * FROM notifications WHERE id = $1 AND user_id = $2', [
      req.params.id,
      req.user.id,
    ]);
    if (!note) return res.status(404).json({ error: 'Notifikasi tidak ditemukan.' });
    await execute('UPDATE notifications SET is_read = $1 WHERE id = $2', [true, note.id]);
    res.json({ id: note.id, is_read: true });
  } catch (e) {
    next(e);
  }
});

export default router;
