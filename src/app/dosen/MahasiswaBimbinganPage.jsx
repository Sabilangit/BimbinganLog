import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  Button,
  ErrorState,
  Input,
  PageSkeleton,
  ProgressBar,
  Select,
  StatusBadge,
  Table,
  IconSearch,
} from '../../components/ui/index.js';
import { studentsApi } from '../../lib/api.js';
import { supervisorRoleLabel } from '../../lib/format.js';
import { useApp } from '../../lib/store.jsx';

const STATUS_OPTS = [
  { value: '', label: 'Semua Status' },
  { value: 'aktif', label: 'Aktif' },
  { value: 'menunggu_pemeriksaan', label: 'Menunggu Pemeriksaan' },
  { value: 'revisi', label: 'Revisi' },
  { value: 'disetujui', label: 'Disetujui' },
];

export default function MahasiswaBimbinganPage() {
  const { user } = useApp();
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
      setRows(await studentsApi.list());
    } catch (e) {
      setError(e.message || 'Gagal memuat daftar mahasiswa bimbingan.');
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
    if (q && !`${r.name} ${r.nim} ${r.thesis_title || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const myRole = (student) => {
    const found = student.supervisors?.find((s) => s.lecturer_id === user?.lecturerId);
    return found ? supervisorRoleLabel(found.role) : '-';
  };

  const columns = [
    {
      key: 'name',
      header: 'Mahasiswa / NIM',
      render: (r) => (
        <div>
          <p className="font-semibold">{r.name}</p>
          <p className="text-xs text-muted">{r.nim} · {myRole(r)}</p>
        </div>
      ),
    },
    { key: 'thesis_title', header: 'Judul Skripsi', render: (r) => <span className="line-clamp-2 max-w-xs">{r.thesis_title || '-'}</span> },
    { key: 'progress', header: 'Progres', render: (r) => <div className="min-w-28"><ProgressBar value={r.progress} /></div> },
    { key: 'thesis_status', header: 'Status', render: (r) => <StatusBadge status={r.thesis_status} /> },
    {
      key: 'actions',
      header: 'Aksi',
      render: (r) => (
        <Button variant="text" onClick={(e) => { e.stopPropagation(); navigate(`/dosen/mahasiswa/${r.id}`); }}>
          Lihat detail →
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Mahasiswa Bimbingan</h1>
        <p className="mt-1 text-sm text-muted">Daftar mahasiswa di bawah bimbingan Anda (Pembimbing 1 maupun Pembimbing 2).</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input
            icon={IconSearch}
            placeholder="Cari nama mahasiswa, NIM, atau judul..."
            aria-label="Cari mahasiswa bimbingan"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select aria-label="Filter status mahasiswa" options={STATUS_OPTS} value={status} onChange={(e) => setStatus(e.target.value)} />
      </div>

      <Table
        columns={columns}
        rows={filtered}
        onRowClick={(r) => navigate(`/dosen/mahasiswa/${r.id}`)}
        empty="Tidak ada data mahasiswa bimbingan."
      />
    </div>
  );
}
