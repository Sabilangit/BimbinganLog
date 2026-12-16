import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Button,
  EmptyState,
  ErrorState,
  PageSkeleton,
  StatusBadge,
  IconDownload,
} from '../../components/ui/index.js';
import { supervisionsApi } from '../../lib/api.js';
import { formatDate, formatDateTime, supervisorRoleLabel } from '../../lib/format.js';

export default function BimbinganDetailPage() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await supervisionsApi.get(id);
      setItem(data);
    } catch (e) {
      setError(e.message || 'Gagal memuat detail bimbingan.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!item) return <EmptyState title="Data bimbingan tidak ditemukan" />;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-muted">
            <Link to="/mahasiswa/bimbingan" className="text-primary hover:underline">Bimbingan Saya</Link> / Detail Bimbingan
          </p>
          <h1 className="mt-1 text-2xl font-bold">Detail Bimbingan</h1>
        </div>
        <Link to="/mahasiswa/bimbingan">
          <Button variant="secondary">Kembali</Button>
        </Link>
      </header>

      <section className="rounded-card border border-border bg-surface p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={item.status} />
          <span className="text-sm text-muted">{formatDate(item.date)} · {item.type} · {item.lecturer}</span>
        </div>
        <h2 className="mt-3 text-xl font-bold">{item.topic}</h2>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-card border border-border bg-surface p-6 shadow-sm">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">Hasil Diskusi</h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{item.discussion}</p>
          </div>
          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">Arahan Dosen</h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">
              {item.lecturer_notes || 'Belum ada arahan tertulis dari dosen pembimbing.'}
            </p>
          </div>
          {item.attachment_url && (
            <div className="border-t border-border pt-4">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">Dokumen Pendukung</h3>
              <a
                href={item.attachment_url}
                className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-button border border-border px-4 text-sm font-semibold text-primary hover:bg-background"
              >
                <IconDownload size={16} />Unduh Lampiran
              </a>
            </div>
          )}

          {item.comments?.length > 0 && (
            <div className="border-t border-border pt-4">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">Komentar Pembimbing</h3>
              <ul className="mt-3 space-y-3">
                {item.comments.map((c) => (
                  <li key={c.id} className="rounded-button bg-background p-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-muted">
                      <span className="font-semibold text-ink">{c.author_name}</span>
                      <span>{formatDateTime(c.created_at)}</span>
                    </div>
                    <p className="mt-1 text-sm">{c.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="rounded-card border border-border bg-surface p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Revisi Terkait</h3>
            <Link to="/mahasiswa/revisi" className="text-sm font-medium text-primary hover:underline">Kelola revisi</Link>
          </div>
          {!item.revisions?.length ? (
            <EmptyState title="Tidak ada revisi terkait" description="Belum ada revisi yang ditautkan ke sesi bimbingan ini." />
          ) : (
            <ul className="space-y-3">
              {item.revisions.map((r) => (
                <li key={r.id} className="rounded-card border border-border bg-background p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={r.status} />
                    <StatusBadge status={r.priority} />
                  </div>
                  <p className="mt-2 font-semibold">{r.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {r.chapter} · Tenggat {formatDate(r.due_date)} · {supervisorRoleLabel(r.lecturer_name) && r.lecturer_name}
                  </p>
                  <p className="mt-2 text-sm text-muted">{r.description}</p>
                  <div className="mt-3 flex justify-end">
                    <Link to="/mahasiswa/revisi">
                      <Button variant="secondary">Buka Revisi</Button>
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
