import { initDb, queryOne, execute, closeDb } from './index.js';
import { hashPassword } from '../lib/crypto.js';

// UUID deterministik agar idempoten saat seed ulang maupun pengujian API.
export const IDS = {
  users: {
    mhs1: '10000000-0000-4000-8000-000000000001',
    mhs2: '10000000-0000-4000-8000-000000000002',
    mhs3: '10000000-0000-4000-8000-000000000003',
    mhs4: '10000000-0000-4000-8000-000000000004',
    mhs5: '10000000-0000-4000-8000-000000000005',
    dsn1: '10000000-0000-4000-8000-000000000101',
    dsn2: '10000000-0000-4000-8000-000000000102',
    dsn3: '10000000-0000-4000-8000-000000000103',
    adm1: '10000000-0000-4000-8000-000000000201',
  },
  students: {
    s1: '20000000-0000-4000-8000-000000000001',
    s2: '20000000-0000-4000-8000-000000000002',
    s3: '20000000-0000-4000-8000-000000000003',
    s4: '20000000-0000-4000-8000-000000000004',
    s5: '20000000-0000-4000-8000-000000000005',
  },
  lecturers: {
    l1: '30000000-0000-4000-8000-000000000001',
    l2: '30000000-0000-4000-8000-000000000002',
    l3: '30000000-0000-4000-8000-000000000003',
  },
};

const uuid = (prefix, n) => `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`;

