import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cn, generateId } from '../lib/utils';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (title: string, variant?: ToastVariant, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, variant: ToastVariant = 'success', description?: string) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, title, variant, description }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4200);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 bottom-4 z-[90] flex w-full max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-lg border bg-white p-3.5 shadow-lg',
              toast.variant === 'success' && 'border-[#16A34A]/30',
              toast.variant === 'error' && 'border-[#DC2626]/30',
              toast.variant === 'info' && 'border-[#3156D9]/30'
            )}
          >
            {toast.variant === 'success' && (
              <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#16A34A]" />
            )}
            {toast.variant === 'error' && (
              <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#DC2626]" />
            )}
            {toast.variant === 'info' && (
              <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#3156D9]" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#172554]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#172554]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
