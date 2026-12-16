import NotificationMenu from './NotificationMenu.jsx';
import Dropdown, { DropdownItem } from './Dropdown.jsx';
import { Avatar } from './ProfileCard.jsx';
import { IconSearch, IconLogout, IconUser } from './icons.jsx';

export default function Topbar({ userName, roleLabel, notifications, onReadNotification, onReadAllNotifications, searchValue = '', onSearch, onProfile, onLogout }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-surface px-4 md:px-8">
      <label className="relative flex-1 md:max-w-md">
        <span className="sr-only">Cari</span>
        <IconSearch size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          placeholder="Cari..."
          value={searchValue}
          onChange={(e) => onSearch?.(e.target.value)}
          className="min-h-11 w-full rounded-button border border-border bg-background pl-10 pr-3 text-sm focus-visible:outline-2 focus-visible:outline-primary"
        />
      </label>
      <div className="ml-auto flex items-center gap-2">
        <NotificationMenu items={notifications} onRead={onReadNotification} onReadAll={onReadAllNotifications} />
        <Dropdown label="Menu profil" trigger={
          <span className="flex min-h-11 items-center gap-3 px-1">
            <Avatar name={userName} />
            <span className="hidden text-left md:block"><span className="block text-sm font-semibold leading-4">{userName}</span><span className="text-xs text-muted">{roleLabel}</span></span>
          </span>
        }>
          {(close) => (
            <>
              {onProfile && (
                <DropdownItem onClick={() => { close(); onProfile(); }}>
                  <IconUser size={16} />Profil
                </DropdownItem>
              )}
              <DropdownItem danger onClick={() => { close(); onLogout(); }}>
                <IconLogout size={16} />Keluar
              </DropdownItem>
            </>
          )}
        </Dropdown>
      </div>
    </header>
  );
}
