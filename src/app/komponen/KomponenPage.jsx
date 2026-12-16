import { useState } from 'react';
import { Button, Input, Select, Textarea, FileUpload, StatusBadge, ProgressBar, StatCard, Modal, Table, ProfileCard, NotificationMenu, useToast, IconUsers, IconRevision, IconFile, IconPlus } from '../../components/ui/index.js';

// Halaman internal untuk meninjau komponen (T2). Hapus/sembunyikan sebelum rilis.
export default function KomponenPage() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState([
    { id: 1, message: 'Dr. Muhammad Rizki menambahkan revisi Bab 3', time: '2 jam lalu', read: false },
    { id: 2, message: 'Dokumen versi 2 disetujui', time: 'Kemarin', read: true },
  ]);
  const rows = [
    { id: 1, nama: 'Ahmad Fauzi', nim: '2201010101', status: 'sedang_dikerjakan' },
    { id: 2, nama: 'Siti Rahmawati', nim: '2201010102', status: 'selesai' },
  ];
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 p-6">
      <h1 className="text-2xl font-bold">Komponen UI</h1>
      <section className="flex flex-wrap items-center gap-3">
        <Button icon={IconPlus} onClick={() => toast('Catatan berhasil disimpan')}>Primary</Button>
        <Button variant="secondary" onClick={() => setOpen(true)}>Buka Modal</Button>
        <Button variant="danger">Hapus</Button>
        <Button variant="text">Link</Button>
        <Button loading>Memuat</Button>
        <NotificationMenu items={notes} onRead={(id) => setNotes((l) => l.map((n) => (n.id === id ? { ...n, read: true } : n)))} />
      </section>
      <section className="flex flex-wrap gap-2">
        {['belum_dikerjakan', 'sedang_dikerjakan', 'menunggu_pemeriksaan', 'selesai', 'disetujui', 'perlu_revisi'].map((s) => <StatusBadge key={s} status={s} />)}
      </section>
      <ProgressBar value={65} label="Progress skripsi" />
      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Bimbingan" value="12" icon={IconUsers} />
        <StatCard label="Revisi Belum Selesai" value="3" icon={IconRevision} tone="warning" />
        <StatCard label="Dokumen" value="2" icon={IconFile} tone="success" />
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        <Input label="NIM atau email" placeholder="2201010101" required />
        <Input label="Password" type="password" error="Password wajib diisi" />
        <Select label="Jenis bimbingan" placeholder="Pilih jenis" options={['Bab 1', 'Bab 2', 'Konsultasi Umum']} />
        <FileUpload label="Dokumen pendukung" value={file} onChange={setFile} />
        <div className="sm:col-span-2"><Textarea label="Hasil diskusi" /></div>
      </section>
      <Table
        columns={[
          { key: 'nama', header: 'Nama' },
          { key: 'nim', header: 'NIM' },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
        rows={rows}
      />
      <ProfileCard name="Ahmad Fauzi" subtitle="NIM 2201010101 · Teknologi Informasi" details={[{ label: 'Dosen pembimbing', value: 'Dr. Muhammad Rizki, M.Pd.' }, { label: 'Judul skripsi', value: 'Sistem Informasi Monitoring Bimbingan Skripsi' }]} />
      <Modal open={open} onClose={() => setOpen(false)} title="Tambah Mahasiswa" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button><Button onClick={() => { setOpen(false); toast('Data tersimpan'); }}>Simpan</Button></>}>
        <Input label="Nama lengkap" />
      </Modal>
    </main>
  );
}