export async function seedDatabase({ force = false } = {}) {
  await initDb();
  const existing = await queryOne('SELECT id FROM users LIMIT 1');
  if (existing && !force) return { seeded: false };

  if (force) {
    for (const t of ['activity_logs', 'notifications', 'comments', 'documents', 'revisions', 'supervisions', 'student_supervisors', 'students', 'lecturers', 'users']) {
      await execute(`DELETE FROM ${t}`);
    }
  }

  const pw = hashPassword('password123');
  const U = IDS.users;
  const S = IDS.students;
  const L = IDS.lecturers;

  const users = [
    [U.mhs1, 'Ahmad Fauzi', 'ahmad.fauzi@kampus.ac.id', pw, 'mahasiswa'],
    [U.mhs2, 'Siti Rahmawati', 'siti.rahmawati@kampus.ac.id', pw, 'mahasiswa'],
    [U.mhs3, 'Budi Santoso', 'budi.santoso@kampus.ac.id', pw, 'mahasiswa'],
    [U.mhs4, 'Dewi Lestari', 'dewi.lestari@kampus.ac.id', pw, 'mahasiswa'],
    [U.mhs5, 'Rizal Pratama', 'rizal.pratama@kampus.ac.id', pw, 'mahasiswa'],
    [U.dsn1, 'Dr. Muhammad Rizki, M.Pd.', 'm.rizki@kampus.ac.id', pw, 'dosen'],
    [U.dsn2, 'Dr. Ratna Wulandari, M.Kom.', 'ratna.w@kampus.ac.id', pw, 'dosen'],
    [U.dsn3, 'Ir. Hendra Gunawan, M.T.', 'hendra.g@kampus.ac.id', pw, 'dosen'],
    [U.adm1, 'Admin Prodi TI', 'admin.ti@kampus.ac.id', pw, 'admin'],
  ];
  for (const row of users) {
    await execute(
      'INSERT INTO users (id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING',
      row,
    );
  }

  const PRODI = 'Teknologi Informasi';
  const students = [
    [S.s1, U.mhs1, '2201010101', PRODI, 'Sistem Informasi Monitoring Bimbingan Skripsi', 65, 'aktif'],
    [S.s2, U.mhs2, '2201010102', PRODI, 'Implementasi Chatbot Layanan Akademik Berbasis NLP', 82, 'menunggu_pemeriksaan'],
    [S.s3, U.mhs3, '2201010103', PRODI, 'Rancang Bangun Aplikasi Presensi Mahasiswa Berbasis QR Code', 40, 'revisi'],
    [S.s4, U.mhs4, '2201010104', PRODI, 'Analisis Sentimen Ulasan Aplikasi Kampus dengan Naive Bayes', 90, 'disetujui'],
    [S.s5, U.mhs5, '2201010105', PRODI, null, 0, 'belum_aktif'],
  ];
  for (const row of students) {
    await execute(
      'INSERT INTO students (id, user_id, nim, study_program, thesis_title, progress, thesis_status) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING',
      row,
    );
  }

  const lecturers = [
    [L.l1, U.dsn1, '0410058801', 'aktif'],
    [L.l2, U.dsn2, '0415098502', 'aktif'],
    [L.l3, U.dsn3, '0420037703', 'nonaktif'],
  ];
  for (const row of lecturers) {
    await execute(
      'INSERT INTO lecturers (id, user_id, nidn, account_status) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING',
      row,
    );
  }

  // Siti (s-2) memiliki 2 pembimbing: Pembimbing 1 & Pembimbing 2
  const supervisors = [
    [uuid('40000000', 1), S.s1, L.l1, 'pembimbing_1'],
    [uuid('40000000', 2), S.s2, L.l1, 'pembimbing_1'],
    [uuid('40000000', 3), S.s2, L.l2, 'pembimbing_2'],
    [uuid('40000000', 4), S.s3, L.l2, 'pembimbing_1'],
    [uuid('40000000', 5), S.s4, L.l1, 'pembimbing_1'],
  ];
  for (const row of supervisors) {
    await execute(
      'INSERT INTO student_supervisors (id, student_id, lecturer_id, role) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING',
      row,
    );
  }

  const supervisions = [
    [uuid('50000000', 1), S.s1, L.l1, '2026-09-08', 'Konsultasi Umum', 'Penentuan topik dan judul skripsi', 'Mendiskusikan tiga alternatif topik; dipilih sistem monitoring bimbingan.', 'Judul disetujui. Lanjutkan penyusunan latar belakang.', 'selesai'],
    [uuid('50000000', 2), S.s1, L.l1, '2026-09-22', 'Bab 1', 'Latar belakang dan rumusan masalah', 'Menyusun latar belakang, rumusan masalah, dan tujuan penelitian.', 'Rumusan masalah masih terlalu luas, persempit.', 'selesai'],
    [uuid('50000000', 3), S.s1, L.l1, '2026-10-06', 'Bab 1', 'Revisi Bab 1', 'Memperbaiki rumusan masalah dan batasan masalah.', 'Bab 1 disetujui. Mulai Bab 2.', 'selesai'],
    [uuid('50000000', 4), S.s1, L.l1, '2026-10-20', 'Bab 2', 'Tinjauan pustaka', 'Membahas teori sistem informasi, metode Waterfall, dan penelitian terdahulu.', 'Tambahkan minimal 5 jurnal 5 tahun terakhir.', 'selesai'],
    [uuid('50000000', 5), S.s1, L.l1, '2026-11-03', 'Bab 3', 'Metodologi penelitian', 'Mendiskusikan metode pengembangan, perancangan UML, dan teknik pengumpulan data.', 'Perjelas tahapan penelitian dalam diagram alur.', 'selesai'],
    [uuid('50000000', 6), S.s1, L.l1, '2026-11-17', 'Bab 3', 'Perancangan sistem', 'Use case, activity diagram, dan rancangan basis data.', 'ERD perlu dilengkapi relasi multi-pembimbing.', 'selesai'],
    [uuid('50000000', 7), S.s1, L.l1, '2026-12-01', 'Bab 4', 'Implementasi awal', 'Demo prototype halaman login dan dashboard.', 'Fokus pada alur pencatatan bimbingan terlebih dahulu.', 'ditinjau'],
    [uuid('50000000', 8), S.s1, L.l1, '2026-12-14', 'Bab 4', 'Hasil implementasi fitur revisi', 'Menyajikan fitur revisi dan status pengerjaannya.', null, 'menunggu'],
    [uuid('50000000', 9), S.s2, L.l1, '2026-12-10', 'Bab 4', 'Pengujian akurasi chatbot', 'Hasil pengujian intent classification.', 'Tambahkan confusion matrix.', 'ditinjau'],
    [uuid('50000000', 10), S.s3, L.l2, '2026-12-05', 'Bab 3', 'Perancangan antarmuka presensi', 'Wireframe aplikasi presensi QR.', 'Revisi alur pemindaian QR.', 'selesai'],
    [uuid('50000000', 11), S.s4, L.l1, '2026-12-12', 'Bab 5', 'Kesimpulan dan saran', 'Penyusunan kesimpulan.', 'Sudah baik, siap sidang.', 'selesai'],
  ];
  for (const row of supervisions) {
    await execute(
      'INSERT INTO supervisions (id, student_id, lecturer_id, date, type, topic, discussion, lecturer_notes, status, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $4) ON CONFLICT (id) DO NOTHING',
      row,
    );
  }

  const revisions = [
    [uuid('60000000', 1), S.s1, L.l1, uuid('50000000', 2), 'Persempit rumusan masalah', 'Rumusan masalah terlalu luas; fokuskan pada pencatatan bimbingan dan revisi.', 'Bab 1', '2026-09-22', '2026-10-01', 'selesai', 'tinggi'],
    [uuid('60000000', 2), S.s1, L.l1, uuid('50000000', 4), 'Tambah jurnal pada tinjauan pustaka', 'Tambahkan minimal 5 jurnal terbitan 5 tahun terakhir.', 'Bab 2', '2026-10-20', '2026-10-30', 'selesai', 'sedang'],
    [uuid('60000000', 3), S.s1, L.l1, uuid('50000000', 5), 'Perbaiki diagram alur penelitian', 'Perjelas tahapan penelitian dalam diagram alur.', 'Bab 3', '2026-11-03', '2026-11-12', 'selesai', 'sedang'],
    [uuid('60000000', 4), S.s1, L.l1, uuid('50000000', 6), 'Lengkapi use case diagram', 'Tambahkan aktor Admin Prodi dan use case kelola akun.', 'Bab 3', '2026-11-17', '2026-11-26', 'selesai', 'rendah'],
    [uuid('60000000', 5), S.s1, L.l1, uuid('50000000', 6), 'Lengkapi ERD relasi multi-pembimbing', 'Tambahkan entitas penugasan pembimbing (maks. 2 per mahasiswa).', 'Bab 3', '2026-11-17', '2026-12-18', 'menunggu_pemeriksaan', 'tinggi'],
    [uuid('60000000', 6), S.s1, L.l1, uuid('50000000', 7), 'Perbaiki tampilan dashboard', 'Sesuaikan kontras warna dan susunan statistik dengan rancangan.', 'Bab 4', '2026-12-01', '2026-12-20', 'sedang_dikerjakan', 'sedang'],
    [uuid('60000000', 7), S.s1, L.l1, uuid('50000000', 8), 'Tambahkan skenario pengujian', 'Susun tabel black-box testing untuk fitur utama.', 'Bab 4', '2026-12-14', '2026-12-28', 'belum_dikerjakan', 'tinggi'],
    [uuid('60000000', 8), S.s2, L.l1, uuid('50000000', 9), 'Tambah confusion matrix', 'Sertakan confusion matrix hasil pengujian.', 'Bab 4', '2026-12-10', '2026-12-22', 'sedang_dikerjakan', 'sedang'],
    [uuid('60000000', 9), S.s3, L.l2, uuid('50000000', 10), 'Revisi alur pemindaian QR', 'Tangani kasus QR kedaluwarsa.', 'Bab 3', '2026-12-05', '2026-12-12', 'belum_dikerjakan', 'tinggi'],
  ];
  for (const row of revisions) {
    await execute(
      'INSERT INTO revisions (id, student_id, lecturer_id, supervision_id, title, description, chapter, given_at, due_date, status, priority) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) ON CONFLICT (id) DO NOTHING',
      row,
    );
  }

  const documents = [
    [uuid('70000000', 1), S.s1, 'Skripsi_AhmadFauzi_Bab1-3_v1.pdf', '/api/documents/70000000-0000-4000-8000-000000000001/download', 1, '2026-11-05T10:00:00Z', 'perlu_revisi', 'Diagram alur penelitian belum jelas.'],
    [uuid('70000000', 2), S.s1, 'Skripsi_AhmadFauzi_Bab1-3_v2.pdf', '/api/documents/70000000-0000-4000-8000-000000000002/download', 2, '2026-11-24T10:00:00Z', 'disetujui', 'Bab 1–3 sudah sesuai. Lanjut Bab 4.'],
    [uuid('70000000', 3), S.s1, 'Skripsi_AhmadFauzi_Bab1-4_v3.pdf', '/api/documents/70000000-0000-4000-8000-000000000003/download', 3, '2026-12-14T15:20:00Z', 'menunggu', null],
    [uuid('70000000', 4), S.s2, 'Skripsi_SitiRahmawati_Bab1-4.docx', '/api/documents/70000000-0000-4000-8000-000000000004/download', 1, '2026-12-11T10:00:00Z', 'menunggu', null],
    [uuid('70000000', 5), S.s3, 'Skripsi_BudiSantoso_Bab1-3.pdf', '/api/documents/70000000-0000-4000-8000-000000000005/download', 1, '2026-12-06T10:00:00Z', 'perlu_revisi', 'Perbaiki alur pemindaian QR.'],
    [uuid('70000000', 6), S.s4, 'Skripsi_DewiLestari_Lengkap.pdf', '/api/documents/70000000-0000-4000-8000-000000000006/download', 4, '2026-12-12T10:00:00Z', 'disetujui', 'Siap sidang.'],
  ];
  for (const row of documents) {
    await execute(
      'INSERT INTO documents (id, student_id, file_name, file_url, version, uploaded_at, review_status, lecturer_note) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (id) DO NOTHING',
      row,
    );
  }

  const comments = [
    [uuid('80000000', 1), U.dsn1, uuid('50000000', 6), null, 'ERD perlu dilengkapi relasi multi-pembimbing.', '2026-11-17T10:00:00Z'],
    [uuid('80000000', 2), U.dsn1, null, uuid('70000000', 2), 'Bab 1–3 sudah sesuai. Lanjut Bab 4.', '2026-11-26T09:30:00Z'],
    [uuid('80000000', 3), U.dsn2, uuid('50000000', 9), null, 'Pertimbangkan juga metrik F1-score.', '2026-12-11T14:00:00Z'],
  ];
  for (const row of comments) {
    await execute(
      'INSERT INTO comments (id, author_id, supervision_id, document_id, body, created_at) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING',
      row,
    );
  }

  const notifications = [
    [uuid('90000000', 1), U.mhs1, 'Dr. Muhammad Rizki menambahkan revisi: Tambahkan skenario pengujian', false, '2026-12-14T16:00:00Z'],
    [uuid('90000000', 2), U.mhs1, 'Tenggat revisi "Lengkapi ERD relasi multi-pembimbing" 2 hari lagi', false, '2026-12-16T07:00:00Z'],
    [uuid('90000000', 3), U.mhs1, 'Dokumen versi 2 telah disetujui', true, '2026-11-26T09:30:00Z'],
    [uuid('90000000', 4), U.dsn1, 'Ahmad Fauzi mengunggah dokumen versi 3', false, '2026-12-14T15:20:00Z'],
    [uuid('90000000', 5), U.dsn1, 'Siti Rahmawati menambahkan catatan bimbingan baru', false, '2026-12-10T11:00:00Z'],
    [uuid('90000000', 6), U.adm1, 'Mahasiswa baru Rizal Pratama belum memiliki dosen pembimbing', false, '2026-12-15T08:00:00Z'],
  ];
  for (const row of notifications) {
    await execute(
      'INSERT INTO notifications (id, user_id, message, is_read, created_at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING',
      row,
    );
  }

  const activities = [
    [uuid('a0000000', 1), U.mhs1, 'upload_dokumen', 'Ahmad Fauzi mengunggah Skripsi_AhmadFauzi_Bab1-4_v3.pdf', '2026-12-14T15:20:00Z'],
    [uuid('a0000000', 2), U.dsn1, 'tambah_revisi', 'Dr. Muhammad Rizki menambah revisi "Tambahkan skenario pengujian" untuk Ahmad Fauzi', '2026-12-14T16:00:00Z'],
    [uuid('a0000000', 3), U.mhs1, 'catatan_baru', 'Ahmad Fauzi menambahkan catatan bimbingan "Hasil implementasi fitur revisi"', '2026-12-14T13:00:00Z'],
    [uuid('a0000000', 4), U.mhs1, 'ubah_status_revisi', 'Ahmad Fauzi mengubah status "Perbaiki tampilan dashboard" menjadi Sedang Dikerjakan', '2026-12-13T09:10:00Z'],
    [uuid('a0000000', 5), U.dsn1, 'setujui_dokumen', 'Dr. Muhammad Rizki menyetujui dokumen Dewi Lestari (v4)', '2026-12-12T17:00:00Z'],
    [uuid('a0000000', 6), U.mhs2, 'catatan_baru', 'Siti Rahmawati menambahkan catatan bimbingan "Pengujian akurasi chatbot"', '2026-12-10T10:30:00Z'],
    [uuid('a0000000', 7), U.dsn1, 'login', 'Dr. Muhammad Rizki masuk ke sistem', '2026-12-14T08:02:00Z'],
    [uuid('a0000000', 8), U.mhs1, 'login', 'Ahmad Fauzi masuk ke sistem', '2026-12-14T07:45:00Z'],
  ];
  for (const row of activities) {
    await execute(
      'INSERT INTO activity_logs (id, user_id, action, detail, created_at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING',
      row,
    );
  }

  return { seeded: true };
}

// Jalankan langsung lewat `node server/db/seed.js`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const force = process.argv.includes('--force');
  seedDatabase({ force })
    .then((res) => {
      console.log(res.seeded ? 'Seed database berhasil.' : 'Database sudah berisi data (pakai --force untuk reset).');
      return closeDb();
    })
    .catch((err) => {
      console.error('Seed gagal:', err);
      process.exitCode = 1;
    });
}
