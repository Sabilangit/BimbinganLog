import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  FileUpload,
  Input,
  Select,
  Textarea,
  useToast,
} from '../../components/ui/index.js';
import { supervisionsApi } from '../../lib/api.js';
import { supervisorRoleLabel } from '../../lib/format.js';
import { validateSupervision } from '../../lib/validation.js';
import { useApp } from '../../lib/store.jsx';

const TYPES = ['Konsultasi Umum', 'Bab 1', 'Bab 2', 'Bab 3', 'Bab 4', 'Bab 5', 'Revisi Sidang'];

export default function CatatanBaruPage() {
  const { user, refreshUser } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const supervisors = user?.supervisors || [];

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: '',
    topic: '',
    discussion: '',
    lecturerNotes: '',
    lecturerId: supervisors[0]?.lecturer_id || '',
  });
  const [attachment, setAttachment] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = validateSupervision(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    setSaving(true);
    try {
      if (attachment) {
        const fd = new FormData();
        Object.entries(form).forEach(([k, val]) => {
          if (val) fd.append(k, val);
        });
        fd.append('attachment', attachment);
        await supervisionsApi.create(fd, true);
      } else {
        await supervisionsApi.create(form, false);
      }
      await refreshUser();
      toast('Catatan bimbingan berhasil disimpan.', 'success');
      navigate('/mahasiswa/bimbingan');
    } catch (err) {
      toast(err.message || 'Gagal menyimpan catatan.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Tambah Catatan Bimbingan</h1>
        <p className="mt-1 text-sm text-muted">Dokumentasikan topik pembahasan dan arahan dosen setelah sesi bimbingan.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={submit} noValidate className="space-y-4 rounded-card border border-border bg-surface p-6 shadow-sm lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Tanggal Bimbingan"
              type="date"
              required
              value={form.date}
              onChange={set('date')}
              error={errors.date}
            />
            <Select
              label="Jenis Bimbingan"
              placeholder="Pilih bab atau jenis bimbingan"
              options={TYPES}
              required
              value={form.type}
              onChange={set('type')}
              error={errors.type}
            />
          </div>

          {supervisors.length > 1 && (
            <Select
              label="Dosen Pembimbing"
              options={supervisors.map((s) => ({
                value: s.lecturer_id,
                label: `${s.name} (${supervisorRoleLabel(s.role)})`,
              }))}
              value={form.lecturerId}
              onChange={set('lecturerId')}
            />
          )}

          <Input
            label="Topik Pembahasan"
            placeholder="contoh: Perancangan ERD dan alur revisi"
            required
            value={form.topic}
            onChange={set('topic')}
            error={errors.topic}
          />

          <Textarea
            label="Hasil Diskusi"
            placeholder="Ringkas poin utama yang dibahas bersama dosen..."
            rows={4}
            required
            value={form.discussion}
            onChange={set('discussion')}
            error={errors.discussion}
          />

          <Textarea
            label="Arahan Dosen (Opsional)"
            placeholder="Catat masukan atau instruksi lanjutan dari dosen pembimbing..."
            rows={3}
            value={form.lecturerNotes}
            onChange={set('lecturerNotes')}
          />

          <FileUpload
            label="Dokumen Pendukung (Opsional)"
            value={attachment}
            onChange={setAttachment}
          />

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => navigate('/mahasiswa/bimbingan')}>Batal</Button>
            <Button type="submit" loading={saving}>Simpan Catatan</Button>
          </div>
        </form>

        <aside className="h-fit space-y-4 rounded-card border border-border bg-surface p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Catatan yang Baik</h2>
          <ol className="space-y-3 text-sm text-muted">
            <li className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">01</span>
              <span>Tuliskan topik spesifik agar mudah dicari saat menyusun laporan progres.</span>
            </li>
            <li className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">02</span>
              <span>Pisahkan hasil diskusi dan arahan dosen supaya daftar tindak lanjut jelas.</span>
            </li>
            <li className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">03</span>
              <span>Lampirkan file PDF/DOCX pendukung bila diperlukan (maksimal 10 MB).</span>
            </li>
          </ol>
          <p className="border-t border-border pt-3 text-xs text-muted"><span className="text-danger">*</span> Kolom wajib diisi.</p>
        </aside>
      </div>
    </div>
  );
}
