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
  IconPlus,
  IconSearch,
} from '../../components/ui/index.js';
import { revisionsApi, studentsApi } from '../../lib/api.js';
import { formatDate, formatDeadlineHint } from '../../lib/format.js';
import { validateRevision } from '../../lib/validation.js';

const STATUS_OPTS = [
  { value: '', label: 'Semua Status' },
  { value: 'belum_dikerjakan', label: 'Belum Dikerjakan' },
  { value: 'sedang_dikerjakan', label: 'Sedang Dikerjakan' },
  { value: 'menunggu_pemeriksaan', label: 'Menunggu Pemeriksaan' },
  { value: 'selesai', label: 'Selesai' },
];

export default function DaftarRevisiPage() {
  const { globalSearch } = useOutletContext() || {};
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ studentId: '', title: '', chapter: '', dueDate: '', priority: 'sedang', description: '' });
  const [formErr, setFormErr] = useState({});
  const [saving, setSaving] = useState(false);

  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [revs, studs] = await Promise.all([revisionsApi.list(), studentsApi.list()]);
      setRows(revs);
      setStudents(studs);
    } catch (e) {
      setError(e.message || 'Gagal memuat daftar revisi.');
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
    if (status && r.status !== status) return false;
    if (q && !`${r.student_name} ${r.title} ${r.chapter}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const submitAdd = async (e) => {
    e.preventDefault();
    const v = validateRevision(form);
    setFormErr(v);
    if (Object.keys(v).length) return;
    setSaving(true);
    try {
      await revisionsApi.create(form);
      toast('Revisi baru berhasil ditambahkan.', 'success');
      setAddOpen(false);
      setForm({ studentId: '', title: '', chapter: '', dueDate: '', priority: 'sedang', description: '' });
      await load();
    } catch (err) {
      toast(err.message || 'Gagal menambah revisi.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const saveStatus = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await revisionsApi.updateStatus(selected.id, nextStatus);
      toast('Status revisi berhasil diperbarui.', 'success');
      setSelected(null);
      await load();
    } catch (err) {
      toast(err.message || 'Gagal mengubah status revisi.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'student_name',
      header: 'Mahasiswa',
      render: (r) => (
        <div>
          <p className="font-semibold">{r.student_name}</p>
          <p className="text-xs text-muted">{r.chapter}</p>
        </div>
      ),
    },
    { key: 'title', header: 'Judul Revisi', render: (r) => <span className="font-medium">{r.title}</span> },
    { key: 'due_date', header: 'Tenggat', render: (r) => `${formatDate(r.due_date)} (${formatDeadlineHint(r.due_date)})` },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Aksi',
      render: (r) => (
        <Button
          variant="text"
          onClick={(e) => {
            e.stopPropagation();
            setSelected(r);
            setNextStatus(r.status);
          }}
        >
          Lihat detail →
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Daftar Revisi</h1>
          <p className="mt-1 text-sm text-muted">Pantau revisi yang Anda berikan dan konfirmasi penyelesaiannya.</p>
        </div>
        <Button icon={IconPlus} onClick={() => setAddOpen(true)} className="w-full sm:w-auto">Tambah Revisi</Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input
            icon={IconSearch}
            placeholder="Cari mahasiswa atau judul revisi..."
            aria-label="Cari daftar revisi"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select aria-label="Filter status revisi" options={STATUS_OPTS} value={status} onChange={(e) => setStatus(e.target.value)} />
      </div>

      <Table
        columns={columns}
        rows={filtered}
        onRowClick={(r) => {
          setSelected(r);
          setNextStatus(r.status);
        }}
        empty="Belum ada daftar revisi."
      />

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah Revisi Baru"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Batal</Button>
            <Button type="submit" form="add-rev-form" loading={saving}>Simpan Revisi</Button>
          </>
        }
      >
        <form id="add-rev-form" onSubmit={submitAdd} noValidate className="space-y-4">
          <Select
            label="Mahasiswa Bimbingan"
            placeholder="Pilih mahasiswa"
            required
            options={students.map((s) => ({ value: s.id, label: `${s.name} (${s.nim})` }))}
            value={form.studentId}
            onChange={(e) => setForm((f) => ({ ...f, studentId: e.target.value }))}
            error={formErr.studentId}
          />
          <Input label="Judul Revisi" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} error={formErr.title} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Bab Terkait" placeholder="Pilih bab" required options={['Bab 1', 'Bab 2', 'Bab 3', 'Bab 4', 'Bab 5', 'Daftar Pustaka']} value={form.chapter} onChange={(e) => setForm((f) => ({ ...f, chapter: e.target.value }))} error={formErr.chapter} />
            <Select label="Prioritas" options={[{ value: 'tinggi', label: 'Tinggi' }, { value: 'sedang', label: 'Sedang' }, { value: 'rendah', label: 'Rendah' }]} value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))} />
          </div>
          <Input label="Tenggat Pengerjaan" type="date" required value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} error={formErr.dueDate} />
          <Textarea label="Deskripsi Revisi" required value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} error={formErr.description} />
        </form>
      </Modal>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Detail & Konfirmasi Revisi"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Tutup</Button>
            <Button loading={saving} onClick={saveStatus}>Simpan Status</Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              <StatusBadge status={selected.priority} />
              <span className="text-xs text-muted">{selected.student_name} · {selected.chapter}</span>
            </div>
            <div>
              <h3 className="font-semibold">{selected.title}</h3>
              <p className="mt-2 text-sm text-muted">{selected.description}</p>
            </div>
            <Select
              label="Ubah Status Revisi"
              options={STATUS_OPTS.filter((o) => o.value !== '')}
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
