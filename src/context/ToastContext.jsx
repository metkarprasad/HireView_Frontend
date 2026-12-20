import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prevToasts) => prevToasts.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success', duration = 3500) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast = { id, message, type };
    
    setToasts((prevToasts) => [...prevToasts, newToast]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, [removeToast]);

  const success = useCallback((message, duration) => showToast(message, 'success', duration), [showToast]);
  const error = useCallback((message, duration) => showToast(message, 'error', duration), [showToast]);
  const info = useCallback((message, duration) => showToast(message, 'info', duration), [showToast]);
  const warning = useCallback((message, duration) => showToast(message, 'warning', duration), [showToast]);

  const getToastStyles = (type) => {
    switch (type) {
      case 'success':
        return {
          bg: 'bg-white dark:bg-darkCard border-green-200 dark:border-green-500/30 text-[#0F172A] dark:text-slate-100',
          icon: <CheckCircle className="w-4 h-4 text-[#16A34A]" />,
        };
      case 'error':
        return {
          bg: 'bg-white dark:bg-darkCard border-red-200 dark:border-red-500/30 text-[#0F172A] dark:text-slate-100',
          icon: <AlertCircle className="w-4 h-4 text-[#DC2626]" />,
        };
      case 'warning':
        return {
          bg: 'bg-white dark:bg-darkCard border-amber-200 dark:border-amber-500/30 text-[#0F172A] dark:text-slate-100',
          icon: <AlertCircle className="w-4 h-4 text-[#D97706]" />,
        };
      case 'info':
      default:
        return {
          bg: 'bg-white dark:bg-darkCard border-blue-200 dark:border-blue-500/30 text-[#0F172A] dark:text-slate-100',
          icon: <Info className="w-4 h-4 text-[#2563EB]" />,
        };
    }
  };

  return (
    <ToastContext.Provider value={{ success, error, info, warning }}>
      {children}
      {/* Toast Notification Container */}
      <div className="fixed top-16 right-4 z-[9999] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none">
        {toasts.map((toast) => {
          const styles = getToastStyles(toast.type);
          return (
            <div
              key={toast.id}
              className={`flex items-start gap-3 p-3.5 rounded-lg border shadow-md pointer-events-auto transition-all duration-200 ${styles.bg}`}
              style={{
                animation: 'slideIn 0.2s ease-out forwards',
              }}
            >
              <div className="shrink-0 mt-0.5">{styles.icon}</div>
              <div className="flex-grow text-xs font-medium leading-relaxed text-[#0F172A] dark:text-slate-200">
                {toast.message}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="shrink-0 text-[#64748B] hover:text-[#0F172A] dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
      
      {/* Dynamic Slide In Animation Styles */}
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
