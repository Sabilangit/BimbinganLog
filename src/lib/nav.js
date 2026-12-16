import { IconHome, IconBook, IconNote, IconRevision, IconFile, IconUser, IconUsers, IconChart, IconActivity } from '../components/ui/icons.jsx';

// Menu per peran (DESIGN_SYSTEM §04). Satu daftar dipakai Sidebar, BottomNav, dan drawer mobile.
export const NAV = {
  mahasiswa: [
    { to: '/mahasiswa', label: 'Dashboard', icon: IconHome, end: true },
    { to: '/mahasiswa/bimbingan', label: 'Bimbingan Saya', icon: IconBook },
    { to: '/mahasiswa/catatan', label: 'Catatan Bimbingan', icon: IconNote },
    { to: '/mahasiswa/revisi', label: 'Revisi Saya', icon: IconRevision },
    { to: '/mahasiswa/dokumen', label: 'Dokumen Skripsi', icon: IconFile },
    { to: '/mahasiswa/profil', label: 'Profil', icon: IconUser },
  ],
  dosen: [
    { to: '/dosen', label: 'Dashboard', icon: IconHome, end: true },
    { to: '/dosen/mahasiswa', label: 'Mahasiswa Bimbingan', icon: IconUsers },
    { to: '/dosen/catatan', label: 'Catatan Bimbingan', icon: IconNote },
    { to: '/dosen/revisi', label: 'Daftar Revisi', icon: IconRevision },
    { to: '/dosen/dokumen', label: 'Dokumen Mahasiswa', icon: IconFile },
    { to: '/dosen/profil', label: 'Profil', icon: IconUser },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: IconHome, end: true },
    { to: '/admin/mahasiswa', label: 'Data Mahasiswa', icon: IconUsers },
    { to: '/admin/dosen', label: 'Data Dosen', icon: IconUser },
    { to: '/admin/bimbingan', label: 'Data Bimbingan', icon: IconBook },
    { to: '/admin/monitoring', label: 'Monitoring Progres', icon: IconChart },
    { to: '/admin/aktivitas', label: 'Aktivitas Sistem', icon: IconActivity },
  ],
};
