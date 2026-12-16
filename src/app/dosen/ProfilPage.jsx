import { useState } from 'react';
import {
  Button,
  Input,
  Modal,
  ProfileCard,
  StatusBadge,
  useToast,
  IconEdit,
} from '../../components/ui/index.js';
import { authApi } from '../../lib/api.js';
import { validateProfileForm } from '../../lib/validation.js';
import { useApp } from '../../lib/store.jsx';

export default function ProfilDosenPage() {
  const { user, refreshUser } = useApp();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const startEdit = () => {
    setForm({ name: user?.name || '', email: user?.email || '' });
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
      toast('Profil dosen berhasil diperbarui.', 'success');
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
          <h1 className="text-2xl font-bold">Profil Dosen</h1>
          <p className="mt-1 text-sm text-muted">Informasi identitas dosen pembimbing dan jumlah mahasiswa bimbingan.</p>
        </div>
        <Button icon={IconEdit} onClick={startEdit} className="w-full sm:w-auto">Edit Profil</Button>
      </header>

      <ProfileCard
        name={user?.name}
        subtitle={`NIDN ${user?.nidn} · Dosen Pembimbing`}
        details={[
          { label: 'Email', value: user?.email },
          { label: 'NIDN', value: user?.nidn },
          { label: 'Status Akun', value: <StatusBadge status={user?.account_status || 'aktif'} /> },
          { label: 'Mahasiswa Bimbingan', value: `${user?.student_count ?? 0} mahasiswa` },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Edit Profil Dosen"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" form="edit-profil-dsn" loading={saving}>Simpan Perubahan</Button>
          </>
        }
      >
        <form id="edit-profil-dsn" onSubmit={submit} noValidate className="space-y-4">
          <Input
            label="Nama Lengkap & Gelar"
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
        </form>
      </Modal>
    </div>
  );
}
