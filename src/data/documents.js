const mk = (id, student_id, file_name, version, uploaded_at, review_status, lecturer_note = null) =>
  ({ id, student_id, file_name, file_url: `/uploads/${file_name}`, version, uploaded_at, review_status, lecturer_note });

export const documents = [
  mk('d-1', 's-1', 'Skripsi_AhmadFauzi_Bab1-3_v1.pdf', 1, '2026-11-05', 'perlu_revisi', 'Diagram alur penelitian belum jelas.'),
  mk('d-2', 's-1', 'Skripsi_AhmadFauzi_Bab1-3_v2.pdf', 2, '2026-11-24', 'disetujui', 'Bab 1–3 sudah sesuai. Lanjut Bab 4.'),
  mk('d-3', 's-1', 'Skripsi_AhmadFauzi_Bab1-4_v3.pdf', 3, '2026-12-14', 'menunggu'),
  mk('d-4', 's-2', 'Skripsi_SitiRahmawati_Bab1-4.docx', 1, '2026-12-11', 'menunggu'),
  mk('d-5', 's-3', 'Skripsi_BudiSantoso_Bab1-3.pdf', 1, '2026-12-06', 'perlu_revisi', 'Perbaiki alur pemindaian QR.'),
  mk('d-6', 's-4', 'Skripsi_DewiLestari_Lengkap.pdf', 4, '2026-12-12', 'disetujui', 'Siap sidang.'),
];

// Komentar dosen. Pembimbing 2 hanya berkomentar; status final ada di Pembimbing 1.
export const comments = [
  { id: 'c-1', author_id: 'u-dsn-1', supervision_id: 'sv-6', document_id: null, body: 'ERD perlu dilengkapi relasi multi-pembimbing.', created_at: '2026-11-17T10:00:00' },
  { id: 'c-2', author_id: 'u-dsn-1', supervision_id: null, document_id: 'd-2', body: 'Bab 1–3 sudah sesuai. Lanjut Bab 4.', created_at: '2026-11-26T09:30:00' },
  { id: 'c-3', author_id: 'u-dsn-2', supervision_id: 'sv-9', document_id: null, body: 'Pertimbangkan juga metrik F1-score.', created_at: '2026-12-11T14:00:00' },
];
