"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";

export function StudioLoader() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="status"
      aria-label="Loading PosterVerse"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-paper px-6"
    >
      {/* Three paint swatches (plum, marigold, emerald) stacking into a poster shape */}
      <div className="relative h-36 w-28" aria-hidden="true">
        <motion.div
          initial={shouldReduceMotion ? { opacity: 0.9 } : { y: -24, rotate: -10, opacity: 0 }}
          animate={
            shouldReduceMotion
              ? { opacity: 1 }
              : {
                  y: [0, -3, 0],
                  rotate: [-6, -4, -6],
                  opacity: 1,
                }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0.2 }
              : { duration: 1.4, repeat: Infinity, ease: "easeInOut", delay: 0 }
          }
          className="absolute inset-0 rounded-lg bg-plum shadow-md"
        />
        <motion.div
          initial={shouldReduceMotion ? { opacity: 0.9 } : { y: -16, rotate: 8, opacity: 0 }}
          animate={
            shouldReduceMotion
              ? { opacity: 1 }
              : {
                  y: [4, 1, 4],
                  rotate: [4, 2, 4],
                  opacity: 1,
                }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0.2 }
              : { duration: 1.4, repeat: Infinity, ease: "easeInOut", delay: 0.15 }
          }
          className="absolute inset-0 translate-x-1.5 rounded-lg bg-marigold shadow-md"
        />
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1 } : { y: -8, rotate: -2, opacity: 0 }}
          animate={
            shouldReduceMotion
              ? { opacity: 1 }
              : {
                  y: [8, 5, 8],
                  rotate: [0, -1, 0],
                  opacity: 1,
                }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0.2 }
              : { duration: 1.4, repeat: Infinity, ease: "easeInOut", delay: 0.3 }
          }
          className="absolute inset-0 translate-x-3 rounded-lg border-2 border-ink/15 bg-emerald shadow-md"
        />
      </div>

      <p className="mt-8 font-display text-base font-semibold tracking-tight text-ink">
        PosterVerse
      </p>
      <p className="mt-1 text-xs text-ink/65">Preparing the print studio…</p>
    </div>
  );
}
