import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  EmptyState,
  ErrorState,
  PageSkeleton,
  ProgressBar,
  StatCard,
  StatusBadge,
  IconBook,
  IconCheck,
  IconPlus,
  IconRevision,
  IconAlert,
} from '../../components/ui/index.js';
import { documentsApi, revisionsApi, supervisionsApi } from '../../lib/api.js';
import { formatDate, formatDeadlineHint, supervisorRoleLabel } from '../../lib/format.js';
import { useApp } from '../../lib/store.jsx';

export default function MahasiswaDashboardPage() {
  const { user } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [supervisions, revisions, documents] = await Promise.all([
        supervisionsApi.list(),
        revisionsApi.list(),
        documentsApi.list(),
      ]);
      setData({ supervisions, revisions, documents });
    } catch (e) {
      setError(e.message || 'Gagal memuat dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const firstName = user?.name?.split(' ')[0] || 'Mahasiswa';
  const supervisors = user?.supervisors || [];
  const openRevs = data.revisions.filter((r) => r.status !== 'selesai');
  const doneRevs = data.revisions.filter((r) => r.status === 'selesai');
  const nearestRev = openRevs[0] || null;
  const recentFeed = [
    ...data.supervisions.slice(0, 3).map((s) => ({
      id: `sv-${s.id}`,
      title: `Bimbingan: ${s.topic}`,
      meta: `${formatDate(s.date)} · ${s.lecturer}`,
      status: s.status,
      to: `/mahasiswa/bimbingan/${s.id}`,
    })),
    ...data.documents.slice(0, 2).map((d) => ({
      id: `doc-${d.id}`,
      title: `Upload ${d.file_name} (v${d.version})`,
      meta: formatDate(d.uploaded_at),
      status: d.review_status,
      to: '/mahasiswa/dokumen',
    })),
  ].slice(0, 4);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-[32px] md:leading-10">Selamat Datang, {firstName}!</h1>
          <p className="mt-1 text-sm text-muted">Pantau progres skripsi, catat bimbingan, dan selesaikan revisi tepat waktu.</p>
        </div>
        <Link to="/mahasiswa/catatan" className="w-full sm:w-auto">
          <Button icon={IconPlus} className="w-full sm:w-auto">Catat Bimbingan</Button>
        </Link>
      </header>

      <section className="rounded-card border border-border bg-surface p-6 shadow-sm" aria-label="Progres skripsi">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={user?.thesis_status || 'aktif'} />
              <span className="text-xs font-medium text-muted">NIM {user?.nim} · {user?.study_program}</span>
            </div>
            <h2 className="text-lg font-semibold leading-snug">
              {user?.thesis_title || 'Judul skripsi belum ditetapkan'}
            </h2>
            <p className="text-sm text-muted">
              {supervisors.length > 0
                ? supervisors.map((s) => `${supervisorRoleLabel(s.role)}: ${s.name}`).join(' · ')
                : 'Belum ada dosen pembimbing ditugaskan.'}
            </p>
          </div>
          <div className="w-full shrink-0 md:w-64">
            <div className="mb-1 flex items-center justify-between text-xs font-medium text-muted">
              <span>Progres Skripsi</span>
              <span>Target 100%</span>
            </div>
            <ProgressBar value={user?.progress ?? 0} label="Progres skripsi" />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Statistik bimbingan">
        <StatCard label="Total Bimbingan" value={data.supervisions.length} icon={IconBook} tone="primary" />
        <StatCard label="Revisi Belum Selesai" value={openRevs.length} icon={IconRevision} tone="warning" />
        <StatCard label="Revisi Selesai" value={doneRevs.length} icon={IconCheck} tone="success" />
        <StatCard
          label="Tenggat Terdekat"
          value={nearestRev ? formatDeadlineHint(nearestRev.due_date) : 'Tidak ada'}
          icon={IconAlert}
          tone={nearestRev ? 'danger' : 'info'}
          hint={nearestRev ? nearestRev.chapter : 'Semua revisi selesai'}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-card border border-border bg-surface p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Aktivitas Terbaru</h2>
            <Link to="/mahasiswa/bimbingan" className="shrink-0 text-sm font-medium text-primary hover:underline">Lihat semua</Link>
          </div>
          {recentFeed.length === 0 ? (
            <EmptyState title="Belum ada aktivitas" description="Mulai catat sesi bimbingan pertama Anda." />
          ) : (
            <ul className="divide-y divide-border">
              {recentFeed.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <Link to={item.to} className="flex items-start justify-between gap-3 rounded-button p-1 hover:bg-background">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="truncate text-xs text-muted">{item.meta}</p>
                    </div>
                    <span className="shrink-0"><StatusBadge status={item.status} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="min-w-0 rounded-card border border-border bg-surface p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Perlu Anda Selesaikan</h2>
            <Link to="/mahasiswa/revisi" className="text-sm font-medium text-primary hover:underline">Semua revisi</Link>
          </div>
          {!nearestRev ? (
            <EmptyState title="Tidak ada revisi aktif" description="Seluruh catatan revisi telah selesai dikerjakan." />
          ) : (
            <div className="space-y-4 rounded-card border border-border bg-background p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={nearestRev.priority} label={`Prioritas ${nearestRev.priority}`} />
                <StatusBadge status={nearestRev.status} />
              </div>
              <div>
                <h3 className="break-words text-base font-semibold">{nearestRev.title}</h3>
                <p className="mt-1 text-xs font-medium text-muted">
                  {nearestRev.chapter} · Tenggat {formatDate(nearestRev.due_date)} ({formatDeadlineHint(nearestRev.due_date)})
                </p>
                <p className="mt-2 break-words text-sm text-muted">{nearestRev.description}</p>
              </div>
              <div className="flex justify-end">
                <Link to="/mahasiswa/revisi">
                  <Button variant="secondary">Lihat Revisi</Button>
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
