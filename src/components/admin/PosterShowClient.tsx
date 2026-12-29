"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Image as ImageIcon, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface PosterShowItem {
  rollNo: string;
  studentName: string;
  className: string;
  title: string;
  imageUrl: string;
}

export function PosterShowClient({ posters }: { posters: PosterShowItem[] }) {
  const shouldReduceMotion = useReducedMotion();
  const [search, setSearch] = useState("");
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return posters;
    return posters.filter((p) => p.rollNo.toLowerCase().includes(q));
  }, [posters, search]);

  const safeIndex =
    filtered.length === 0 ? 0 : Math.min(index, filtered.length - 1);
  const current = filtered[safeIndex] ?? null;

  const goPrev = useCallback(() => {
    if (filtered.length <= 1) return;
    setDirection(-1);
    setIndex((prev) => (prev <= 0 ? filtered.length - 1 : prev - 1));
  }, [filtered.length]);

  const goNext = useCallback(() => {
    if (filtered.length <= 1) return;
    setDirection(1);
    setIndex((prev) => (prev >= filtered.length - 1 ? 0 : prev + 1));
  }, [filtered.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goPrev, goNext]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">
            Poster Show
          </h1>
          <p className="mt-1 text-sm text-ink/75">
            {posters.length} poster{posters.length === 1 ? "" : "s"} uploaded. Use
            arrow keys or buttons to navigate.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/50"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search poster by roll number"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setIndex(0);
            }}
            placeholder="Search roll number…"
            className="w-full rounded-lg border-2 border-ink/20 bg-paper py-2 pr-3.5 pl-9 text-sm text-ink focus:border-plum"
          />
        </div>
      </div>

      {!current ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-ink/15 bg-mist/40 px-6 py-16 text-center">
          <ImageIcon className="h-10 w-10 text-ink/40" aria-hidden="true" />
          <p className="mt-3 font-display text-lg font-bold text-ink">
            {posters.length === 0
              ? "No posters uploaded yet"
              : "No poster matches that roll number"}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border-2 border-ink/15 bg-paper shadow-[6px_6px_0px_0px_rgba(35,31,32,0.12)]">
          {/* Top bar: Roll number and name at top left */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 bg-mist/45 px-5 py-3.5">
            <div>
              <p className="font-display text-lg font-bold text-ink">
                {current.rollNo} — {current.studentName}
              </p>
              <p className="text-xs text-ink/75">
                {current.className ? `${current.className} • ` : ""}
                {current.title}
              </p>
            </div>
            <span className="rounded-full bg-marigold px-3 py-1 text-xs font-semibold text-ink tabular-nums">
              {safeIndex + 1} / {filtered.length}
            </span>
          </div>

          {/* Large poster panel */}
          <div className="relative flex min-h-[26rem] items-center justify-center overflow-hidden bg-mist/25 p-4 sm:min-h-[34rem] sm:p-6">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={current.rollNo}
                custom={direction}
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: direction * 48 }
                }
                animate={
                  shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0 }
                }
                exit={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: direction * -48 }
                }
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="flex w-full items-center justify-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={current.imageUrl}
                  alt={`${current.rollNo} — ${current.title}`}
                  className="max-h-[65vh] w-auto rounded-lg border border-ink/15 bg-paper object-contain shadow-sm"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom bar: Previous at bottom left, Next at bottom right */}
          <div className="flex items-center justify-between border-t border-ink/10 bg-paper px-5 py-3.5">
            <Button
              variant="secondary"
              disabled={filtered.length <= 1}
              icon={<ChevronLeft className="h-4 w-4" />}
              onClick={goPrev}
            >
              Previous
            </Button>
            <Button
              variant="primary"
              disabled={filtered.length <= 1}
              onClick={goNext}
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
