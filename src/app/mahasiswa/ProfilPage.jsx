import { useState } from 'react';
import {
  Button,
  Input,
  Modal,
  ProfileCard,
  StatusBadge,
  Textarea,
  useToast,
  IconEdit,
} from '../../components/ui/index.js';
import { authApi } from '../../lib/api.js';
import { supervisorRoleLabel } from '../../lib/format.js';
import { validateProfileForm } from '../../lib/validation.js';
import { useApp } from '../../lib/store.jsx';

export default function ProfilMahasiswaPage() {
  const { user, refreshUser } = useApp();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', thesisTitle: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const supervisors = user?.supervisors || [];

  const startEdit = () => {
    setForm({
      name: user?.name || '',
      email: user?.email || '',
      thesisTitle: user?.thesis_title || '',
    });
    setErrors({});
    setOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = validateProfileForm(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setSaving(true);
    try {
      await authApi.updateProfile(form);
      await refreshUser();
      toast('Profil berhasil diperbarui.', 'success');
      setOpen(false);
    } catch (err) {
      toast(err.message || 'Gagal memperbarui profil.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Profil Mahasiswa</h1>
          <p className="mt-1 text-sm text-muted">Informasi akun akademik, judul skripsi, dan dosen pembimbing.</p>
        </div>
        <Button icon={IconEdit} onClick={startEdit} className="w-full sm:w-auto">Edit Profil</Button>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <ProfileCard
            name={user?.name}
            subtitle={`NIM ${user?.nim} · ${user?.study_program}`}
            details={[
              { label: 'Status Skripsi', value: <StatusBadge status={user?.thesis_status || 'aktif'} /> },
              { label: 'Progres', value: `${user?.progress ?? 0}%` },
            ]}
          />
        </div>

        <section className="rounded-card border border-border bg-surface p-6 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-semibold">Data Pribadi & Akademik</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Nama Lengkap</dt>
              <dd className="text-sm font-medium">{user?.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">NIM</dt>
              <dd className="text-sm font-medium">{user?.nim}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Email Kampus</dt>
              <dd className="text-sm font-medium">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Program Studi</dt>
              <dd className="text-sm font-medium">{user?.study_program}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted">Judul Skripsi</dt>
              <dd className="text-sm font-medium">{user?.thesis_title || '-'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted">Dosen Pembimbing</dt>
              <dd className="mt-1 space-y-1 text-sm font-medium">
                {supervisors.length === 0 ? (
                  <span className="text-muted">Belum ditugaskan oleh Admin Prodi.</span>
                ) : (
                  supervisors.map((s) => (
                    <p key={s.lecturer_id}>{supervisorRoleLabel(s.role)}: {s.name}</p>
                  ))
                )}
              </dd>
            </div>
          </dl>
          <p className="mt-6 border-t border-border pt-4 text-xs text-muted">
            Perubahan NIM, program studi, atau dosen pembimbing dilakukan melalui Admin Program Studi.
          </p>
        </section>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Edit Profil Mahasiswa"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" form="edit-profil-mhs" loading={saving}>Simpan Perubahan</Button>
          </>
        }
      >
        <form id="edit-profil-mhs" onSubmit={submit} noValidate className="space-y-4">
          <Input
            label="Nama Lengkap"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={errors.name}
          />
          <Input
            label="Email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            error={errors.email}
          />
          <Textarea
            label="Judul Skripsi"
            rows={3}
            value={form.thesisTitle}
            onChange={(e) => setForm((f) => ({ ...f, thesisTitle: e.target.value }))}
          />
        </form>
      </Modal>
    </div>
  );
}
