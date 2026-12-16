import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  Button,
  ErrorState,
  Input,
  PageSkeleton,
  Select,
  StatusBadge,
  Table,
  IconSearch,
} from '../../components/ui/index.js';
import { documentsApi } from '../../lib/api.js';
import { formatDate } from '../../lib/format.js';

const STATUS_OPTS = [
  { value: '', label: 'Semua Status' },
  { value: 'menunggu', label: 'Menunggu Pemeriksaan' },
  { value: 'perlu_revisi', label: 'Perlu Revisi' },
  { value: 'disetujui', label: 'Disetujui' },
];

export default function DokumenMahasiswaPage() {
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
      setRows(await documentsApi.list());
    } catch (e) {
      setError(e.message || 'Gagal memuat dokumen mahasiswa.');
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
    if (status && r.review_status !== status) return false;
    if (q && !`${r.student_name} ${r.file_name}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const columns = [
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
    { key: 'file_name', header: 'Nama Dokumen', render: (r) => <span className="font-medium">{r.file_name}</span> },
    { key: 'version', header: 'Versi / Tanggal', render: (r) => `v${r.version} · ${formatDate(r.uploaded_at)}` },
    { key: 'review_status', header: 'Status', render: (r) => <StatusBadge status={r.review_status} /> },
    {
      key: 'actions',
      header: 'Aksi',
      render: (r) => (
        <Button variant="text" onClick={(e) => { e.stopPropagation(); navigate(`/dosen/dokumen/${r.id}`); }}>
          Periksa →
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Dokumen Mahasiswa</h1>
        <p className="mt-1 text-sm text-muted">Periksa naskah skripsi mahasiswa bimbingan dan berikan keputusan atau komentar.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input
            icon={IconSearch}
            placeholder="Cari mahasiswa atau nama dokumen..."
            aria-label="Cari dokumen mahasiswa"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select aria-label="Filter status dokumen" options={STATUS_OPTS} value={status} onChange={(e) => setStatus(e.target.value)} />
      </div>

      <Table
        columns={columns}
        rows={filtered}
        onRowClick={(r) => navigate(`/dosen/dokumen/${r.id}`)}
        empty="Tidak ada dokumen mahasiswa yang sesuai filter."
      />
    </div>
  );
}
