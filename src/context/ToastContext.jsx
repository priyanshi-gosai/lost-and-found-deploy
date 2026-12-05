import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, Sparkles, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, message, type = 'info', duration = 4500 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  const toast = {
    success: (message, title = 'Success') => addToast({ title, message, type: 'success' }),
    error: (message, title = 'Something went wrong') => addToast({ title, message, type: 'error' }),
    info: (message, title = 'Notice') => addToast({ title, message, type: 'info' }),
    match: (message, title = 'Possible Match Found!') =>
      addToast({ title, message, type: 'match', duration: 6500 }),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 pointer-events-none"
      >
        {toasts.map((t) => {
          const styles = {
            success: 'border-emerald-200 bg-white text-emerald-950',
            error: 'border-red-200 bg-white text-red-950',
            info: 'border-slate-200 bg-white text-[#252638]',
            match: 'border-[#19A7A0]/40 bg-gradient-to-r from-[#EEE8F7] to-teal-50 text-[#252638]',
          }[t.type];

          const Icon = {
            success: CheckCircle2,
            error: AlertCircle,
            info: Info,
            match: Sparkles,
          }[t.type];

          const iconColor = {
            success: 'text-emerald-600',
            error: 'text-red-600',
            info: 'text-[#5B3A8E]',
            match: 'text-[#19A7A0]',
          }[t.type];

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-lg transition-all duration-200 ${styles}`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
              <div className="min-w-0 flex-1">
                {t.title && <p className="text-sm font-semibold">{t.title}</p>}
                <p className="text-sm text-slate-600 leading-snug mt-0.5">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                aria-label="Close notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
