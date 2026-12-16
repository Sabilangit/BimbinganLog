// Satu sumber kebenaran untuk warna status (DESIGN_SYSTEM §04).
// Teks gelap di atas tint agar kontras aman (warning tidak dipakai sebagai teks putih).
const tones = {
  neutral: 'bg-slate-100 text-slate-700',
  info: 'bg-sky-100 text-sky-800',
  warning: 'bg-amber-100 text-amber-800',
  success: 'bg-green-100 text-green-800',
  danger: 'bg-red-100 text-red-800',
};

export const STATUS = {
  // revisi
  belum_dikerjakan: { label: 'Belum Dikerjakan', tone: 'neutral' },
  sedang_dikerjakan: { label: 'Sedang Dikerjakan', tone: 'info' },
  menunggu_pemeriksaan: { label: 'Menunggu Pemeriksaan', tone: 'warning' },
  selesai: { label: 'Selesai', tone: 'success' },
  // dokumen
  menunggu: { label: 'Menunggu Pemeriksaan', tone: 'warning' },
  disetujui: { label: 'Disetujui', tone: 'success' },
  perlu_revisi: { label: 'Perlu Revisi', tone: 'danger' },
  // bimbingan / skripsi
  ditinjau: { label: 'Ditinjau', tone: 'info' },
  aktif: { label: 'Aktif', tone: 'success' },
  belum_aktif: { label: 'Belum Aktif', tone: 'neutral' },
  nonaktif: { label: 'Nonaktif', tone: 'neutral' },
  revisi: { label: 'Revisi', tone: 'danger' },
  // prioritas
  tinggi: { label: 'Tinggi', tone: 'danger' },
  sedang: { label: 'Sedang', tone: 'warning' },
  rendah: { label: 'Rendah', tone: 'info' },
};

export default function StatusBadge({ status, label, tone }) {
  const s = STATUS[status] || { label: status, tone: 'neutral' };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone || s.tone]}`}>
      {label || s.label}
    </span>
  );
}
