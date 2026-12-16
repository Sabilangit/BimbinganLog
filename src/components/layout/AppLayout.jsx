import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar, BottomNav, Topbar, IconX } from '../ui/index.js';
import { NAV } from '../../lib/nav.js';
import { ROLE_LABEL } from '../../lib/auth.js';
import { formatRelTime } from '../../lib/format.js';
import { useApp } from '../../lib/store.jsx';

const ROLE_SUBTITLE = {
  mahasiswa: 'RUANG MAHASISWA',
  dosen: 'RUANG DOSEN',
  admin: 'RUANG ADMIN',
};

/** Layout bersama: Sidebar + Topbar (desktop) / BottomNav + drawer (mobile). Konten halaman lewat <Outlet />. */
export default function AppLayout() {
  const { user, notifications, logoutUser, markNotificationRead, markAllNotificationsRead } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [drawer, setDrawer] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const items = NAV[user?.role] || [];

  useEffect(() => {
    setDrawer(false);
    setGlobalSearch('');
  }, [pathname]);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawer(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer]);

  const logout = async () => {
    await logoutUser();
    navigate('/login', { replace: true });
  };
  const goProfile = user?.role !== 'admin' ? () => navigate(`/${user?.role}/profil`) : undefined;

  return (
    <div className="flex min-h-screen">
      <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3">Lewati ke konten</a>
      <Sidebar items={items} roleSubtitle={ROLE_SUBTITLE[user?.role]} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          userName={user?.name}
          roleLabel={ROLE_LABEL[user?.role]}
          notifications={notifications.map((n) => ({
            id: n.id,
            message: n.message,
            time: formatRelTime(n.created_at),
            read: Boolean(n.is_read),
          }))}
          onReadNotification={markNotificationRead}
          onReadAllNotifications={markAllNotificationsRead}
          searchValue={globalSearch}
          onSearch={setGlobalSearch}
          onProfile={goProfile}
          onLogout={logout}
        />
        <main id="konten" className="flex-1 p-4 pb-24 md:p-8 md:pb-8">
          <Outlet context={{ globalSearch, setGlobalSearch }} />
        </main>
      </div>
      <BottomNav items={items} onMore={() => setDrawer(true)} />

      {drawer && (
        <div className="fixed inset-0 z-50 md:hidden" onMouseDown={(e) => e.target === e.currentTarget && setDrawer(false)}>
          <div className="absolute inset-0 bg-ink/40" aria-hidden />
          <nav aria-label="Semua menu" className="absolute inset-x-0 bottom-0 rounded-t-card bg-surface p-4 shadow-xl">
            <div className="mb-2 flex items-center justify-between">
              <p className="font-semibold">Menu</p>
              <button type="button" aria-label="Tutup menu" onClick={() => setDrawer(false)} className="flex size-11 items-center justify-center text-muted"><IconX /></button>
            </div>
            <ul className="flex flex-col gap-1">
              {items.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink to={to} end={end} className={({ isActive }) => `flex min-h-12 items-center gap-3 rounded-button px-3 text-sm font-medium ${isActive ? 'bg-primary/10 text-primary' : ''}`}>
                    {Icon && <Icon size={20} />}{label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}
