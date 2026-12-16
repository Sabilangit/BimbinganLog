import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  PageSkeleton,
  StatusBadge,
  useToast,
  IconSearch,
} from '../../components/ui/index.js';
import { revisionsApi } from '../../lib/api.js';
import { formatDate, formatDeadlineHint } from '../../lib/format.js';

const TABS = [
  { key: '', label: 'Semua' },
  { key: 'belum_dikerjakan', label: 'Belum Dikerjakan' },
  { key: 'sedang_dikerjakan', label: 'Sedang Dikerjakan' },
  { key: 'menunggu_pemeriksaan', label: 'Menunggu Pemeriksaan' },
  { key: 'selesai', label: 'Selesai' },
];

const STUDENT_STATUS_CHOICES = [
  { value: 'belum_dikerjakan', label: 'Belum Dikerjakan' },
  { value: 'sedang_dikerjakan', label: 'Sedang Dikerjakan' },
  { value: 'menunggu_pemeriksaan', label: 'Menunggu Pemeriksaan' },
];

export default function RevisiPage() {
  const { globalSearch } = useOutletContext() || {};
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await revisionsApi.list());
    } catch (e) {
      setError(e.message || 'Gagal memuat daftar revisi.');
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
    if (tab && r.status !== tab) return false;
    if (q && !`${r.title} ${r.chapter} ${r.description}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const openModal = (rev) => {
    setSelected(rev);
    setNextStatus(rev.status === 'selesai' ? 'menunggu_pemeriksaan' : rev.status);
  };

  const saveStatus = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await revisionsApi.updateStatus(selected.id, nextStatus);
      setRows((prev) => prev.map((r) => (r.id === selected.id ? { ...r, status: nextStatus } : r)));
      toast('Status revisi berhasil diperbarui.', 'success');
      setSelected(null);
    } catch (e) {
      toast(e.message || 'Gagal mengubah status revisi.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Revisi Saya</h1>
        <p className="mt-1 text-sm text-muted">Pantau catatan revisi dari dosen pembimbing dan perbarui progres pengerjaannya.</p>
      </header>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter status revisi">
        {TABS.map((t) => {
          const count = t.key ? rows.filter((r) => r.status === t.key).length : rows.length;
          const active = tab === t.key;
          return (
            <button
              key={t.key || 'all'}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.key)}
              className={`min-h-10 rounded-full border px-4 text-xs font-semibold transition-colors ${
                active
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-surface text-muted hover:text-ink'
              }`}
            >
              {t.label} ({count})
            </button>
          );
        })}
      </div>

      <Input
        icon={IconSearch}
        placeholder="Cari judul atau bab revisi..."
        aria-label="Cari revisi"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {filtered.length === 0 ? (
        <EmptyState title="Tidak ada data revisi" description="Tidak ditemukan revisi yang sesuai dengan pencarian atau filter Anda." />
      ) : (
        <ul className="space-y-4">
          {filtered.map((rev) => (
            <li key={rev.id} className="rounded-card border border-border bg-surface p-5 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={rev.status} />
                    <StatusBadge status={rev.priority} label={`Prioritas ${rev.priority}`} />
                    <span className="text-xs font-medium text-muted">{rev.chapter}</span>
                  </div>
                  <h2 className="text-lg font-semibold">{rev.title}</h2>
                  <p className="text-sm text-muted">{rev.description}</p>
                  <p className="text-xs text-muted">
                    Dosen: {rev.lecturer_name} · Diberikan {formatDate(rev.given_at)} · Tenggat {formatDate(rev.due_date)} ({formatDeadlineHint(rev.due_date)})
                  </p>
                </div>
                <div className="shrink-0">
                  <Button variant="secondary" onClick={() => openModal(rev)} className="w-full md:w-auto">
                    Lihat & Ubah Status →
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Detail & Status Revisi"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Batal</Button>
            {selected?.status !== 'selesai' && (
              <Button loading={saving} onClick={saveStatus}>Simpan Status</Button>
            )}
          </>
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              <StatusBadge status={selected.priority} label={`Prioritas ${selected.priority}`} />
            </div>
            <div>
              <h3 className="text-base font-semibold">{selected.title}</h3>
              <p className="mt-1 text-xs text-muted">{selected.chapter} · Tenggat {formatDate(selected.due_date)} · {selected.lecturer_name}</p>
              <p className="mt-3 text-sm leading-relaxed text-ink">{selected.description}</p>
            </div>
            {selected.status === 'selesai' ? (
              <p className="rounded-button bg-green-50 p-3 text-sm text-green-800">
                Revisi ini telah disetujui dan ditandai Selesai oleh dosen pembimbing.
              </p>
            ) : (
              <fieldset className="space-y-2 border-t border-border pt-4">
                <legend className="text-sm font-semibold">Ubah Status Pengerjaan</legend>
                <div className="space-y-2">
                  {STUDENT_STATUS_CHOICES.map((opt) => (
                    <label key={opt.value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-button border border-border px-3 hover:bg-background">
                      <input
                        type="radio"
                        name="revisionStatus"
                        value={opt.value}
                        checked={nextStatus === opt.value}
                        onChange={() => setNextStatus(opt.value)}
                        className="size-4 accent-primary"
                      />
                      <span className="flex-1 text-sm font-medium">{opt.label}</span>
                      <StatusBadge status={opt.value} />
                    </label>
                  ))}
                </div>
                <p className="text-xs text-muted">Status "Selesai" ditetapkan oleh dosen pembimbing setelah pemeriksaan.</p>
              </fieldset>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
