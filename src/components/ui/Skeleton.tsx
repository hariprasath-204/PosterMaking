import React from "react";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = "h-5 w-full" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`studio-skeleton rounded-md ${className}`}
    />
  );
}
