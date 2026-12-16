import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  PageSkeleton,
  Select,
  StatusBadge,
  Textarea,
  useToast,
  IconDownload,
} from '../../components/ui/index.js';
import { revisionsApi, supervisionsApi } from '../../lib/api.js';
import { formatDate, formatDateTime } from '../../lib/format.js';
import { validateRevision } from '../../lib/validation.js';

export default function CatatanArahanPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [list, setList] = useState([]);
  const [selectedId, setSelectedId] = useState(id || '');
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [comment, setComment] = useState('');
  const [svStatus, setSvStatus] = useState('ditinjau');
  const [commentErr, setCommentErr] = useState('');
  const [withRevision, setWithRevision] = useState(false);
  const [rev, setRev] = useState({ title: '', chapter: '', priority: 'sedang', dueDate: '', description: '' });
  const [revErr, setRevErr] = useState({});
  const [saving, setSaving] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const items = await supervisionsApi.list();
      setList(items);
      const targetId = id || items[0]?.id || '';
      setSelectedId(targetId);
      if (targetId) {
        const d = await supervisionsApi.get(targetId);
        setDetail(d);
        setComment(d.lecturer_notes || '');
        setSvStatus(d.status === 'menunggu' ? 'ditinjau' : d.status);
      } else {
        setDetail(null);
      }
    } catch (e) {
      setError(e.message || 'Gagal memuat catatan bimbingan.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const changeSupervision = async (nextId) => {
    setSelectedId(nextId);
    if (!nextId) return;
    try {
      const d = await supervisionsApi.get(nextId);
      setDetail(d);
      setComment(d.lecturer_notes || '');
      setSvStatus(d.status === 'menunggu' ? 'ditinjau' : d.status);
    } catch (e) {
      toast(e.message || 'Gagal memuat detail bimbingan.', 'danger');
    }
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadList} />;
  if (!list.length) return <EmptyState title="Belum ada catatan bimbingan" description="Mahasiswa bimbingan belum mengirimkan catatan bimbingan." />;

  const submit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      setCommentErr('Komentar dan arahan wajib diisi.');
      return;
    }
    setCommentErr('');

    if (withRevision) {
      const rv = validateRevision({ ...rev, studentId: detail.student_id });
      setRevErr(rv);
      if (Object.keys(rv).length) return;
    }

    setSaving(true);
    try {
      await supervisionsApi.addComment(detail.id, { body: comment, status: svStatus });
      if (withRevision) {
        await revisionsApi.create({ ...rev, studentId: detail.student_id, supervisionId: detail.id });
      }
      toast(withRevision ? 'Arahan dan revisi baru berhasil disimpan.' : 'Komentar dan arahan berhasil disimpan.', 'success');
      setWithRevision(false);
      setRev({ title: '', chapter: '', priority: 'sedang', dueDate: '', description: '' });
      await changeSupervision(detail.id);
    } catch (err) {
      toast(err.message || 'Gagal menyimpan arahan.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Catatan dan Arahan</h1>
          <p className="mt-1 text-sm text-muted">Tinjau hasil diskusi mahasiswa, berikan arahan, atau tambahkan revisi baru.</p>
        </div>
        <div className="w-full sm:w-72">
          <Select
            aria-label="Pilih sesi bimbingan"
            options={list.map((s) => ({ value: s.id, label: `${s.student_name} — ${s.topic}` }))}
            value={selectedId}
            onChange={(e) => changeSupervision(e.target.value)}
          />
        </div>
      </header>

      {detail && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-4 rounded-card border border-border bg-surface p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={detail.status} />
              <span className="text-xs text-muted">{formatDate(detail.date)} · {detail.type}</span>
            </div>
            <div>
              <p className="text-xs font-medium text-muted">{detail.student_name} ({detail.student_nim})</p>
              <h2 className="mt-1 text-lg font-bold">{detail.topic}</h2>
            </div>
            <div className="border-t border-border pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Hasil Diskusi Mahasiswa</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{detail.discussion}</p>
            </div>
            {detail.attachment_url && (
              <a
                href={detail.attachment_url}
                className="inline-flex min-h-11 items-center gap-2 rounded-button border border-border px-4 text-sm font-semibold text-primary hover:bg-background"
              >
                <IconDownload size={16} />Unduh Lampiran Mahasiswa
              </a>
            )}
            {detail.comments?.length > 0 && (
              <div className="border-t border-border pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Riwayat Komentar</h3>
                <ul className="mt-2 space-y-2">
                  {detail.comments.map((c) => (
                    <li key={c.id} className="rounded-button bg-background p-3 text-sm">
                      <p className="text-xs font-semibold text-muted">{c.author_name} · {formatDateTime(c.created_at)}</p>
                      <p className="mt-1">{c.body}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <form onSubmit={submit} noValidate className="space-y-4 rounded-card border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Berikan Arahan Pembimbing</h2>
            <Textarea
              label="Komentar dan Arahan"
              required
              rows={4}
              placeholder="Tuliskan arahan perbaikan atau catatan tindak lanjut untuk mahasiswa..."
              value={comment}
              onChange={(e) => { setComment(e.target.value); setCommentErr(''); }}
              error={commentErr}
            />
            <Select
              label="Status Sesi Bimbingan"
              options={[
                { value: 'ditinjau', label: 'Ditinjau' },
                { value: 'selesai', label: 'Selesai' },
              ]}
              value={svStatus}
              onChange={(e) => setSvStatus(e.target.value)}
            />

            <label className="flex min-h-11 items-center gap-2 rounded-button border border-border bg-background px-3 text-sm font-medium">
              <input
                type="checkbox"
                checked={withRevision}
                onChange={(e) => setWithRevision(e.target.checked)}
                className="size-4 accent-primary"
              />
              Tambahkan revisi baru dari sesi ini
            </label>

            {withRevision && (
              <div className="space-y-4 rounded-card border border-border bg-background p-4">
                <Input label="Judul Revisi" required value={rev.title} onChange={(e) => setRev((f) => ({ ...f, title: e.target.value }))} error={revErr.title} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select label="Bab Terkait" placeholder="Pilih bab" options={['Bab 1', 'Bab 2', 'Bab 3', 'Bab 4', 'Bab 5', 'Daftar Pustaka']} required value={rev.chapter} onChange={(e) => setRev((f) => ({ ...f, chapter: e.target.value }))} error={revErr.chapter} />
                  <Select label="Prioritas" options={[{ value: 'tinggi', label: 'Tinggi' }, { value: 'sedang', label: 'Sedang' }, { value: 'rendah', label: 'Rendah' }]} value={rev.priority} onChange={(e) => setRev((f) => ({ ...f, priority: e.target.value }))} />
                </div>
                <Input label="Tenggat Pengerjaan" type="date" required value={rev.dueDate} onChange={(e) => setRev((f) => ({ ...f, dueDate: e.target.value }))} error={revErr.dueDate} />
                <Textarea label="Deskripsi Revisi" required rows={3} value={rev.description} onChange={(e) => setRev((f) => ({ ...f, description: e.target.value }))} error={revErr.description} />
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => navigate('/dosen/mahasiswa')}>Kembali</Button>
              <Button type="submit" loading={saving}>Simpan Arahan</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
