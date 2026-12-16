import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Button,
  EmptyState,
  ErrorState,
  PageSkeleton,
  StatusBadge,
  Textarea,
  useToast,
  IconCheck,
  IconDownload,
} from '../../components/ui/index.js';
import { documentsApi } from '../../lib/api.js';
import { formatDate, formatDateTime, supervisorRoleLabel } from '../../lib/format.js';
import { validateDocumentReview } from '../../lib/validation.js';

export default function PemeriksaanDokumenPage() {
  const { id } = useParams();
  const toast = useToast();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(100);
  const [comment, setComment] = useState('');
  const [commentErr, setCommentErr] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await documentsApi.get(id);
      setDoc(data);
    } catch (e) {
      setError(e.message || 'Gagal memuat dokumen.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!doc) return <EmptyState title="Dokumen tidak ditemukan" />;

  const isPrimarySupervisor = doc.my_supervisor_role === 'pembimbing_1';

  const submitReview = async (decision) => {
    const v = validateDocumentReview({ comment });
    setCommentErr(v.comment || '');
    if (v.comment) return;

    setSaving(true);
    try {
      await documentsApi.review(doc.id, { decision, comment });
      toast(
        decision === 'disetujui' ? 'Dokumen berhasil disetujui.' : 'Permintaan revisi dokumen telah dikirim.',
        'success',
      );
      setComment('');
      await load();
    } catch (err) {
      toast(err.message || 'Gagal menyimpan hasil pemeriksaan.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const submitCommentOnly = async () => {
    const v = validateDocumentReview({ comment });
    setCommentErr(v.comment || '');
    if (v.comment) return;

    setSaving(true);
    try {
      await documentsApi.addComment(doc.id, comment);
      toast('Komentar berhasil dikirim ke mahasiswa.', 'success');
      setComment('');
      await load();
    } catch (err) {
      toast(err.message || 'Gagal mengirim komentar.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-muted">
            <Link to="/dosen/dokumen" className="text-primary hover:underline">Dokumen Mahasiswa</Link> / {doc.file_name}
          </p>
          <h1 className="mt-1 text-2xl font-bold">Pemeriksaan Dokumen</h1>
        </div>
        <Link to="/dosen/dokumen"><Button variant="secondary">Kembali</Button></Link>
      </header>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="flex flex-col rounded-card border border-border bg-surface shadow-sm lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <p className="truncate text-sm font-semibold">{doc.file_name}</p>
            <div className="flex items-center gap-2">
              <Button variant="secondary" className="min-h-9 px-3" aria-label="Perkecil pratinjau" onClick={() => setZoom((z) => Math.max(75, z - 10))}>-</Button>
              <span className="w-12 text-center text-xs font-semibold">{zoom}%</span>
              <Button variant="secondary" className="min-h-9 px-3" aria-label="Perbesar pratinjau" onClick={() => setZoom((z) => Math.min(140, z + 10))}>+</Button>
            </div>
          </div>

          <div className="flex-1 overflow-auto bg-background p-6">
            <div
              className="mx-auto max-w-xl rounded-card border border-border bg-surface p-8 shadow-sm transition-transform"
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Pratinjau Naskah · Versi {doc.version}</p>
              <h2 className="mt-3 text-lg font-bold">{doc.thesis_title || 'Naskah Skripsi'}</h2>
              <p className="mt-1 text-sm text-muted">Oleh: {doc.student_name} (NIM {doc.student_nim}) · {doc.study_program}</p>
              <hr className="my-4 border-border" />
              <p className="text-sm leading-relaxed text-ink">
                File <strong>{doc.file_name}</strong> diunggah pada {formatDate(doc.uploaded_at)}. Gunakan tombol unduh di bawah untuk membaca naskah lengkap secara lokal pada perangkat Anda.
              </p>
              <div className="mt-6">
                <a
                  href={`/api/documents/${doc.id}/download`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-button border border-border px-4 text-sm font-semibold text-primary hover:bg-background"
                >
                  <IconDownload size={16} />Unduh Dokumen Lengkap
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-5 rounded-card border border-border bg-surface p-6 shadow-sm lg:col-span-2">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Informasi Dokumen</h2>
              <StatusBadge status={doc.review_status} />
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-2"><dt className="text-muted">Mahasiswa</dt><dd className="font-medium">{doc.student_name}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted">NIM</dt><dd className="font-medium">{doc.student_nim}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted">Versi</dt><dd className="font-medium">v{doc.version}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted">Diunggah</dt><dd className="font-medium">{formatDate(doc.uploaded_at)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted">Peran Anda</dt><dd className="font-medium">{supervisorRoleLabel(doc.my_supervisor_role)}</dd></div>
            </dl>
          </div>

          {!isPrimarySupervisor && (
            <p className="rounded-button border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
              Anda terdaftar sebagai Pembimbing 2. Anda dapat memberikan komentar; status final dokumen ditentukan oleh Pembimbing 1.
            </p>
          )}

          <div className="space-y-3 border-t border-border pt-4">
            <Textarea
              label="Komentar Pemeriksaan"
              required
              rows={4}
              placeholder="Tuliskan catatan pemeriksaan atau alasan persetujuan/revisi..."
              value={comment}
              onChange={(e) => { setComment(e.target.value); setCommentErr(''); }}
              error={commentErr}
            />
            {isPrimarySupervisor ? (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button icon={IconCheck} loading={saving} onClick={() => submitReview('disetujui')} className="flex-1">
                  Setujui Dokumen
                </Button>
                <Button variant="danger" loading={saving} onClick={() => submitReview('perlu_revisi')} className="flex-1">
                  Minta Revisi
                </Button>
              </div>
            ) : (
              <Button loading={saving} onClick={submitCommentOnly} className="w-full">
                Kirim Komentar
              </Button>
            )}
          </div>

          {doc.comments?.length > 0 && (
            <div className="border-t border-border pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Riwayat Komentar</h3>
              <ul className="mt-3 space-y-2">
                {doc.comments.map((c) => (
                  <li key={c.id} className="rounded-button bg-background p-3 text-sm">
                    <p className="text-xs font-semibold text-muted">{c.author_name} · {formatDateTime(c.created_at)}</p>
                    <p className="mt-1">{c.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
