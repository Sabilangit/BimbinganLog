// Ahmad Fauzi (s-1) memiliki 8 bimbingan. Siswa lain secukupnya.
const L = 'l-1';
const mk = (id, student_id, date, type, topic, discussion, lecturer_notes, status, lecturer_id = L) =>
  ({ id, student_id, lecturer_id, date, type, topic, discussion, lecturer_notes, status, attachment_url: null });

export const supervisions = [
  mk('sv-1', 's-1', '2026-09-08', 'Konsultasi Umum', 'Penentuan topik dan judul skripsi', 'Mendiskusikan tiga alternatif topik; dipilih sistem monitoring bimbingan.', 'Judul disetujui. Lanjutkan penyusunan latar belakang.', 'selesai'),
  mk('sv-2', 's-1', '2026-09-22', 'Bab 1', 'Latar belakang dan rumusan masalah', 'Menyusun latar belakang, rumusan masalah, dan tujuan penelitian.', 'Rumusan masalah masih terlalu luas, persempit.', 'selesai'),
  mk('sv-3', 's-1', '2026-10-06', 'Bab 1', 'Revisi Bab 1', 'Memperbaiki rumusan masalah dan batasan masalah.', 'Bab 1 disetujui. Mulai Bab 2.', 'selesai'),
  mk('sv-4', 's-1', '2026-10-20', 'Bab 2', 'Tinjauan pustaka', 'Membahas teori sistem informasi, metode Waterfall, dan penelitian terdahulu.', 'Tambahkan minimal 5 jurnal 5 tahun terakhir.', 'selesai'),
  mk('sv-5', 's-1', '2026-11-03', 'Bab 3', 'Metodologi penelitian', 'Mendiskusikan metode pengembangan, perancangan UML, dan teknik pengumpulan data.', 'Perjelas tahapan penelitian dalam diagram alur.', 'selesai'),
  mk('sv-6', 's-1', '2026-11-17', 'Bab 3', 'Perancangan sistem', 'Use case, activity diagram, dan rancangan basis data.', 'ERD perlu dilengkapi relasi multi-pembimbing.', 'selesai'),
  mk('sv-7', 's-1', '2026-12-01', 'Bab 4', 'Implementasi awal', 'Demo prototype halaman login dan dashboard.', 'Fokus pada alur pencatatan bimbingan terlebih dahulu.', 'ditinjau'),
  mk('sv-8', 's-1', '2026-12-14', 'Bab 4', 'Hasil implementasi fitur revisi', 'Menyajikan fitur revisi dan status pengerjaannya.', null, 'menunggu'),
  mk('sv-9', 's-2', '2026-12-10', 'Bab 4', 'Pengujian akurasi chatbot', 'Hasil pengujian intent classification.', 'Tambahkan confusion matrix.', 'ditinjau'),
  mk('sv-10', 's-3', '2026-12-05', 'Bab 3', 'Perancangan antarmuka presensi', 'Wireframe aplikasi presensi QR.', 'Revisi alur pemindaian QR.', 'selesai', 'l-2'),
  mk('sv-11', 's-4', '2026-12-12', 'Bab 5', 'Kesimpulan dan saran', 'Penyusunan kesimpulan.', 'Sudah baik, siap sidang.', 'selesai'),
];
