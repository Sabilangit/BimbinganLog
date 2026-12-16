import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getFirestore, setDoc } from 'firebase/firestore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const raw of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!(k in process.env)) process.env[k] = v;
  }
}

loadEnv();

const config = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

if (!config.apiKey || !config.projectId) {
  console.error('Error: VITE_FIREBASE_API_KEY dan VITE_FIREBASE_PROJECT_ID wajib diisi di .env');
  process.exit(1);
}

const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);
const DEFAULT_PASSWORD = 'password123';

async function ensureAuthUser(email) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, DEFAULT_PASSWORD);
    return cred.user.uid;
  } catch (e) {
    if (String(e?.code).includes('email-already-in-use')) {
      const cred = await signInWithEmailAndPassword(auth, email, DEFAULT_PASSWORD);
      return cred.user.uid;
    }
    throw e;
  }
}

async function main() {
  console.log(`Menghubungkan ke Firebase project: ${config.projectId}...`);

  const accounts = [
    { key: 'mhs1', name: 'Ahmad Fauzi', email: 'ahmad.fauzi@kampus.ac.id', role: 'mahasiswa', studentId: 's-1', nim: '2201010101' },
    { key: 'mhs2', name: 'Siti Rahmawati', email: 'siti.rahmawati@kampus.ac.id', role: 'mahasiswa', studentId: 's-2', nim: '2201010102' },
    { key: 'mhs3', name: 'Budi Santoso', email: 'budi.santoso@kampus.ac.id', role: 'mahasiswa', studentId: 's-3', nim: '2201010103' },
    { key: 'mhs4', name: 'Dewi Lestari', email: 'dewi.lestari@kampus.ac.id', role: 'mahasiswa', studentId: 's-4', nim: '2201010104' },
    { key: 'mhs5', name: 'Rizal Pratama', email: 'rizal.pratama@kampus.ac.id', role: 'mahasiswa', studentId: 's-5', nim: '2201010105' },
    { key: 'dsn1', name: 'Dr. Muhammad Rizki, M.Pd.', email: 'm.rizki@kampus.ac.id', role: 'dosen', lecturerId: 'l-1', nidn: '0410058801' },
    { key: 'dsn2', name: 'Dr. Ratna Wulandari, M.Kom.', email: 'ratna.w@kampus.ac.id', role: 'dosen', lecturerId: 'l-2', nidn: '0415098502' },
    { key: 'dsn3', name: 'Ir. Hendra Gunawan, M.T.', email: 'hendra.g@kampus.ac.id', role: 'dosen', lecturerId: 'l-3', nidn: '0420037703' },
    { key: 'adm1', name: 'Admin Prodi TI', email: 'admin.ti@kampus.ac.id', role: 'admin' },
  ];

  const uids = {};
  for (const acc of accounts) {
    uids[acc.key] = await ensureAuthUser(acc.email);
  }

  // Masuk sebagai admin utama agar memenuhi firestore.rules saat menulis seluruh koleksi
  await signInWithEmailAndPassword(auth, 'admin.ti@kampus.ac.id', DEFAULT_PASSWORD);

  for (const acc of accounts) {
    await setDoc(doc(db, 'users', uids[acc.key]), {
      name: acc.name,
      email: acc.email,
      role: acc.role,
      ...(acc.studentId ? { student_id: acc.studentId } : {}),
      ...(acc.lecturerId ? { lecturer_id: acc.lecturerId } : {}),
      photo_url: null,
      created_at: '2026-09-01T08:00:00Z',
    });
    if (acc.nim) await setDoc(doc(db, 'login_lookup', acc.nim), { email: acc.email, role: 'mahasiswa' });
    if (acc.nidn) await setDoc(doc(db, 'login_lookup', acc.nidn), { email: acc.email, role: 'dosen' });
  }

  const PRODI = 'Teknologi Informasi';
  const students = [
    ['s-1', uids.mhs1, '2201010101', PRODI, 'Sistem Informasi Monitoring Bimbingan Skripsi', 65, 'aktif'],
    ['s-2', uids.mhs2, '2201010102', PRODI, 'Implementasi Chatbot Layanan Akademik Berbasis NLP', 82, 'menunggu_pemeriksaan'],
    ['s-3', uids.mhs3, '2201010103', PRODI, 'Rancang Bangun Aplikasi Presensi Mahasiswa Berbasis QR Code', 40, 'revisi'],
    ['s-4', uids.mhs4, '2201010104', PRODI, 'Analisis Sentimen Ulasan Aplikasi Kampus dengan Naive Bayes', 90, 'disetujui'],
    ['s-5', uids.mhs5, '2201010105', PRODI, null, 0, 'belum_aktif'],
  ];
  for (const [id, user_id, nim, study_program, thesis_title, progress, thesis_status] of students) {
    await setDoc(doc(db, 'students', id), { user_id, nim, study_program, thesis_title, progress, thesis_status, created_at: '2026-09-01T08:00:00Z' });
  }

  const lecturers = [
    ['l-1', uids.dsn1, '0410058801', 'aktif'],
    ['l-2', uids.dsn2, '0415098502', 'aktif'],
    ['l-3', uids.dsn3, '0420037703', 'nonaktif'],
  ];
  for (const [id, user_id, nidn, account_status] of lecturers) {
    await setDoc(doc(db, 'lecturers', id), { user_id, nidn, account_status, created_at: '2026-09-01T08:00:00Z' });
  }

  const supLinks = [
    ['s-1', 'l-1', 'pembimbing_1'],
    ['s-2', 'l-1', 'pembimbing_1'],
    ['s-2', 'l-2', 'pembimbing_2'],
    ['s-3', 'l-2', 'pembimbing_1'],
    ['s-4', 'l-1', 'pembimbing_1'],
  ];
  for (const [student_id, lecturer_id, role] of supLinks) {
    await setDoc(doc(db, 'student_supervisors', `${student_id}_${lecturer_id}`), {
      student_id,
      lecturer_id,
      role,
      assigned_at: '2026-09-01T08:00:00Z',
    });
  }

  const supervisions = [
    ['sv-1', 's-1', 'l-1', '2026-09-08', 'Konsultasi Umum', 'Penentuan topik dan judul skripsi', 'Mendiskusikan tiga alternatif topik; dipilih sistem monitoring bimbingan.', 'Judul disetujui. Lanjutkan penyusunan latar belakang.', 'selesai'],
    ['sv-2', 's-1', 'l-1', '2026-09-22', 'Bab 1', 'Latar belakang dan rumusan masalah', 'Menyusun latar belakang, rumusan masalah, dan tujuan penelitian.', 'Rumusan masalah masih terlalu luas, persempit.', 'selesai'],
    ['sv-3', 's-1', 'l-1', '2026-10-06', 'Bab 1', 'Revisi Bab 1', 'Memperbaiki rumusan masalah dan batasan masalah.', 'Bab 1 disetujui. Mulai Bab 2.', 'selesai'],
    ['sv-4', 's-1', 'l-1', '2026-10-20', 'Bab 2', 'Tinjauan pustaka', 'Membahas teori sistem informasi, metode Waterfall, dan penelitian terdahulu.', 'Tambahkan minimal 5 jurnal 5 tahun terakhir.', 'selesai'],
    ['sv-5', 's-1', 'l-1', '2026-11-03', 'Bab 3', 'Metodologi penelitian', 'Mendiskusikan metode pengembangan, perancangan UML, dan teknik pengumpulan data.', 'Perjelas tahapan penelitian dalam diagram alur.', 'selesai'],
    ['sv-6', 's-1', 'l-1', '2026-11-17', 'Bab 3', 'Perancangan sistem', 'Use case, activity diagram, dan rancangan basis data.', 'ERD perlu dilengkapi relasi multi-pembimbing.', 'selesai'],
    ['sv-7', 's-1', 'l-1', '2026-12-01', 'Bab 4', 'Implementasi awal', 'Demo prototype halaman login dan dashboard.', 'Fokus pada alur pencatatan bimbingan terlebih dahulu.', 'ditinjau'],
    ['sv-8', 's-1', 'l-1', '2026-12-14', 'Bab 4', 'Hasil implementasi fitur revisi', 'Menyajikan fitur revisi dan status pengerjaannya.', null, 'menunggu'],
    ['sv-9', 's-2', 'l-1', '2026-12-10', 'Bab 4', 'Pengujian akurasi chatbot', 'Hasil pengujian intent classification.', 'Tambahkan confusion matrix.', 'ditinjau'],
    ['sv-10', 's-3', 'l-2', '2026-12-05', 'Bab 3', 'Perancangan antarmuka presensi', 'Wireframe aplikasi presensi QR.', 'Revisi alur pemindaian QR.', 'selesai'],
    ['sv-11', 's-4', 'l-1', '2026-12-12', 'Bab 5', 'Kesimpulan dan saran', 'Penyusunan kesimpulan.', 'Sudah baik, siap sidang.', 'selesai'],
  ];
  for (const [id, student_id, lecturer_id, date, type, topic, discussion, lecturer_notes, status] of supervisions) {
    await setDoc(doc(db, 'supervisions', id), {
      student_id,
      lecturer_id,
      date,
      type,
      topic,
      discussion,
      lecturer_notes,
      status,
      attachment_url: null,
      created_at: `${date}T09:00:00Z`,
    });
  }

  const revisions = [
    ['r-1', 's-1', 'l-1', 'sv-2', 'Persempit rumusan masalah', 'Rumusan masalah terlalu luas; fokuskan pada pencatatan bimbingan dan revisi.', 'Bab 1', '2026-09-22', '2026-10-01', 'selesai', 'tinggi'],
    ['r-2', 's-1', 'l-1', 'sv-4', 'Tambah jurnal pada tinjauan pustaka', 'Tambahkan minimal 5 jurnal terbitan 5 tahun terakhir.', 'Bab 2', '2026-10-20', '2026-10-30', 'selesai', 'sedang'],
    ['r-3', 's-1', 'l-1', 'sv-5', 'Perbaiki diagram alur penelitian', 'Perjelas tahapan penelitian dalam diagram alur.', 'Bab 3', '2026-11-03', '2026-11-12', 'selesai', 'sedang'],
    ['r-4', 's-1', 'l-1', 'sv-6', 'Lengkapi use case diagram', 'Tambahkan aktor Admin Prodi dan use case kelola akun.', 'Bab 3', '2026-11-17', '2026-11-26', 'selesai', 'rendah'],
    ['r-5', 's-1', 'l-1', 'sv-6', 'Lengkapi ERD relasi multi-pembimbing', 'Tambahkan entitas penugasan pembimbing (maks. 2 per mahasiswa).', 'Bab 3', '2026-11-17', '2026-12-18', 'menunggu_pemeriksaan', 'tinggi'],
    ['r-6', 's-1', 'l-1', 'sv-7', 'Perbaiki tampilan dashboard', 'Sesuaikan kontras warna dan susunan statistik dengan rancangan.', 'Bab 4', '2026-12-01', '2026-12-20', 'sedang_dikerjakan', 'sedang'],
    ['r-7', 's-1', 'l-1', 'sv-8', 'Tambahkan skenario pengujian', 'Susun tabel black-box testing untuk fitur utama.', 'Bab 4', '2026-12-14', '2026-12-28', 'belum_dikerjakan', 'tinggi'],
    ['r-8', 's-2', 'l-1', 'sv-9', 'Tambah confusion matrix', 'Sertakan confusion matrix hasil pengujian.', 'Bab 4', '2026-12-10', '2026-12-22', 'sedang_dikerjakan', 'sedang'],
    ['r-9', 's-3', 'l-2', 'sv-10', 'Revisi alur pemindaian QR', 'Tangani kasus QR kedaluwarsa.', 'Bab 3', '2026-12-05', '2026-12-12', 'belum_dikerjakan', 'tinggi'],
  ];
  for (const [id, student_id, lecturer_id, supervision_id, title, description, chapter, given_at, due_date, status, priority] of revisions) {
    await setDoc(doc(db, 'revisions', id), {
      student_id,
      lecturer_id,
      supervision_id,
      title,
      description,
      chapter,
      given_at,
      due_date,
      status,
      priority,
    });
  }

  const documents = [
    ['d-1', 's-1', 'Skripsi_AhmadFauzi_Bab1-3_v1.pdf', 1, '2026-11-05T10:00:00Z', 'perlu_revisi', 'Diagram alur penelitian belum jelas.'],
    ['d-2', 's-1', 'Skripsi_AhmadFauzi_Bab1-3_v2.pdf', 2, '2026-11-24T10:00:00Z', 'disetujui', 'Bab 1–3 sudah sesuai. Lanjut Bab 4.'],
    ['d-3', 's-1', 'Skripsi_AhmadFauzi_Bab1-4_v3.pdf', 3, '2026-12-14T15:20:00Z', 'menunggu', null],
    ['d-4', 's-2', 'Skripsi_SitiRahmawati_Bab1-4.docx', 1, '2026-12-11T10:00:00Z', 'menunggu', null],
    ['d-5', 's-3', 'Skripsi_BudiSantoso_Bab1-3.pdf', 1, '2026-12-06T10:00:00Z', 'perlu_revisi', 'Perbaiki alur pemindaian QR.'],
    ['d-6', 's-4', 'Skripsi_DewiLestari_Lengkap.pdf', 4, '2026-12-12T10:00:00Z', 'disetujui', 'Siap sidang.'],
  ];
  for (const [id, student_id, file_name, version, uploaded_at, review_status, lecturer_note] of documents) {
    await setDoc(doc(db, 'documents', id), {
      student_id,
      file_name,
      file_url: `firestore://${id}/${file_name}`,
      version,
      uploaded_at,
      review_status,
      lecturer_note,
    });
  }

  const comments = [
    ['c-1', uids.dsn1, 'sv-6', null, 'ERD perlu dilengkapi relasi multi-pembimbing.', '2026-11-17T10:00:00Z'],
    ['c-2', uids.dsn1, null, 'd-2', 'Bab 1–3 sudah sesuai. Lanjut Bab 4.', '2026-11-26T09:30:00Z'],
    ['c-3', uids.dsn2, 'sv-9', null, 'Pertimbangkan juga metrik F1-score.', '2026-12-11T14:00:00Z'],
  ];
  for (const [id, author_id, supervision_id, document_id, body, created_at] of comments) {
    await setDoc(doc(db, 'comments', id), { author_id, supervision_id, document_id, body, created_at });
  }

  const notifications = [
    ['n-1', uids.mhs1, 'Dr. Muhammad Rizki menambahkan revisi: Tambahkan skenario pengujian', false, '2026-12-14T16:00:00Z'],
    ['n-2', uids.mhs1, 'Tenggat revisi "Lengkapi ERD relasi multi-pembimbing" 2 hari lagi', false, '2026-12-16T07:00:00Z'],
    ['n-3', uids.mhs1, 'Dokumen versi 2 telah disetujui', true, '2026-11-26T09:30:00Z'],
    ['n-4', uids.dsn1, 'Ahmad Fauzi mengunggah dokumen versi 3', false, '2026-12-14T15:20:00Z'],
    ['n-5', uids.dsn1, 'Siti Rahmawati menambahkan catatan bimbingan baru', false, '2026-12-10T11:00:00Z'],
    ['n-6', uids.adm1, 'Mahasiswa baru Rizal Pratama belum memiliki dosen pembimbing', false, '2026-12-15T08:00:00Z'],
  ];
  for (const [id, user_id, message, is_read, created_at] of notifications) {
    await setDoc(doc(db, 'notifications', id), { user_id, message, is_read, created_at });
  }

  const activities = [
    ['a-1', uids.mhs1, 'upload_dokumen', 'Ahmad Fauzi mengunggah Skripsi_AhmadFauzi_Bab1-4_v3.pdf', '2026-12-14T15:20:00Z'],
    ['a-2', uids.dsn1, 'tambah_revisi', 'Dr. Muhammad Rizki menambah revisi "Tambahkan skenario pengujian" untuk Ahmad Fauzi', '2026-12-14T16:00:00Z'],
    ['a-3', uids.mhs1, 'catatan_baru', 'Ahmad Fauzi menambahkan catatan bimbingan "Hasil implementasi fitur revisi"', '2026-12-14T13:00:00Z'],
    ['a-4', uids.mhs1, 'ubah_status_revisi', 'Ahmad Fauzi mengubah status "Perbaiki tampilan dashboard" menjadi Sedang Dikerjakan', '2026-12-13T09:10:00Z'],
    ['a-5', uids.dsn1, 'setujui_dokumen', 'Dr. Muhammad Rizki menyetujui dokumen Dewi Lestari (v4)', '2026-12-12T17:00:00Z'],
    ['a-6', uids.mhs2, 'catatan_baru', 'Siti Rahmawati menambahkan catatan bimbingan "Pengujian akurasi chatbot"', '2026-12-10T10:30:00Z'],
    ['a-7', uids.dsn1, 'login', 'Dr. Muhammad Rizki masuk ke sistem', '2026-12-14T08:02:00Z'],
    ['a-8', uids.mhs1, 'login', 'Ahmad Fauzi masuk ke sistem', '2026-12-14T07:45:00Z'],
  ];
  for (const [id, user_id, action, detail, created_at] of activities) {
    await setDoc(doc(db, 'activity_logs', id), { user_id, action, detail, created_at });
  }

  await signOut(auth);
  console.log('Seed Firebase Auth & Firestore berhasil untuk semua 9 akun dan data PRD §09!');
}

main().catch((err) => {
  console.error('Seed Firebase gagal:', err);
  process.exitCode = 1;
});
