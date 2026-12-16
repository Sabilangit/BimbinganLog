import { Navigate, Route, Routes } from 'react-router-dom';
import KomponenPage from './app/komponen/KomponenPage.jsx';
import LoginPage from './app/login/LoginPage.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import { RequireRole, RedirectIfAuthed } from './routes/guards.jsx';

import MahasiswaDashboardPage from './app/mahasiswa/DashboardPage.jsx';
import BimbinganPage from './app/mahasiswa/BimbinganPage.jsx';
import BimbinganDetailPage from './app/mahasiswa/BimbinganDetailPage.jsx';
import CatatanBaruPage from './app/mahasiswa/CatatanBaruPage.jsx';
import RevisiPage from './app/mahasiswa/RevisiPage.jsx';
import DokumenPage from './app/mahasiswa/DokumenPage.jsx';
import ProfilMahasiswaPage from './app/mahasiswa/ProfilPage.jsx';

import DosenDashboardPage from './app/dosen/DashboardPage.jsx';
import MahasiswaBimbinganPage from './app/dosen/MahasiswaBimbinganPage.jsx';
import DetailMahasiswaPage from './app/dosen/DetailMahasiswaPage.jsx';
import CatatanArahanPage from './app/dosen/CatatanArahanPage.jsx';
import DaftarRevisiPage from './app/dosen/DaftarRevisiPage.jsx';
import DokumenMahasiswaPage from './app/dosen/DokumenMahasiswaPage.jsx';
import PemeriksaanDokumenPage from './app/dosen/PemeriksaanDokumenPage.jsx';
import ProfilDosenPage from './app/dosen/ProfilPage.jsx';

import AdminDashboardPage from './app/admin/DashboardPage.jsx';
import DataMahasiswaPage from './app/admin/DataMahasiswaPage.jsx';
import DataDosenPage from './app/admin/DataDosenPage.jsx';
import DataBimbinganPage from './app/admin/DataBimbinganPage.jsx';
import MonitoringPage from './app/admin/MonitoringPage.jsx';
import AktivitasPage from './app/admin/AktivitasPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/komponen" element={<KomponenPage />} />
      <Route path="/login" element={<RedirectIfAuthed><LoginPage /></RedirectIfAuthed>} />

      <Route element={<RequireRole role="mahasiswa" />}>
        <Route element={<AppLayout />}>
          <Route path="/mahasiswa" element={<MahasiswaDashboardPage />} />
          <Route path="/mahasiswa/bimbingan" element={<BimbinganPage />} />
          <Route path="/mahasiswa/bimbingan/:id" element={<BimbinganDetailPage />} />
          <Route path="/mahasiswa/catatan" element={<CatatanBaruPage />} />
          <Route path="/mahasiswa/revisi" element={<RevisiPage />} />
          <Route path="/mahasiswa/dokumen" element={<DokumenPage />} />
          <Route path="/mahasiswa/profil" element={<ProfilMahasiswaPage />} />
        </Route>
      </Route>

      <Route element={<RequireRole role="dosen" />}>
        <Route element={<AppLayout />}>
          <Route path="/dosen" element={<DosenDashboardPage />} />
          <Route path="/dosen/mahasiswa" element={<MahasiswaBimbinganPage />} />
          <Route path="/dosen/mahasiswa/:id" element={<DetailMahasiswaPage />} />
          <Route path="/dosen/catatan" element={<CatatanArahanPage />} />
          <Route path="/dosen/catatan/:id" element={<CatatanArahanPage />} />
          <Route path="/dosen/revisi" element={<DaftarRevisiPage />} />
          <Route path="/dosen/dokumen" element={<DokumenMahasiswaPage />} />
          <Route path="/dosen/dokumen/:id" element={<PemeriksaanDokumenPage />} />
          <Route path="/dosen/profil" element={<ProfilDosenPage />} />
        </Route>
      </Route>

      <Route element={<RequireRole role="admin" />}>
        <Route element={<AppLayout />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/mahasiswa" element={<DataMahasiswaPage />} />
          <Route path="/admin/dosen" element={<DataDosenPage />} />
          <Route path="/admin/bimbingan" element={<DataBimbinganPage />} />
          <Route path="/admin/monitoring" element={<MonitoringPage />} />
          <Route path="/admin/aktivitas" element={<AktivitasPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
