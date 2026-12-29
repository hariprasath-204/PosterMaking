import React from "react";

interface PosterSheetProps {
  children: React.ReactNode;
  className?: string;
}

export function PosterSheet({ children, className = "" }: PosterSheetProps) {
  return (
    <div className={`relative pt-4 ${className}`}>
      {/* Left marigold tape strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-8 z-10 h-7 w-20 -rotate-6 rounded-xs bg-marigold/85 shadow-xs border border-ink/10"
      />
      {/* Right marigold tape strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-8 z-10 h-7 w-20 rotate-6 rounded-xs bg-marigold/85 shadow-xs border border-ink/10"
      />

      {/* Poster sheet body */}
      <div className="relative rounded-xl border-2 border-ink/15 bg-paper p-6 sm:p-8 shadow-[6px_6px_0px_0px_rgba(35,31,32,0.12)]">
        {children}
      </div>
    </div>
  );
}
