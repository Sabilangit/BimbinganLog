import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input, IconBook, IconUser } from '../../components/ui/index.js';
import { ROLE_HOME, ROLE_LABEL } from '../../lib/auth.js';
import { validateLogin } from '../../lib/validation.js';
import { useApp } from '../../lib/store.jsx';
import { demoAccounts } from '../../data/index.js';

function Illustration() {
  // Ilustrasi sederhana: dosen & mahasiswa di depan papan berisi checklist bimbingan.
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Ilustrasi dosen dan mahasiswa sedang bimbingan skripsi" className="w-full max-w-md">
      <rect x="40" y="30" width="320" height="170" rx="14" fill="#fff" opacity=".12" />
      <rect x="64" y="54" width="120" height="10" rx="5" fill="#fff" opacity=".7" />
      {[84, 112, 140].map((y, i) => (
        <g key={y}>
          <rect x="64" y={y} width="18" height="18" rx="5" fill={i < 2 ? '#fff' : 'none'} stroke="#fff" strokeWidth="2" opacity=".9" />
          {i < 2 && <path d={`M69 ${y + 9} l4 4 8 -9`} stroke="#2563EB" strokeWidth="2.5" fill="none" strokeLinecap="round" />}
          <rect x="94" y={y + 4} width={150 - i * 25} height="9" rx="4.5" fill="#fff" opacity=".55" />
        </g>
      ))}
      <rect x="270" y="60" width="64" height="64" rx="12" fill="#fff" opacity=".2" />
      <path d="M284 102 l10 -22 10 14 8 -10 12 18" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* dosen */}
      <circle cx="130" cy="232" r="20" fill="#FDE68A" />
      <path d="M96 296 v-26 a34 34 0 0 1 68 0 v26z" fill="#1E40AF" />
      <path d="M110 220 a20 20 0 0 1 40 0" fill="#1E293B" />
      {/* mahasiswa */}
      <circle cx="270" cy="236" r="19" fill="#FCD9B6" />
      <path d="M238 296 v-24 a32 32 0 0 1 64 0 v24z" fill="#fff" />
      <path d="M252 228 a19 19 0 0 1 36 -6 l-4 6z" fill="#1E293B" />
      <rect x="200" y="268" width="50" height="8" rx="3" fill="#fff" opacity=".6" />
    </svg>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { loginUser } = useApp();
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [help, setHelp] = useState(false);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
    setFormError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = validateLogin(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setLoading(true);
    try {
      const user = await loginUser(form.identifier, form.password, remember);
      if (user) navigate(ROLE_HOME[user.role], { replace: true });
    } catch (err) {
      setFormError(err.message || 'Email/NIM atau password salah.');
    } finally {
      setLoading(false);
    }
  };

  const fill = (role) => {
    setForm(demoAccounts[role]);
    setErrors({});
    setFormError('');
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col items-center justify-center gap-6 bg-primary-dark p-12 text-center text-white lg:flex">
        <Illustration />
        <h2 className="text-3xl font-bold">Pantau Progres, Catat Setiap Bimbingan.</h2>
        <p className="max-w-md text-blue-100">Satu tempat untuk mencatat bimbingan, mengelola revisi, dan memantau perkembangan skripsi.</p>
      </aside>

      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-button bg-primary text-white"><IconBook /></span>
            <div>
              <h1 className="text-2xl font-bold text-primary-dark">BimbinganLog</h1>
              <p className="text-sm text-muted">Pantau Progres, Catat Setiap Bimbingan.</p>
            </div>
          </div>

          <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-card border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Masuk ke akun Anda</h2>
            {formError && <p role="alert" className="rounded-button bg-red-50 px-3 py-2 text-sm text-danger">{formError}</p>}
            <Input label="Email atau NIM" icon={IconUser} placeholder="contoh: 2201010101" autoComplete="username" value={form.identifier} onChange={set('identifier')} error={errors.identifier} required />
            <Input label="Password" type="password" placeholder="Masukkan password" autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} required />
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 accent-primary" />
              Ingat saya
            </label>
            <Button type="submit" loading={loading} className="w-full">Masuk</Button>
            <button type="button" onClick={() => setHelp((h) => !h)} aria-expanded={help} className="self-center text-sm text-primary hover:underline">Butuh bantuan masuk?</button>
            {help && (
              <p className="rounded-button bg-background p-3 text-sm text-muted">
                Lupa password atau akun belum terdaftar? Hubungi Admin Program Studi untuk reset akun. Mahasiswa masuk dengan NIM atau email kampus, dosen dengan email atau NIDN.
              </p>
            )}
          </form>

          <section className="mt-4 rounded-card border border-dashed border-border p-4" aria-label="Akun demo">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Akun demo (prototype)</p>
            <div className="flex flex-wrap gap-2">
              {Object.keys(demoAccounts).map((r) => (
                <Button key={r} variant="secondary" className="min-h-10 px-3" onClick={() => fill(r)}>{ROLE_LABEL[r]}</Button>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
