import { NavLink } from 'react-router-dom';
import { IconMenu } from './icons.jsx';

/** Navigasi bawah mobile (<md): 4 menu utama + tombol "Menu" untuk drawer berisi semua menu. */
export default function BottomNav({ items, onMore }) {
  const cls = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium';
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface md:hidden">
      {items.slice(0, onMore ? 4 : 5).map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => `${cls} ${isActive ? 'text-primary' : 'text-muted'}`}>
          {Icon && <Icon size={20} />}<span className="max-w-full truncate px-1">{label.split(' ')[0]}</span>
        </NavLink>
      ))}
      {onMore && (
        <button type="button" onClick={onMore} className={`${cls} text-muted`}>
          <IconMenu size={20} />Menu
        </button>
      )}
    </nav>
  );
}
