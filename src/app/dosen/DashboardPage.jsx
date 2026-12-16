import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Button,
  EmptyState,
  ErrorState,
  PageSkeleton,
  ProgressBar,
  StatCard,
  StatusBadge,
  Table,
  IconCheck,
  IconFile,
  IconRevision,
  IconUsers,
} from '../../components/ui/index.js';
import { documentsApi, revisionsApi, studentsApi, supervisionsApi } from '../../lib/api.js';
import { formatDate } from '../../lib/format.js';
import { useApp } from '../../lib/store.jsx';

export default function DosenDashboardPage() {
  const { user } = useApp();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [students, documents, revisions, supervisions] = await Promise.all([
        studentsApi.list(),
        documentsApi.list(),
        revisionsApi.list(),
        supervisionsApi.list(),
      ]);
      setData({ students, documents, revisions, supervisions });
    } catch (e) {
      setError(e.message || 'Gagal memuat dashboard dosen.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const activeCount = data.students.filter((s) => s.thesis_status !== 'belum_aktif').length;
  const pendingDocs = data.documents.filter((d) => d.review_status === 'menunggu');
  const openRevs = data.revisions.filter((r) => r.status !== 'selesai');
  const needAttention = data.students.filter(
    (s) => s.pending_documents > 0 || s.open_revisions > 0 || s.thesis_status === 'menunggu_pemeriksaan' || s.thesis_status === 'revisi',
  );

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
      key: 'progress',
      header: 'Progres',
      render: (r) => <div className="min-w-32"><ProgressBar value={r.progress} /></div>,
    },
    { key: 'open_revisions', header: 'Revisi Aktif', render: (r) => `${r.open_revisions} revisi` },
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
        <h1 className="text-2xl font-bold md:text-[32px] md:leading-10">Selamat Datang, {user?.name}</h1>
        <p className="mt-1 text-sm text-muted">Ringkasan progres mahasiswa bimbingan, dokumen masuk, dan revisi aktif.</p>
      </header>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Statistik dosen">
        <StatCard label="Mahasiswa Bimbingan" value={data.students.length} icon={IconUsers} tone="primary" />
        <StatCard label="Mahasiswa Aktif" value={activeCount} icon={IconCheck} tone="success" />
        <StatCard label="Menunggu Pemeriksaan" value={pendingDocs.length} icon={IconFile} tone="warning" />
        <StatCard label="Revisi Tertunda" value={openRevs.length} icon={IconRevision} tone="danger" />
      </section>

      {pendingDocs.length > 0 && (
        <section className="flex flex-col gap-3 rounded-card border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-amber-900">{pendingDocs.length} dokumen menunggu pemeriksaan Anda</p>
            <p className="text-sm text-amber-800">Segera tinjau dan berikan arahan agar mahasiswa dapat melanjutkan bab berikutnya.</p>
          </div>
          <Link to="/dosen/dokumen" className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto">Periksa Dokumen →</Button>
          </Link>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Mahasiswa yang Perlu Ditindaklanjuti</h2>
          <Link to="/dosen/mahasiswa" className="text-sm font-medium text-primary hover:underline">Lihat semua</Link>
        </div>
        <Table
          columns={columns}
          rows={needAttention}
          onRowClick={(r) => navigate(`/dosen/mahasiswa/${r.id}`)}
          empty="Semua mahasiswa bimbingan dalam kondisi aman."
        />
      </section>

      <section className="rounded-card border border-border bg-surface p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Catatan Bimbingan Terbaru</h2>
        {data.supervisions.length === 0 ? (
          <EmptyState title="Belum ada catatan bimbingan" />
        ) : (
          <ul className="divide-y divide-border">
            {data.supervisions.slice(0, 4).map((sv) => (
              <li key={sv.id} className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{sv.student_name} — {sv.topic}</p>
                  <p className="text-xs text-muted">{formatDate(sv.date)} · {sv.type}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={sv.status} />
                  <Link to={`/dosen/catatan/${sv.id}`} className="text-xs font-semibold text-primary hover:underline">
                    Beri arahan →
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
