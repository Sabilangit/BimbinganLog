import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Button,
  ErrorState,
  Input,
  PageSkeleton,
  ProgressBar,
  Select,
  StatusBadge,
  Table,
  useToast,
  IconDownload,
  IconSearch,
} from '../../components/ui/index.js';
import { studentsApi } from '../../lib/api.js';
import { exportCsv } from '../../lib/format.js';

const STATUS_OPTS = [
  { value: '', label: 'Semua Status' },
  { value: 'aktif', label: 'Aktif' },
  { value: 'menunggu_pemeriksaan', label: 'Menunggu Pemeriksaan' },
  { value: 'revisi', label: 'Revisi' },
  { value: 'disetujui', label: 'Disetujui' },
  { value: 'belum_aktif', label: 'Belum Aktif' },
];

export default function MonitoringPage() {
  const { globalSearch } = useOutletContext() || {};
  const toast = useToast();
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
      setError(e.message || 'Gagal memuat monitoring progres.');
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
    const supNames = (r.supervisors || []).map((s) => s.name).join(' ');
    if (q && !`${r.name} ${r.nim} ${supNames}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const downloadReport = () => {
    exportCsv(
      'monitoring-progres-skripsi.csv',
      ['NIM', 'Mahasiswa', 'Pembimbing', 'Progres (%)', 'Bimbingan', 'Revisi Aktif', 'Status'],
      filtered.map((r) => [
        r.nim,
        r.name,
        (r.supervisors || []).map((s) => s.name).join('; ') || '-',
        r.progress,
        r.total_supervisions,
        r.open_revisions,
        r.thesis_status,
      ]),
    );
    toast('Laporan monitoring berhasil diunduh.', 'success');
  };

  const columns = [
    {
      key: 'name',
      header: 'Mahasiswa',
      render: (r) => (
        <div>
          <p className="font-semibold">{r.name}</p>
          <p className="text-xs text-muted">{r.nim}</p>
        </div>
      ),
    },
    {
      key: 'supervisors',
      header: 'Dosen Pembimbing',
      render: (r) =>
        r.supervisors?.length ? (
          <div className="space-y-0.5 text-xs">
            {r.supervisors.map((s) => (
              <p key={s.lecturer_id}>{s.name}</p>
            ))}
          </div>
        ) : (
          <span className="text-xs text-muted">-</span>
        ),
    },
    { key: 'progress', header: 'Progres', render: (r) => <div className="min-w-28"><ProgressBar value={r.progress} /></div> },
    { key: 'total_supervisions', header: 'Bimbingan', render: (r) => `${r.total_supervisions} kali` },
    { key: 'open_revisions', header: 'Revisi Aktif', render: (r) => `${r.open_revisions} revisi` },
    { key: 'thesis_status', header: 'Status Terakhir', render: (r) => <StatusBadge status={r.thesis_status} /> },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Monitoring Progres</h1>
          <p className="mt-1 text-sm text-muted">Pantau capaian progres skripsi seluruh mahasiswa secara menyeluruh.</p>
        </div>
        <Button icon={IconDownload} onClick={downloadReport} className="w-full sm:w-auto">Unduh Laporan</Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input icon={IconSearch} placeholder="Cari nama mahasiswa atau dosen..." aria-label="Cari monitoring progres" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select aria-label="Filter status progres" options={STATUS_OPTS} value={status} onChange={(e) => setStatus(e.target.value)} />
      </div>

      <Table columns={columns} rows={filtered} empty="Tidak ada data monitoring." />

      <p className="rounded-card border border-border bg-surface px-4 py-3 text-xs text-muted">
        Acuan bobot progres: Bab I 20% · Bab II 40% · Bab III 65% · Bab IV 80% · Bab V 90% · Selesai 100%
      </p>
    </div>
  );
}
