import { useEffect, useRef, useState } from 'react';
import { IconChevronDown } from './icons.jsx';

/** Dropdown generik: trigger + panel. Tutup saat klik luar / Esc. */
export default function Dropdown({ trigger, children, align = 'right', label }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const click = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const key = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', click);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', click); document.removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="true" aria-expanded={open} aria-label={label} onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 rounded-button focus-visible:outline-2 focus-visible:outline-primary">
        {trigger ?? <IconChevronDown size={16} />}
      </button>
      {open && (
        <div className={`absolute top-full z-40 mt-2 min-w-56 rounded-card border border-border bg-surface p-2 shadow-lg ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {typeof children === 'function' ? children(() => setOpen(false)) : children}
        </div>
      )}
    </div>
  );
}

export function DropdownItem({ onClick, children, danger }) {
  return (
    <button type="button" onClick={onClick} className={`flex w-full items-center gap-2 rounded-button px-3 py-2 text-left text-sm hover:bg-background ${danger ? 'text-danger' : ''}`}>
      {children}
    </button>
  );
}
