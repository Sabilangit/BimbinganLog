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
  useToast,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
} from '../../components/ui/index.js';
import { adminApi, lecturersApi } from '../../lib/api.js';
import { validateLecturerForm } from '../../lib/validation.js';

const STATUS_OPTS = [
  { value: '', label: 'Semua Status' },
  { value: 'aktif', label: 'Aktif' },
  { value: 'nonaktif', label: 'Nonaktif' },
];

const EMPTY_FORM = { name: '', nidn: '', email: '', accountStatus: 'aktif' };

export default function DataDosenPage() {
  const { globalSearch } = useOutletContext() || {};
  const toast = useToast();
  const [rows, setRows] = useState([]);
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
      setRows(await lecturersApi.list());
    } catch (e) {
      setError(e.message || 'Gagal memuat data dosen.');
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
    if (status && r.account_status !== status) return false;
    if (q && !`${r.name} ${r.nidn} ${r.email}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErr({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      name: row.name,
      nidn: row.nidn,
      email: row.email,
      accountStatus: row.account_status,
    });
    setFormErr({});
    setModalOpen(true);
  };

  const submitForm = async (e) => {
    e.preventDefault();
    const v = validateLecturerForm(form);
    setFormErr(v);
    if (Object.keys(v).length) return;
    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateLecturer(editing.id, form);
        toast('Data dosen berhasil diperbarui.', 'success');
      } else {
        await adminApi.createLecturer(form);
        toast('Dosen baru berhasil ditambahkan.', 'success');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast(err.message || 'Gagal menyimpan data dosen.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate) return;
    setSaving(true);
    try {
      await adminApi.deleteLecturer(confirmDeactivate.id);
      toast('Akun dosen dinonaktifkan.', 'success');
      setConfirmDeactivate(null);
      await load();
    } catch (err) {
      toast(err.message || 'Gagal menonaktifkan dosen.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'nidn', header: 'NIDN' },
    { key: 'name', header: 'Nama Dosen', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'email', header: 'Email' },
    { key: 'student_count', header: 'Bimbingan', render: (r) => `${r.student_count} mahasiswa` },
    { key: 'account_status', header: 'Status', render: (r) => <StatusBadge status={r.account_status} /> },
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

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Manajemen Dosen</h1>
          <p className="mt-1 text-sm text-muted">Kelola akun dosen pembimbing dan status keaktifannya.</p>
        </div>
        <Button icon={IconPlus} onClick={openCreate} className="w-full sm:w-auto">Tambah Dosen</Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input icon={IconSearch} placeholder="Cari nama dosen atau NIDN..." aria-label="Cari dosen" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select aria-label="Filter status akun dosen" options={STATUS_OPTS} value={status} onChange={(e) => setStatus(e.target.value)} />
      </div>

      <Table columns={columns} rows={filtered} empty="Tidak ada data dosen." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Data Dosen' : 'Tambah Dosen Baru'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" form="lecturer-form" loading={saving}>Simpan Data</Button>
          </>
        }
      >
        <form id="lecturer-form" onSubmit={submitForm} noValidate className="space-y-4">
          <Input label="Nama Lengkap & Gelar" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} error={formErr.name} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="NIDN" required value={form.nidn} onChange={(e) => setForm((f) => ({ ...f, nidn: e.target.value }))} error={formErr.nidn} />
            <Select label="Status Akun" options={STATUS_OPTS.filter((o) => o.value !== '')} value={form.accountStatus} onChange={(e) => setForm((f) => ({ ...f, accountStatus: e.target.value }))} />
          </div>
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} error={formErr.email} />
          {!editing && <p className="text-xs text-muted">Password awal akun baru: <code className="rounded bg-background px-1">password123</code></p>}
        </form>
      </Modal>

      <Modal
        open={Boolean(confirmDeactivate)}
        onClose={() => setConfirmDeactivate(null)}
        title="Nonaktifkan Akun Dosen?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDeactivate(null)}>Batal</Button>
            <Button variant="danger" loading={saving} onClick={handleDeactivate}>Nonaktifkan</Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          Dosen <strong>{confirmDeactivate?.name}</strong> tidak akan bisa masuk ke sistem sampai diaktifkan kembali.
        </p>
      </Modal>
    </div>
  );
}
