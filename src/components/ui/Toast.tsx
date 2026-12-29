"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertTriangle, CheckCircle2, X, AlertCircle } from "lucide-react";

export type ToastType = "success" | "warning" | "error";

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}

const typeConfig: Record<
  ToastType,
  {
    border: string;
    badgeBg: string;
    badgeText: string;
    icon: React.ReactNode;
    role: "status" | "alert";
  }
> = {
  success: {
    border: "border-emerald",
    badgeBg: "bg-emerald text-paper",
    badgeText: "text-emerald",
    icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
    role: "status",
  },
  warning: {
    border: "border-marigold",
    badgeBg: "bg-marigold text-ink",
    badgeText: "text-umber",
    icon: <AlertTriangle className="h-4 w-4" aria-hidden="true" />,
    role: "status",
  },
  error: {
    border: "border-umber",
    badgeBg: "bg-umber text-paper",
    badgeText: "text-umber",
    icon: <AlertCircle className="h-4 w-4" aria-hidden="true" />,
    role: "alert",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const shouldReduceMotion = useReducedMotion();

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type, title, message }: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);

      // Success and warning disappear after 4 seconds; errors stay until closed.
      if (type !== "error") {
        window.setTimeout(() => {
          dismissToast(id);
        }, 4000);
      }
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2.5 sm:left-auto sm:right-4 sm:translate-x-0"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const cfg = typeConfig[toast.type];
            return (
              <motion.div
                key={toast.id}
                role={cfg.role}
                initial={
                  shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -8 }
                }
                animate={
                  shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }
                }
                exit={
                  shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -8 }
                }
                transition={{ duration: 0.18, ease: "easeOut" }}
                className={`pointer-events-auto flex items-start gap-3 rounded-xl border-2 ${cfg.border} bg-paper p-3.5 shadow-[4px_4px_0px_0px_rgba(35,31,32,0.14)]`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${cfg.badgeBg}`}
                >
                  {cfg.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{toast.title}</p>
                  {toast.message ? (
                    <p className="mt-0.5 text-xs leading-relaxed text-ink/80">
                      {toast.message}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Close notification"
                  className="shrink-0 rounded-md p-1 text-ink/70 hover:bg-mist hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
