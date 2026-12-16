import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { getDbMode, initDb } from './db/index.js';
import { seedDatabase } from './db/seed.js';
import authRoutes from './routes/auth.js';
import supervisionsRoutes from './routes/supervisions.js';
import revisionsRoutes from './routes/revisions.js';
import documentsRoutes from './routes/documents.js';
import studentsRoutes from './routes/students.js';
import lecturersRoutes from './routes/lecturers.js';
import adminRoutes from './routes/admin.js';
import notificationsRoutes from './routes/notifications.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');

export async function createApp({ seedIfEmpty = true } = {}) {
  await initDb();
  if (seedIfEmpty) await seedDatabase();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, db: getDbMode() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/supervisions', supervisionsRoutes);
  app.use('/api/revisions', revisionsRoutes);
  app.use('/api/documents', documentsRoutes);
  app.use('/api/students', studentsRoutes);
  app.use('/api/lecturers', lecturersRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notifications', notificationsRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  if (process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    const message = status >= 500 ? 'Terjadi kesalahan pada server.' : err.message;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: message });
  });

  return app;
}

if (process.argv[1] && process.argv[1].endsWith('index.js')) {
  const port = Number(process.env.PORT || 3000);
  createApp()
    .then((app) => {
      app.listen(port, () => {
        console.log(`BimbinganLog API berjalan di http://localhost:${port} (db: ${getDbMode()})`);
      });
    })
    .catch((err) => {
      console.error('Gagal memulai server:', err);
      process.exit(1);
    });
}
