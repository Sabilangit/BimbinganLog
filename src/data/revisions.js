// Ahmad Fauzi (s-1): 7 revisi → 4 selesai, 3 belum selesai (1 belum, 1 sedang, 1 menunggu pemeriksaan).
const mk = (id, student_id, title, description, chapter, given_at, due_date, status, priority, lecturer_id = 'l-1') =>
  ({ id, student_id, lecturer_id, supervision_id: null, title, description, chapter, given_at, due_date, status, priority });

export const revisions = [
  mk('r-1', 's-1', 'Persempit rumusan masalah', 'Rumusan masalah terlalu luas; fokuskan pada pencatatan bimbingan dan revisi.', 'Bab 1', '2026-09-22', '2026-10-01', 'selesai', 'tinggi'),
  mk('r-2', 's-1', 'Tambah jurnal pada tinjauan pustaka', 'Tambahkan minimal 5 jurnal terbitan 5 tahun terakhir.', 'Bab 2', '2026-10-20', '2026-10-30', 'selesai', 'sedang'),
  mk('r-3', 's-1', 'Perbaiki diagram alur penelitian', 'Perjelas tahapan penelitian dalam diagram alur.', 'Bab 3', '2026-11-03', '2026-11-12', 'selesai', 'sedang'),
  mk('r-4', 's-1', 'Lengkapi use case diagram', 'Tambahkan aktor Admin Prodi dan use case kelola akun.', 'Bab 3', '2026-11-17', '2026-11-26', 'selesai', 'rendah'),
  mk('r-5', 's-1', 'Lengkapi ERD relasi multi-pembimbing', 'Tambahkan entitas penugasan pembimbing (maks. 2 per mahasiswa).', 'Bab 3', '2026-11-17', '2026-12-18', 'menunggu_pemeriksaan', 'tinggi'),
  mk('r-6', 's-1', 'Perbaiki tampilan dashboard', 'Sesuaikan kontras warna dan susunan statistik dengan rancangan.', 'Bab 4', '2026-12-01', '2026-12-20', 'sedang_dikerjakan', 'sedang'),
  mk('r-7', 's-1', 'Tambahkan skenario pengujian', 'Susun tabel black-box testing untuk fitur utama.', 'Bab 4', '2026-12-14', '2026-12-28', 'belum_dikerjakan', 'tinggi'),
  mk('r-8', 's-2', 'Tambah confusion matrix', 'Sertakan confusion matrix hasil pengujian.', 'Bab 4', '2026-12-10', '2026-12-22', 'sedang_dikerjakan', 'sedang'),
  mk('r-9', 's-3', 'Revisi alur pemindaian QR', 'Tangani kasus QR kedaluwarsa.', 'Bab 3', '2026-12-05', '2026-12-12', 'belum_dikerjakan', 'tinggi', 'l-2'),
];
