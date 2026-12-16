import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  PageSkeleton,
  ProgressBar,
  Select,
  StatusBadge,
  Textarea,
  useToast,
  IconPlus,
} from '../../components/ui/index.js';
import { revisionsApi, studentsApi } from '../../lib/api.js';
import { formatDate, supervisorRoleLabel } from '../../lib/format.js';
import { validateRevision } from '../../lib/validation.js';

const TABS = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'bimbingan', label: 'Riwayat Bimbingan' },
  { id: 'revisi', label: 'Daftar Revisi' },
  { id: 'dokumen', label: 'Dokumen Terbaru' },
];

export default function DetailMahasiswaPage() {
  const { id } = useParams();
  const toast = useToast();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('ringkasan');

  const [revModal, setRevModal] = useState(false);
  const [revForm, setRevForm] = useState({ title: '', chapter: '', dueDate: '', priority: 'sedang', description: '' });
  const [revErrors, setRevErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setStudent(await studentsApi.get(id));
    } catch (e) {
      setError(e.message || 'Gagal memuat detail mahasiswa.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!student) return <EmptyState title="Mahasiswa tidak ditemukan" />;

  const submitRevision = async (e) => {
    e.preventDefault();
    const payload = { ...revForm, studentId: student.id };
    const v = validateRevision(payload);
    setRevErrors(v);
    if (Object.keys(v).length) return;

    setSaving(true);
    try {
      await revisionsApi.create(payload);
      toast('Revisi baru berhasil ditambahkan.', 'success');
      setRevModal(false);
      setRevForm({ title: '', chapter: '', dueDate: '', priority: 'sedang', description: '' });
      await load();
    } catch (err) {
      toast(err.message || 'Gagal menambahkan revisi.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const openRevs = student.revisions.filter((r) => r.status !== 'selesai');
  const latestDoc = student.documents[0] || null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-muted">
            <Link to="/dosen/mahasiswa" className="text-primary hover:underline">Mahasiswa Bimbingan</Link> / {student.name}
          </p>
          <h1 className="mt-1 text-2xl font-bold">Detail Mahasiswa</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/dosen/mahasiswa"><Button variant="secondary">Kembali</Button></Link>
          <Button icon={IconPlus} onClick={() => setRevModal(true)}>Tambah Revisi</Button>
        </div>
      </header>

      <section className="rounded-card border border-border bg-surface p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold">{student.name}</h2>
              <StatusBadge status={student.thesis_status} />
            </div>
            <p className="text-xs text-muted">{student.nim} · {student.study_program} · {student.email}</p>
            <p className="text-sm font-medium">{student.thesis_title || 'Judul skripsi belum diisi'}</p>
            <p className="text-xs text-muted">
              {student.supervisors?.map((s) => `${supervisorRoleLabel(s.role)}: ${s.name}`).join(' · ')}
            </p>
          </div>
          <div className="w-full md:w-64">
            <ProgressBar value={student.progress} label="Progres mahasiswa" />
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2 border-b border-border pb-3" role="tablist" aria-label="Bagian detail mahasiswa">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ${
              tab === t.id ? 'bg-primary text-white' : 'bg-surface text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'ringkasan' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-4 rounded-card border border-border bg-surface p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Riwayat Bimbingan Terbaru</h3>
              <Link to="/dosen/catatan" className="text-sm font-medium text-primary hover:underline">Beri arahan</Link>
            </div>
            {!student.supervisions.length ? (
              <EmptyState title="Belum ada riwayat bimbingan" />
            ) : (
              <ul className="divide-y divide-border">
                {student.supervisions.slice(0, 4).map((sv) => (
                  <li key={sv.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">{sv.topic}</p>
                        <p className="text-xs text-muted">{formatDate(sv.date)} · {sv.type}</p>
                      </div>
                      <Link to={`/dosen/catatan/${sv.id}`} className="text-xs font-semibold text-primary hover:underline">Arahan →</Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="space-y-6">
            <section className="space-y-3 rounded-card border border-border bg-surface p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Dokumen Terbaru</h3>
              {!latestDoc ? (
                <EmptyState title="Belum ada dokumen diunggah" />
              ) : (
                <div className="flex flex-col gap-3 rounded-button border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{latestDoc.file_name} (v{latestDoc.version})</p>
                    <p className="text-xs text-muted">{formatDate(latestDoc.uploaded_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={latestDoc.review_status} />
                    <Link to={`/dosen/dokumen/${latestDoc.id}`}>
                      <Button variant="secondary">Periksa</Button>
                    </Link>
                  </div>
                </div>
              )}
            </section>

            <section className="space-y-3 rounded-card border border-border bg-surface p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Revisi Belum Selesai ({openRevs.length})</h3>
                <button type="button" onClick={() => setTab('revisi')} className="text-sm font-medium text-primary hover:underline">Lihat semua</button>
              </div>
              {!openRevs.length ? (
                <p className="text-sm text-muted">Tidak ada revisi tertunda.</p>
              ) : (
                <ul className="space-y-2">
                  {openRevs.slice(0, 3).map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-2 rounded-button bg-background p-3 text-sm">
                      <span className="truncate font-medium">{r.title}</span>
                      <StatusBadge status={r.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {tab === 'bimbingan' && (
        <section className="space-y-3 rounded-card border border-border bg-surface p-6 shadow-sm">
          {!student.supervisions.length ? (
            <EmptyState title="Belum ada sesi bimbingan" />
          ) : (
            <ul className="divide-y divide-border">
              {student.supervisions.map((sv) => (
                <li key={sv.id} className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={sv.status} />
                      <span className="text-xs text-muted">{formatDate(sv.date)} · {sv.type}</span>
                    </div>
                    <p className="mt-1 font-semibold">{sv.topic}</p>
                    <p className="text-sm text-muted">{sv.discussion}</p>
                  </div>
                  <Link to={`/dosen/catatan/${sv.id}`}><Button variant="secondary">Beri Arahan</Button></Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'revisi' && (
        <section className="space-y-3 rounded-card border border-border bg-surface p-6 shadow-sm">
          {!student.revisions.length ? (
            <EmptyState title="Belum ada revisi" />
          ) : (
            <ul className="divide-y divide-border">
              {student.revisions.map((r) => (
                <li key={r.id} className="flex flex-col justify-between gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={r.status} />
                      <StatusBadge status={r.priority} />
                      <span className="text-xs text-muted">{r.chapter} · Tenggat {formatDate(r.due_date)}</span>
                    </div>
                    <p className="mt-1 font-semibold">{r.title}</p>
                    <p className="text-sm text-muted">{r.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'dokumen' && (
        <section className="space-y-3 rounded-card border border-border bg-surface p-6 shadow-sm">
          {!student.documents.length ? (
            <EmptyState title="Belum ada dokumen diunggah" />
          ) : (
            <ul className="divide-y divide-border">
              {student.documents.map((d) => (
                <li key={d.id} className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-semibold">{d.file_name} (v{d.version})</p>
                    <p className="text-xs text-muted">Diunggah {formatDate(d.uploaded_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={d.review_status} />
                    <Link to={`/dosen/dokumen/${d.id}`}><Button variant="secondary">Periksa →</Button></Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Modal
        open={revModal}
        onClose={() => setRevModal(false)}
        title={`Tambah Revisi untuk ${student.name}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRevModal(false)}>Batal</Button>
            <Button type="submit" form="add-rev-detail" loading={saving}>Simpan Revisi</Button>
          </>
        }
      >
        <form id="add-rev-detail" onSubmit={submitRevision} noValidate className="space-y-4">
          <Input label="Judul Revisi" required value={revForm.title} onChange={(e) => setRevForm((f) => ({ ...f, title: e.target.value }))} error={revErrors.title} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Bab Terkait" placeholder="Pilih bab" options={['Bab 1', 'Bab 2', 'Bab 3', 'Bab 4', 'Bab 5', 'Daftar Pustaka']} required value={revForm.chapter} onChange={(e) => setRevForm((f) => ({ ...f, chapter: e.target.value }))} error={revErrors.chapter} />
            <Select label="Prioritas" options={[{ value: 'tinggi', label: 'Tinggi' }, { value: 'sedang', label: 'Sedang' }, { value: 'rendah', label: 'Rendah' }]} value={revForm.priority} onChange={(e) => setRevForm((f) => ({ ...f, priority: e.target.value }))} />
          </div>
          <Input label="Tenggat Pengerjaan" type="date" required value={revForm.dueDate} onChange={(e) => setRevForm((f) => ({ ...f, dueDate: e.target.value }))} error={revErrors.dueDate} />
          <Textarea label="Deskripsi Revisi" required value={revForm.description} onChange={(e) => setRevForm((f) => ({ ...f, description: e.target.value }))} error={revErrors.description} />
        </form>
      </Modal>
    </div>
  );
}
