import { NavLink } from 'react-router-dom';
import { IconBook } from './icons.jsx';

/** items: [{ to, label, icon }] — satu daftar menu dipakai Sidebar (desktop) & BottomNav (mobile). */
export default function Sidebar({ items, title = 'BimbinganLog', roleSubtitle }) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface md:flex">
      <div className="flex h-16 items-center gap-2.5 border-b border-border px-6">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-button bg-primary text-white"><IconBook size={18} /></span>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold leading-tight text-primary-dark">{title}</p>
          {roleSubtitle && <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-muted">{roleSubtitle}</p>}
        </div>
      </div>
      <nav aria-label="Menu utama" className="flex flex-1 flex-col gap-1 p-3">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-button px-3 text-sm font-medium transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-muted hover:bg-background hover:text-ink'}`}>
            {Icon && <Icon size={18} />}{label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-border p-4">
        <p className="text-xs font-medium text-muted">Semester Ganjil 2026/2027</p>
        <p className="mt-0.5 text-xs text-muted">Butuh bantuan? Hubungi admin prodi.</p>
      </div>
    </aside>
  );
}
