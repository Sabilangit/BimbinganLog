import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  EmptyState,
  ErrorState,
  Input,
  PageSkeleton,
  Select,
  StatusBadge,
  IconSearch,
} from '../../components/ui/index.js';
import { adminApi } from '../../lib/api.js';
import { ROLE_LABEL } from '../../lib/auth.js';
import { actionLabel, formatDateTime } from '../../lib/format.js';

const ACTION_OPTS = [
  { value: '', label: 'Semua Aktivitas' },
  { value: 'login', label: 'Login' },
  { value: 'catatan_baru', label: 'Catatan Baru' },
  { value: 'upload_dokumen', label: 'Upload Dokumen' },
  { value: 'tambah_revisi', label: 'Tambah Revisi' },
  { value: 'ubah_status_revisi', label: 'Ubah Status Revisi' },
  { value: 'setujui_dokumen', label: 'Persetujuan Dokumen' },
];

const ACTION_TONE = {
  login: 'neutral',
  catatan_baru: 'info',
  upload_dokumen: 'warning',
  tambah_revisi: 'danger',
  ubah_status_revisi: 'info',
  setujui_dokumen: 'success',
};

export default function AktivitasPage() {
  const { globalSearch } = useOutletContext() || {};
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await adminApi.activity());
    } catch (e) {
      setError(e.message || 'Gagal memuat aktivitas sistem.');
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
    if (action && r.action !== action) return false;
    if (q && !`${r.detail || ''} ${r.actor_name}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Aktivitas Sistem</h1>
        <p className="mt-1 text-sm text-muted">Linimasa seluruh aksi pengguna di BimbinganLog secara real-time.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input icon={IconSearch} placeholder="Cari aktivitas atau nama pengguna..." aria-label="Cari aktivitas sistem" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select aria-label="Filter jenis aktivitas" options={ACTION_OPTS} value={action} onChange={(e) => setAction(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Tidak ada data aktivitas" description="Tidak ada riwayat aktivitas yang sesuai dengan filter." />
      ) : (
        <section className="rounded-card border border-border bg-surface p-6 shadow-sm">
          <ul className="divide-y divide-border">
            {filtered.map((item) => (
              <li key={item.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={item.action} label={actionLabel(item.action)} tone={ACTION_TONE[item.action] || 'neutral'} />
                    <span className="text-xs font-medium text-muted">
                      {item.actor_name} ({ROLE_LABEL[item.actor_role] || item.actor_role})
                    </span>
                  </div>
                  <p className="text-sm font-medium">{item.detail || actionLabel(item.action)}</p>
                </div>
                <time className="shrink-0 text-xs text-muted">{formatDateTime(item.created_at)}</time>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
