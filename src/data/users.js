// DATA DUMMY — hanya untuk pengembangan frontend (sebelum T19). Bentuk mengikuti Document/DATA_MODEL.md.
// Password plaintext HANYA ada di data dummy ini; backend nyata wajib menyimpan hash.
export const users = [
  { id: 'u-mhs-1', name: 'Ahmad Fauzi', email: 'ahmad.fauzi@kampus.ac.id', password: 'password123', role: 'mahasiswa' },
  { id: 'u-mhs-2', name: 'Siti Rahmawati', email: 'siti.rahmawati@kampus.ac.id', password: 'password123', role: 'mahasiswa' },
  { id: 'u-mhs-3', name: 'Budi Santoso', email: 'budi.santoso@kampus.ac.id', password: 'password123', role: 'mahasiswa' },
  { id: 'u-mhs-4', name: 'Dewi Lestari', email: 'dewi.lestari@kampus.ac.id', password: 'password123', role: 'mahasiswa' },
  { id: 'u-mhs-5', name: 'Rizal Pratama', email: 'rizal.pratama@kampus.ac.id', password: 'password123', role: 'mahasiswa' },
  { id: 'u-dsn-1', name: 'Dr. Muhammad Rizki, M.Pd.', email: 'm.rizki@kampus.ac.id', password: 'password123', role: 'dosen' },
  { id: 'u-dsn-2', name: 'Dr. Ratna Wulandari, M.Kom.', email: 'ratna.w@kampus.ac.id', password: 'password123', role: 'dosen' },
  { id: 'u-dsn-3', name: 'Ir. Hendra Gunawan, M.T.', email: 'hendra.g@kampus.ac.id', password: 'password123', role: 'dosen' },
  { id: 'u-adm-1', name: 'Admin Prodi TI', email: 'admin.ti@kampus.ac.id', password: 'password123', role: 'admin' },
];

// Akun demo untuk halaman Login (NIM/NIDN juga diterima sebagai identifier).
export const demoAccounts = {
  mahasiswa: { identifier: '2201010101', password: 'password123' },
  dosen: { identifier: 'm.rizki@kampus.ac.id', password: 'password123' },
  admin: { identifier: 'admin.ti@kampus.ac.id', password: 'password123' },
};
