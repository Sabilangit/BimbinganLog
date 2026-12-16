// action: login | catatan_baru | upload_dokumen | tambah_revisi | setujui_dokumen | ubah_status_revisi
export const activity = [
  { id: 'a-1', user_id: 'u-mhs-1', action: 'upload_dokumen', detail: 'Ahmad Fauzi mengunggah Skripsi_AhmadFauzi_Bab1-4_v3.pdf', created_at: '2026-12-14T15:20:00' },
  { id: 'a-2', user_id: 'u-dsn-1', action: 'tambah_revisi', detail: 'Dr. Muhammad Rizki menambah revisi "Tambahkan skenario pengujian" untuk Ahmad Fauzi', created_at: '2026-12-14T16:00:00' },
  { id: 'a-3', user_id: 'u-mhs-1', action: 'catatan_baru', detail: 'Ahmad Fauzi menambahkan catatan bimbingan "Hasil implementasi fitur revisi"', created_at: '2026-12-14T13:00:00' },
  { id: 'a-4', user_id: 'u-mhs-1', action: 'ubah_status_revisi', detail: 'Ahmad Fauzi mengubah status "Perbaiki tampilan dashboard" menjadi Sedang Dikerjakan', created_at: '2026-12-13T09:10:00' },
  { id: 'a-5', user_id: 'u-dsn-1', action: 'setujui_dokumen', detail: 'Dr. Muhammad Rizki menyetujui dokumen Dewi Lestari (v4)', created_at: '2026-12-12T17:00:00' },
  { id: 'a-6', user_id: 'u-mhs-2', action: 'catatan_baru', detail: 'Siti Rahmawati menambahkan catatan bimbingan "Pengujian akurasi chatbot"', created_at: '2026-12-10T10:30:00' },
  { id: 'a-7', user_id: 'u-dsn-1', action: 'login', detail: 'Dr. Muhammad Rizki masuk ke sistem', created_at: '2026-12-14T08:02:00' },
  { id: 'a-8', user_id: 'u-mhs-1', action: 'login', detail: 'Ahmad Fauzi masuk ke sistem', created_at: '2026-12-14T07:45:00' },
];
