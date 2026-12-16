import { query, queryOne } from '../db/index.js';

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Anda tidak memiliki akses ke sumber daya ini.' });
    }
    next();
  };
}

/** Cek apakah dosen adalah pembimbing (1 atau 2) dari mahasiswa tertentu. Mengembalikan baris student_supervisors atau null. */
export async function getSupervisorLink(studentId, lecturerId) {
  if (!studentId || !lecturerId) return null;
  return queryOne(
    'SELECT id, student_id, lecturer_id, role FROM student_supervisors WHERE student_id = $1 AND lecturer_id = $2',
    [studentId, lecturerId],
  );
}

/** Ambil daftar user_id semua pembimbing mahasiswa (untuk notifikasi). */
export async function getSupervisorUserIds(studentId) {
  const rows = await query(
    `SELECT u.id AS user_id, ss.role, l.id AS lecturer_id, u.name
     FROM student_supervisors ss
     JOIN lecturers l ON l.id = ss.lecturer_id
     JOIN users u ON u.id = l.user_id
     WHERE ss.student_id = $1
     ORDER BY ss.role ASC`,
    [studentId],
  );
  return rows;
}
