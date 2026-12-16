import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, notificationsApi } from './api.js';
import { clearSession } from './auth.js';

const AppCtx = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const refreshNotifications = useCallback(async () => {
    try {
      const list = await notificationsApi.list();
      setNotifications(Array.isArray(list) ? list : []);
    } catch {
      setNotifications([]);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await authApi.me();
      setUser(me);
      await refreshNotifications();
      return me;
    } catch {
      setUser(null);
      setNotifications([]);
      return null;
    } finally {
      setAuthReady(true);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const loginUser = useCallback(async (identifier, password, remember = false) => {
    await authApi.login({ identifier, password, remember });
    return refreshUser();
  }, [refreshUser]);

  const logoutUser = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Abaikan error logout saat cookie sudah kedaluwarsa
    }
    clearSession();
    setUser(null);
    setNotifications([]);
  }, []);

  const markNotificationRead = useCallback(async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    try {
      await notificationsApi.markRead(id);
    } catch {
      refreshNotifications();
    }
  }, [refreshNotifications]);

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      await notificationsApi.markAllRead();
    } catch {
      refreshNotifications();
    }
  }, [refreshNotifications]);

  return (
    <AppCtx.Provider
      value={{
        user,
        authReady,
        notifications,
        refreshUser,
        refreshNotifications,
        loginUser,
        logoutUser,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AppCtx.Provider>
  );
}

export const useApp = () => useContext(AppCtx);
