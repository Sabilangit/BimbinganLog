import { Navigate, Outlet } from 'react-router-dom';
import { ROLE_HOME } from '../lib/auth.js';
import { useApp } from '../lib/store.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';

function AuthLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md space-y-3 rounded-card border border-border bg-surface p-6 shadow-sm">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
  );
}

/** Hanya peran tertentu boleh masuk; belum login → /login; peran salah → dashboard perannya sendiri. */
export function RequireRole({ role }) {
  const { user, authReady } = useApp();
  if (!authReady) return <AuthLoading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={ROLE_HOME[user.role]} replace />;
  return <Outlet />;
}

/** Sudah login → lewati halaman login. */
export function RedirectIfAuthed({ children }) {
  const { user, authReady } = useApp();
  if (!authReady) return <AuthLoading />;
  return user ? <Navigate to={ROLE_HOME[user.role]} replace /> : children;
}
