import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Button,
  ErrorState,
  Input,
  PageSkeleton,
  Select,
  StatusBadge,
  Table,
  IconPlus,
  IconSearch,
} from '../../components/ui/index.js';
import { supervisionsApi } from '../../lib/api.js';
import { formatDate } from '../../lib/format.js';

const STATUS_OPTIONS = [
  { value: '', label: 'Semua Status' },
  { value: 'menunggu', label: 'Menunggu Pemeriksaan' },
  { value: 'ditinjau', label: 'Ditinjau' },
  { value: 'selesai', label: 'Selesai' },
];

export default function BimbinganPage() {
  const navigate = useNavigate();
  const { globalSearch } = useOutletContext() || {};
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await supervisionsApi.list();
      setRows(list);
    } catch (e) {
      setError(e.message || 'Gagal memuat riwayat bimbingan.');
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
    if (q && !`${r.topic} ${r.type} ${r.lecturer}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const columns = [
    { key: 'date', header: 'Tanggal', render: (r) => formatDate(r.date) },
    { key: 'type', header: 'Bab / Jenis' },
    { key: 'topic', header: 'Topik Pembahasan', render: (r) => <span className="font-medium">{r.topic}</span> },
    { key: 'lecturer', header: 'Dosen Pembimbing' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Aksi',
      render: (r) => (
        <Button variant="text" onClick={(e) => { e.stopPropagation(); navigate(`/mahasiswa/bimbingan/${r.id}`); }}>
          Lihat detail →
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Bimbingan Saya</h1>
          <p className="mt-1 text-sm text-muted">Riwayat seluruh sesi bimbingan skripsi dan arahan dosen pembimbing.</p>
        </div>
        <Link to="/mahasiswa/catatan" className="w-full sm:w-auto">
          <Button icon={IconPlus} className="w-full sm:w-auto">Tambah Bimbingan</Button>
        </Link>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input
            icon={IconSearch}
            placeholder="Cari topik bimbingan atau dosen..."
            aria-label="Cari topik bimbingan"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          aria-label="Filter status bimbingan"
          options={STATUS_OPTIONS}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        />
      </div>

      <Table
        columns={columns}
        rows={filtered}
        onRowClick={(r) => navigate(`/mahasiswa/bimbingan/${r.id}`)}
        empty="Tidak ada data bimbingan yang sesuai filter."
      />
    </div>
  );
}
