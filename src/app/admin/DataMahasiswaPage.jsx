import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Button,
  ErrorState,
  Input,
  Modal,
  PageSkeleton,
  Select,
  StatusBadge,
  Table,
  Textarea,
  useToast,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
} from '../../components/ui/index.js';
import { adminApi, lecturersApi, studentsApi } from '../../lib/api.js';
import { validateStudentForm } from '../../lib/validation.js';

const STATUS_OPTS = [
  { value: '', label: 'Semua Status' },
  { value: 'aktif', label: 'Aktif' },
  { value: 'menunggu_pemeriksaan', label: 'Menunggu Pemeriksaan' },
  { value: 'revisi', label: 'Revisi' },
  { value: 'disetujui', label: 'Disetujui' },
  { value: 'belum_aktif', label: 'Belum Aktif' },
];

const EMPTY_FORM = {
  name: '',
  nim: '',
  email: '',
  studyProgram: 'Teknologi Informasi',
  thesisTitle: '',
  thesisStatus: 'aktif',
  supervisor1: '',
  supervisor2: '',
};

export default function DataMahasiswaPage() {
  const { globalSearch } = useOutletContext() || {};
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErr, setFormErr] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [studs, lecs] = await Promise.all([studentsApi.list(), lecturersApi.list()]);
      setRows(studs);
      setLecturers(lecs.filter((l) => l.account_status === 'aktif'));
    } catch (e) {
      setError(e.message || 'Gagal memuat data mahasiswa.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const q = (search || globalSearch || '').trim().toLowerCase();
  const filtered = rows.filter((r) => {
    if (status && r.thesis_status !== status) return false;
    if (q && !`${r.name} ${r.nim} ${r.study_program}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErr({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    const p1 = row.supervisors?.find((s) => s.role === 'pembimbing_1')?.lecturer_id || '';
    const p2 = row.supervisors?.find((s) => s.role === 'pembimbing_2')?.lecturer_id || '';
    setEditing(row);
    setForm({
      name: row.name,
      nim: row.nim,
      email: row.email,
      studyProgram: row.study_program,
      thesisTitle: row.thesis_title || '',
      thesisStatus: row.thesis_status,
      supervisor1: p1,
      supervisor2: p2,
    });
    setFormErr({});
    setModalOpen(true);
  };

  const submitForm = async (e) => {
    e.preventDefault();
    const v = validateStudentForm(form);
    if (form.supervisor1 && form.supervisor2 && form.supervisor1 === form.supervisor2) {
      v.supervisor2 = 'Pembimbing 2 tidak boleh sama dengan Pembimbing 1.';
    }
    setFormErr(v);
    if (Object.keys(v).length) return;

    const supervisors = [];
    if (form.supervisor1) supervisors.push({ lecturerId: form.supervisor1, role: 'pembimbing_1' });
    if (form.supervisor2) supervisors.push({ lecturerId: form.supervisor2, role: 'pembimbing_2' });

    const payload = {
      name: form.name,
      nim: form.nim,
      email: form.email,
      studyProgram: form.studyProgram,
      thesisTitle: form.thesisTitle || null,
      thesisStatus: form.thesisStatus,
      supervisors,
    };

    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateStudent(editing.id, payload);
        toast('Data mahasiswa berhasil diperbarui.', 'success');
      } else {
        await adminApi.createStudent(payload);
        toast('Mahasiswa baru berhasil ditambahkan.', 'success');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast(err.message || 'Gagal menyimpan data mahasiswa.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate) return;
    setSaving(true);
    try {
      await adminApi.deleteStudent(confirmDeactivate.id);
      toast('Akun mahasiswa dinonaktifkan.', 'success');
      setConfirmDeactivate(null);
      await load();
    } catch (err) {
      toast(err.message || 'Gagal menonaktifkan mahasiswa.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'nim', header: 'NIM' },
    {
      key: 'name',
      header: 'Nama Mahasiswa',
      render: (r) => (
        <div>
          <p className="font-semibold">{r.name}</p>
          <p className="text-xs text-muted">{r.email}</p>
        </div>
      ),
    },
    { key: 'study_program', header: 'Program Studi' },
    {
      key: 'supervisors',
      header: 'Dosen Pembimbing',
      render: (r) =>
        r.supervisors?.length ? (
          <div className="space-y-0.5 text-xs">
            {r.supervisors.map((s) => (
              <p key={s.lecturer_id}>
                <span className="font-semibold">{s.role === 'pembimbing_1' ? 'P1:' : 'P2:'}</span> {s.name}
              </p>
            ))}
          </div>
        ) : (
          <span className="text-xs text-muted">Belum ditugaskan</span>
        ),
    },
    { key: 'thesis_status', header: 'Status Skripsi', render: (r) => <StatusBadge status={r.thesis_status} /> },
    {
      key: 'actions',
      header: 'Aksi',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Button variant="secondary" className="min-h-9 px-3" aria-label={`Edit ${r.name}`} onClick={() => openEdit(r)}>
            <IconEdit size={14} />Edit
          </Button>
          <Button variant="secondary" className="min-h-9 px-3 text-danger" aria-label={`Nonaktifkan ${r.name}`} onClick={() => setConfirmDeactivate(r)}>
            <IconTrash size={14} />
          </Button>
        </div>
      ),
    },
  ];

  const lecOptions = lecturers.map((l) => ({ value: l.id, label: l.name }));

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Manajemen Mahasiswa</h1>
          <p className="mt-1 text-sm text-muted">Kelola data akun mahasiswa dan penugasan hingga 2 dosen pembimbing.</p>
        </div>
        <Button icon={IconPlus} onClick={openCreate} className="w-full sm:w-auto">Tambah Mahasiswa</Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input icon={IconSearch} placeholder="Cari nama mahasiswa atau NIM..." aria-label="Cari mahasiswa" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select aria-label="Filter status skripsi" options={STATUS_OPTS} value={status} onChange={(e) => setStatus(e.target.value)} />
      </div>

      <Table columns={columns} rows={filtered} empty="Tidak ada data mahasiswa." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Data Mahasiswa' : 'Tambah Mahasiswa Baru'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" form="student-form" loading={saving}>Simpan Data</Button>
          </>
        }
      >
        <form id="student-form" onSubmit={submitForm} noValidate className="space-y-4">
          <Input label="Nama Lengkap" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} error={formErr.name} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="NIM" required value={form.nim} onChange={(e) => setForm((f) => ({ ...f, nim: e.target.value }))} error={formErr.nim} />
            <Input label="Program Studi" required value={form.studyProgram} onChange={(e) => setForm((f) => ({ ...f, studyProgram: e.target.value }))} error={formErr.studyProgram} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} error={formErr.email} />
            <Select label="Status Skripsi" options={STATUS_OPTS.filter((o) => o.value !== '')} value={form.thesisStatus} onChange={(e) => setForm((f) => ({ ...f, thesisStatus: e.target.value }))} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Pembimbing 1" placeholder="Pilih Pembimbing 1" options={lecOptions} value={form.supervisor1} onChange={(e) => setForm((f) => ({ ...f, supervisor1: e.target.value }))} />
            <Select label="Pembimbing 2 (Opsional)" placeholder="Tanpa Pembimbing 2" options={lecOptions} value={form.supervisor2} onChange={(e) => setForm((f) => ({ ...f, supervisor2: e.target.value }))} error={formErr.supervisor2} />
          </div>
          <Textarea label="Judul Skripsi" rows={2} value={form.thesisTitle} onChange={(e) => setForm((f) => ({ ...f, thesisTitle: e.target.value }))} />
          {!editing && <p className="text-xs text-muted">Password awal akun baru: <code className="rounded bg-background px-1">password123</code></p>}
        </form>
      </Modal>

      <Modal
        open={Boolean(confirmDeactivate)}
        onClose={() => setConfirmDeactivate(null)}
        title="Nonaktifkan Mahasiswa?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDeactivate(null)}>Batal</Button>
            <Button variant="danger" loading={saving} onClick={handleDeactivate}>Nonaktifkan</Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          Status skripsi <strong>{confirmDeactivate?.name}</strong> akan diubah menjadi Belum Aktif agar riwayat bimbingan tetap tersimpan.
        </p>
      </Modal>
    </div>
  );
}
