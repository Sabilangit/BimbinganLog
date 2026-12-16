const PRODI = 'Teknologi Informasi';

export const students = [
  { id: 's-1', user_id: 'u-mhs-1', nim: '2201010101', study_program: PRODI, thesis_title: 'Sistem Informasi Monitoring Bimbingan Skripsi', progress: 65, thesis_status: 'aktif' },
  { id: 's-2', user_id: 'u-mhs-2', nim: '2201010102', study_program: PRODI, thesis_title: 'Implementasi Chatbot Layanan Akademik Berbasis NLP', progress: 82, thesis_status: 'menunggu_pemeriksaan' },
  { id: 's-3', user_id: 'u-mhs-3', nim: '2201010103', study_program: PRODI, thesis_title: 'Rancang Bangun Aplikasi Presensi Mahasiswa Berbasis QR Code', progress: 40, thesis_status: 'revisi' },
  { id: 's-4', user_id: 'u-mhs-4', nim: '2201010104', study_program: PRODI, thesis_title: 'Analisis Sentimen Ulasan Aplikasi Kampus dengan Naive Bayes', progress: 90, thesis_status: 'disetujui' },
  { id: 's-5', user_id: 'u-mhs-5', nim: '2201010105', study_program: PRODI, thesis_title: null, progress: 0, thesis_status: 'belum_aktif' },
];

export const lecturers = [
  { id: 'l-1', user_id: 'u-dsn-1', nidn: '0410058801', account_status: 'aktif' },
  { id: 'l-2', user_id: 'u-dsn-2', nidn: '0415098502', account_status: 'aktif' },
  { id: 'l-3', user_id: 'u-dsn-3', nidn: '0420037703', account_status: 'nonaktif' },
];

// Satu mahasiswa boleh punya 1–2 pembimbing. Siti (s-2) punya dua; Pembimbing 1 menentukan status final dokumen.
export const studentSupervisors = [
  { id: 'ss-1', student_id: 's-1', lecturer_id: 'l-1', role: 'pembimbing_1' },
  { id: 'ss-2', student_id: 's-2', lecturer_id: 'l-1', role: 'pembimbing_1' },
  { id: 'ss-3', student_id: 's-2', lecturer_id: 'l-2', role: 'pembimbing_2' },
  { id: 'ss-4', student_id: 's-3', lecturer_id: 'l-2', role: 'pembimbing_1' },
  { id: 'ss-5', student_id: 's-4', lecturer_id: 'l-1', role: 'pembimbing_1' },
];
