import { createContext, useCallback, useContext, useState } from 'react';
import { IconAlert, IconCheck, IconX } from './icons.jsx';

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

const styles = { success: 'text-success', danger: 'text-danger', info: 'text-info' };

/** Bungkus App dengan <ToastProvider>; panggil const toast = useToast(); toast('Pesan', 'success'). */
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const remove = (id) => setItems((l) => l.filter((t) => t.id !== id));
  const push = useCallback((message, type = 'success') => {
    const id = crypto.randomUUID();
    setItems((l) => [...l, { id, message, type }]);
    setTimeout(() => remove(id), 4000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="fixed inset-x-4 top-4 z-[60] flex flex-col items-center gap-2 sm:left-auto sm:right-4 sm:items-end">
        {items.map((t) => (
          <div key={t.id} role="status" className="flex w-full max-w-sm items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-lg">
            <span className={styles[t.type]}>{t.type === 'success' ? <IconCheck /> : <IconAlert />}</span>
            <p className="flex-1 text-sm font-medium">{t.message}</p>
            <button type="button" aria-label="Tutup notifikasi" onClick={() => remove(t.id)} className="text-muted hover:text-ink"><IconX size={16} /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export default ToastProvider;
