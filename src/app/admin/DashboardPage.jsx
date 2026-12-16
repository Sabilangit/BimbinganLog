import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  EmptyState,
  ErrorState,
  PageSkeleton,
  StatCard,
  useToast,
  IconBook,
  IconCheck,
  IconDownload,
  IconUser,
  IconUsers,
} from '../../components/ui/index.js';
import { adminApi, studentsApi } from '../../lib/api.js';
import { actionLabel, exportCsv, formatDateTime } from '../../lib/format.js';

export default function AdminDashboardPage() {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [st, act, studs] = await Promise.all([
        adminApi.stats(),
        adminApi.activity(),
        studentsApi.list(),
      ]);
      setStats(st);
      setActivity(act);
      setStudents(studs);
    } catch (e) {
      setError(e.message || 'Gagal memuat dashboard admin.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const maxBucket = Math.max(1, ...(stats.progressDistribution || []).map((b) => b.count));
  const maxMonth = Math.max(1, ...(stats.monthlySupervisions || []).map((m) => m.count));

  const downloadReport = () => {
    exportCsv(
      'laporan-progres-bimbinganlog.csv',
      ['NIM', 'Nama Mahasiswa', 'Program Studi', 'Progres (%)', 'Status Skripsi', 'Total Bimbingan', 'Revisi Aktif'],
      students.map((s) => [s.nim, s.name, s.study_program, s.progress, s.thesis_status, s.total_supervisions, s.open_revisions]),
    );
    toast('Laporan progres berhasil diunduh.', 'success');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-[32px] md:leading-10">Dashboard Program Studi</h1>
          <p className="mt-1 text-sm text-muted">Ringkasan data mahasiswa, dosen pembimbing, dan aktivitas bimbingan skripsi.</p>
        </div>
        <Button icon={IconDownload} onClick={downloadReport} className="w-full sm:w-auto">Unduh Laporan</Button>
      </header>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Statistik program studi">
        <StatCard label="Total Mahasiswa" value={stats.totalStudents} icon={IconUsers} tone="primary" />
        <StatCard label="Dosen Pembimbing" value={stats.totalLecturers} icon={IconUser} tone="info" />
        <StatCard label="Total Bimbingan" value={stats.totalSupervisions} icon={IconBook} tone="warning" />
        <StatCard label="Mahasiswa Aktif" value={stats.activeStudents} icon={IconCheck} tone="success" />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-card border border-border bg-surface p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Distribusi Progres Skripsi</h2>
          <p className="mt-1 text-xs text-muted">Sebaran capaian progres seluruh mahasiswa.</p>
          <ul className="mt-5 space-y-4">
            {stats.progressDistribution.map((b) => {
              const width = Math.round((b.count / maxBucket) * 100);
              return (
                <li key={b.label} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{b.label}</span>
                    <span className="text-muted">{b.count} mahasiswa</span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-background">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${width}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-card border border-border bg-surface p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Aktivitas Bimbingan (6 Bulan)</h2>
          <p className="mt-1 text-xs text-muted">Jumlah sesi bimbingan yang tercatat setiap bulan.</p>
          <div className="mt-6 flex h-48 items-end justify-between gap-3 pt-4" role="img" aria-label="Grafik batang jumlah bimbingan 6 bulan terakhir">
            {stats.monthlySupervisions.map((m, idx) => {
              const pct = Math.max(8, Math.round((m.count / maxMonth) * 100));
              const isLast = idx === stats.monthlySupervisions.length - 1;
              return (
                <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-semibold text-muted">{m.count}</span>
                  <div className="flex h-32 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-10 rounded-t-button transition-all ${isLast ? 'bg-primary' : 'bg-primary/30'}`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-muted">{m.month}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col justify-between gap-4 rounded-card border border-amber-200 bg-amber-50 p-6">
          <div>
            <p className="text-2xl font-bold text-amber-900">{stats.inactiveStudents} Mahasiswa</p>
            <p className="mt-1 text-sm text-amber-800">Belum aktif bimbingan atau belum memiliki judul/pembimbing aktif.</p>
          </div>
          <div>
            <Link to="/admin/monitoring">
              <Button variant="secondary">Lihat Monitoring →</Button>
            </Link>
          </div>
        </section>

        <section className="rounded-card border border-border bg-surface p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Aktivitas Terbaru</h2>
            <Link to="/admin/aktivitas" className="text-sm font-medium text-primary hover:underline">Lihat semua</Link>
          </div>
          {activity.length === 0 ? (
            <EmptyState title="Belum ada aktivitas tercatat" />
          ) : (
            <ul className="divide-y divide-border">
              {activity.slice(0, 4).map((a) => (
                <li key={a.id} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-sm font-medium">{a.detail || actionLabel(a.action)}</p>
                  <p className="text-xs text-muted">{a.actor_name} · {formatDateTime(a.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
