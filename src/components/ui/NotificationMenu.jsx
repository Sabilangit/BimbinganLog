import Dropdown from './Dropdown.jsx';
import { IconBell } from './icons.jsx';

/** items: [{ id, message, time, read }] */
export default function NotificationMenu({ items = [], onRead, onReadAll }) {
  const unread = items.filter((i) => !i.read).length;
  return (
    <Dropdown
      label={`Notifikasi, ${unread} belum dibaca`}
      trigger={
        <span className="relative flex size-11 items-center justify-center rounded-button text-muted hover:bg-background">
          <IconBell />
          {unread > 0 && <span className="absolute right-2 top-2 flex size-4 items-center justify-center rounded-full bg-danger text-[10px] font-bold text-white">{unread}</span>}
        </span>
      }
    >
      <div className="flex items-center justify-between px-3 py-2">
        <p className="text-sm font-semibold">Notifikasi</p>
        {unread > 0 && onReadAll && (
          <button type="button" onClick={onReadAll} className="text-xs font-medium text-primary hover:underline">
            Tandai semua dibaca
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="px-3 py-4 text-sm text-muted">Tidak ada notifikasi.</p>
      ) : (
        <ul className="max-h-80 overflow-y-auto">
          {items.map((n) => (
            <li key={n.id}>
              <button type="button" onClick={() => onRead?.(n.id)} className="flex w-full gap-3 rounded-button px-3 py-2 text-left hover:bg-background">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? 'bg-border' : 'bg-primary'}`} />
                <span className="text-sm"><span className="block">{n.message}</span><span className="text-xs text-muted">{n.time}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dropdown>
  );
}
