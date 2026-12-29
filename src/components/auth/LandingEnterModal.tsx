"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, X } from "lucide-react";
import { StudentLoginForm } from "./StudentLoginForm";

export function LandingEnterModal() {
  const [open, setOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      triggerRef.current?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-3 rounded-xl bg-plum px-10 py-3.5 text-lg font-bold text-paper shadow-[4px_4px_0px_0px_#E8A317] transition-transform hover:-translate-y-0.5 hover:bg-plum/95 active:translate-y-0 cursor-pointer"
      >
        <span>Enter</span>
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-ink/55 backdrop-blur-[2px]"
              aria-hidden="true"
            />

            {/* Popup dialog */}
            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="student-login-modal-title"
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: 10 }
              }
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: 10 }
              }
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border-2 border-ink/20 bg-paper p-5 shadow-[8px_8px_0px_0px_rgba(35,31,32,0.18)] sm:p-6"
            >
              {/* Marigold tape accent */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 left-8 h-6 w-16 -rotate-6 rounded-xs bg-marigold/85 border border-ink/10"
              />

              <div className="mb-5 flex items-start justify-between gap-3">
                <div className="text-left">
                  <p className="text-xs font-semibold tracking-wider text-plum uppercase">
                    Student Entry
                  </p>
                  <h2
                    id="student-login-modal-title"
                    className="mt-1 font-display text-2xl font-bold text-ink"
                  >
                    Enter Your Roll Number
                  </h2>
                  <p className="mt-1 text-sm text-ink/75">
                    Your name and class will appear automatically.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close login popup"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1.5 text-ink/70 hover:bg-mist hover:text-ink cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <StudentLoginForm autoFocus />
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
