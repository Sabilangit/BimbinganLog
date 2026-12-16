import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  EmptyState,
  ErrorState,
  FileUpload,
  PageSkeleton,
  StatusBadge,
  Table,
  useToast,
  IconDownload,
  IconUpload,
} from '../../components/ui/index.js';
import { documentsApi } from '../../lib/api.js';
import { formatDate, formatDateTime } from '../../lib/format.js';
import { useApp } from '../../lib/store.jsx';

export default function DokumenPage() {
  const { refreshUser } = useApp();
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await documentsApi.list());
    } catch (e) {
      setError(e.message || 'Gagal memuat daftar dokumen.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const latestVersion = rows.reduce((max, d) => Math.max(max, Number(d.version || 0)), 0);
  const docsWithComments = rows.filter((d) => d.lecturer_note || d.comments?.length);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setFileError('Pilih file PDF atau DOCX terlebih dahulu.');
      return;
    }
    setFileError('');
    setUploading(true);
    try {
      await documentsApi.upload(file);
      setFile(null);
      await Promise.all([load(), refreshUser()]);
      toast('Dokumen versi terbaru berhasil diunggah.', 'success');
    } catch (err) {
      toast(err.message || 'Gagal mengunggah dokumen.', 'danger');
    } finally {
      setUploading(false);
    }
  };

  const columns = [
    { key: 'file_name', header: 'Nama Dokumen', render: (r) => <span className="font-medium">{r.file_name}</span> },
    {
      key: 'version',
      header: 'Versi',
      render: (r) => (
        <span className="inline-flex items-center gap-2 font-semibold">
          v{r.version}
          {r.version === latestVersion && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">Terbaru</span>
          )}
        </span>
      ),
    },
    { key: 'uploaded_at', header: 'Tanggal Upload', render: (r) => formatDate(r.uploaded_at) },
    { key: 'review_status', header: 'Status', render: (r) => <StatusBadge status={r.review_status} /> },
    {
      key: 'actions',
      header: 'Aksi',
      render: (r) => (
        <a
          href={`/api/documents/${r.id}/download`}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-button border border-border px-3 text-xs font-semibold text-ink hover:bg-background"
        >
          <IconDownload size={14} />Unduh
        </a>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Dokumen Skripsi</h1>
        <p className="mt-1 text-sm text-muted">Unggah naskah skripsi terbaru dan pantau status pemeriksaan dari pembimbing.</p>
      </header>

      <form onSubmit={handleUpload} className="space-y-4 rounded-card border border-border bg-surface p-6 shadow-sm">
        <FileUpload
          label="Unggah Dokumen Skripsi (Versi Baru)"
          value={file}
          onChange={(f) => { setFile(f); setFileError(''); }}
          error={fileError}
          required
        />
        <div className="flex justify-end">
          <Button type="submit" icon={IconUpload} loading={uploading} className="w-full sm:w-auto">
            Upload Versi Terbaru
          </Button>
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Riwayat Versi Dokumen</h2>
        <Table columns={columns} rows={rows} empty="Belum ada dokumen yang diunggah." />
      </section>

      <section className="space-y-3 rounded-card border border-border bg-surface p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Catatan Pemeriksaan Dosen</h2>
        {docsWithComments.length === 0 ? (
          <EmptyState title="Belum ada catatan pemeriksaan" description="Catatan atau komentar pembimbing akan tampil setelah dokumen diperiksa." />
        ) : (
          <ul className="space-y-4">
            {docsWithComments.map((d) => (
              <li key={d.id} className="rounded-card border border-border bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{d.file_name} (v{d.version})</p>
                  <StatusBadge status={d.review_status} />
                </div>
                {d.lecturer_note && (
                  <p className="mt-2 text-sm text-ink">“{d.lecturer_note}”</p>
                )}
                {d.comments?.length > 0 && (
                  <ul className="mt-3 space-y-2 border-t border-border pt-3">
                    {d.comments.map((c) => (
                      <li key={c.id} className="text-xs text-muted">
                        <span className="font-semibold text-ink">{c.author_name}</span> ({formatDateTime(c.created_at)}): {c.body}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
