"use client";

import React, { useEffect, useRef, useState } from "react";
import { computeEventStatus, type EventStatus } from "@/lib/event/time";

interface EventCountdownProps {
  openAt: number | null;
  closeAt: number | null;
  serverNow: number;
  variant?: "landing" | "dashboard" | "admin";
  onStatusChange?: (status: EventStatus) => void;
}

function splitDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function EventCountdown({
  openAt,
  closeAt,
  serverNow,
  variant = "landing",
  onStatusChange,
}: EventCountdownProps) {
  const [trackedServerNow, setTrackedServerNow] = useState(serverNow);
  const [nowMs, setNowMs] = useState<number>(serverNow);

  if (trackedServerNow !== serverNow) {
    setTrackedServerNow(serverNow);
    setNowMs(serverNow);
  }

  const status = computeEventStatus(openAt, closeAt, nowMs);
  const prevStatusRef = useRef<EventStatus>(status);

  useEffect(() => {
    if (prevStatusRef.current !== status) {
      prevStatusRef.current = status;
      onStatusChange?.(status);
    }
  }, [status, onStatusChange]);

  useEffect(() => {
    if (!openAt || !closeAt) return;
    const offset = serverNow - Date.now();
    const id = window.setInterval(() => {
      setNowMs(Date.now() + offset);
    }, 1000);
    return () => window.clearInterval(id);
  }, [openAt, closeAt, serverNow]);

  if (status === "not_set") {
    return (
      <div className="inline-flex items-center gap-2 rounded-xl border border-ink/15 bg-mist/70 px-4 py-2.5 text-sm font-medium text-ink">
        <span>Event date will be announced</span>
      </div>
    );
  }

  if (status === "closed") {
    return (
      <div className="inline-flex items-center gap-2 rounded-xl border border-umber/35 bg-mist/80 px-4 py-2.5 text-sm font-semibold text-umber">
        <span>Event closed</span>
      </div>
    );
  }

  const targetMs = status === "upcoming" ? openAt! : closeAt!;
  const { days, hours, minutes, seconds } = splitDuration(targetMs - nowMs);
  const heading = status === "upcoming" ? "Opens in" : "Closes in";

  const units = [
    { label: "Days", value: pad2(days) },
    { label: "Hours", value: pad2(hours) },
    { label: "Mins", value: pad2(minutes) },
    { label: "Secs", value: pad2(seconds) },
  ];

  return (
    <div
      className={
        variant === "admin"
          ? "rounded-xl border border-ink/15 bg-paper p-4"
          : "inline-flex flex-col items-center gap-2"
      }
    >
      <div className="flex items-center gap-2">
        <span
          className={`inline-block h-2 w-2 rounded-full ${
            status === "open" ? "bg-emerald" : "bg-marigold"
          }`}
          aria-hidden="true"
        />
        <span className="text-xs font-semibold tracking-wider text-ink/75 uppercase">
          {heading}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        {units.map((u) => (
          <div
            key={u.label}
            className="flex min-w-[2.9rem] flex-col items-center rounded-lg border border-ink/15 bg-mist/70 px-2 py-1.5 sm:min-w-[3.4rem] sm:px-2.5"
          >
            <span className="font-display text-lg font-bold tabular-nums text-ink sm:text-xl">
              {u.value}
            </span>
            <span className="text-[10px] font-medium text-ink/70 uppercase">
              {u.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
