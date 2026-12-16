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
  IconSearch,
} from '../../components/ui/index.js';
import { supervisionsApi } from '../../lib/api.js';
import { formatDate } from '../../lib/format.js';

const STATUS_OPTS = [
  { value: '', label: 'Semua Status' },
  { value: 'menunggu', label: 'Menunggu Pemeriksaan' },
  { value: 'ditinjau', label: 'Ditinjau' },
  { value: 'selesai', label: 'Selesai' },
];

export default function DataBimbinganPage() {
  const { globalSearch } = useOutletContext() || {};
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await supervisionsApi.list());
    } catch (e) {
      setError(e.message || 'Gagal memuat data bimbingan.');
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
    if (q && !`${r.student_name} ${r.lecturer} ${r.topic} ${r.type}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const columns = [
    { key: 'date', header: 'Tanggal', render: (r) => formatDate(r.date) },
    {
      key: 'student_name',
      header: 'Mahasiswa',
      render: (r) => (
        <div>
          <p className="font-semibold">{r.student_name}</p>
          <p className="text-xs text-muted">{r.student_nim}</p>
        </div>
      ),
    },
    { key: 'lecturer', header: 'Dosen Pembimbing' },
    { key: 'topic', header: 'Topik', render: (r) => <span className="font-medium">{r.topic}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Aksi',
      render: (r) => (
        <Button variant="text" onClick={(e) => { e.stopPropagation(); setSelected(r); }}>
          Lihat →
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Data Bimbingan</h1>
        <p className="mt-1 text-sm text-muted">Seluruh catatan sesi bimbingan antara mahasiswa dan dosen pembimbing.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input icon={IconSearch} placeholder="Cari mahasiswa, pembimbing, atau topik..." aria-label="Cari data bimbingan" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select aria-label="Filter status bimbingan" options={STATUS_OPTS} value={status} onChange={(e) => setStatus(e.target.value)} />
      </div>

      <Table columns={columns} rows={filtered} onRowClick={setSelected} empty="Tidak ada data bimbingan." />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Detail Sesi Bimbingan"
        footer={<Button variant="secondary" onClick={() => setSelected(null)}>Tutup</Button>}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={selected.status} />
              <span className="text-xs text-muted">{formatDate(selected.date)} · {selected.type}</span>
            </div>
            <div>
              <p className="font-semibold text-base">{selected.topic}</p>
              <p className="mt-1 text-xs text-muted">{selected.student_name} ({selected.student_nim}) · {selected.lecturer}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Hasil Diskusi</p>
              <p className="mt-1 whitespace-pre-line">{selected.discussion}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Arahan Dosen</p>
              <p className="mt-1 whitespace-pre-line text-muted">{selected.lecturer_notes || '-'}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
