"use client";

import React, { useState } from "react";
import { AlertCircle, CalendarClock, Lock, Play, Save } from "lucide-react";
import {
  computeEventStatus,
  epochToIstInput,
  formatIstDateTime,
  istInputToEpoch,
  type EventStatus,
} from "@/lib/event/time";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { EventCountdown } from "@/components/event/EventCountdown";

interface TimerClientProps {
  initialOpenAt: number | null;
  initialCloseAt: number | null;
  initialServerNow: number;
}

const STATUS_BADGES: Record<EventStatus, { label: string; cls: string }> = {
  not_set: { label: "Not set", cls: "bg-mist text-ink" },
  upcoming: { label: "Upcoming", cls: "bg-marigold text-ink" },
  open: { label: "Open", cls: "bg-emerald text-paper" },
  closed: { label: "Closed", cls: "bg-umber text-paper" },
};

export function TimerClient({
  initialOpenAt,
  initialCloseAt,
  initialServerNow,
}: TimerClientProps) {
  const { showToast } = useToast();

  const [openAt, setOpenAt] = useState<number | null>(initialOpenAt);
  const [closeAt, setCloseAt] = useState<number | null>(initialCloseAt);
  const [serverNow, setServerNow] = useState<number>(initialServerNow);
  const [status, setStatus] = useState<EventStatus>(() =>
    computeEventStatus(initialOpenAt, initialCloseAt, initialServerNow)
  );

  const [openInput, setOpenInput] = useState(() =>
    epochToIstInput(initialOpenAt)
  );
  const [closeInput, setCloseInput] = useState(() =>
    epochToIstInput(initialCloseAt)
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [confirmAction, setConfirmAction] = useState<
    "open_now" | "close_now" | null
  >(null);
  const [runningAction, setRunningAction] = useState(false);

  const applyServerResponse = (data: {
    openAt: number | null;
    closeAt: number | null;
    status: EventStatus;
    serverNow: number;
  }) => {
    setOpenAt(data.openAt);
    setCloseAt(data.closeAt);
    setServerNow(data.serverNow);
    setStatus(data.status);
    setOpenInput(epochToIstInput(data.openAt));
    setCloseInput(epochToIstInput(data.closeAt));
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedOpen = istInputToEpoch(openInput);
    const parsedClose = istInputToEpoch(closeInput);

    if (!parsedOpen || !parsedClose) {
      setError("Select both open and close date/time in IST.");
      return;
    }

    if (parsedClose <= parsedOpen) {
      setError("Close time must be after open time.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/timer", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set",
          openAt: parsedOpen,
          closeAt: parsedClose,
        }),
      });
      const data = (await res.json()) as {
        openAt?: number | null;
        closeAt?: number | null;
        status?: EventStatus;
        serverNow?: number;
        error?: string;
      };
      if (!res.ok || !data.status || !data.serverNow) {
        setError(data.error || "Could not save schedule.");
        return;
      }
      applyServerResponse({
        openAt: data.openAt ?? null,
        closeAt: data.closeAt ?? null,
        status: data.status,
        serverNow: data.serverNow,
      });
      showToast({
        type: "success",
        title: "Schedule saved",
        message: "Event open and close times updated in IST.",
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not save schedule. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAction = async () => {
    if (!confirmAction) return;
    setRunningAction(true);
    try {
      const res = await fetch("/api/admin/timer", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: confirmAction }),
      });
      const data = (await res.json()) as {
        openAt?: number | null;
        closeAt?: number | null;
        status?: EventStatus;
        serverNow?: number;
        error?: string;
      };
      if (!res.ok || !data.status || !data.serverNow) {
        showToast({
          type: "error",
          title: "Action failed",
          message: data.error || "Please try again.",
        });
        return;
      }
      applyServerResponse({
        openAt: data.openAt ?? null,
        closeAt: data.closeAt ?? null,
        status: data.status,
        serverNow: data.serverNow,
      });
      showToast({
        type: "success",
        title:
          confirmAction === "open_now"
            ? "Event opened"
            : "Event closed",
        message:
          confirmAction === "open_now"
            ? "Students can now upload and replace posters."
            : "Poster uploads are now closed.",
      });
      setConfirmAction(null);
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not update event timer.",
      });
    } finally {
      setRunningAction(false);
    }
  };

  const badge = STATUS_BADGES[status];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">
            Event Timer
          </h1>
          <p className="mt-1 text-sm text-ink/75">
            Schedule when poster uploads open and close (India Standard Time, IST).
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold ${badge.cls}`}
        >
          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{badge.label}</span>
        </span>
      </div>

      {/* Live Countdown Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink/15 bg-mist/50 p-5">
        <div className="space-y-1 text-sm">
          <p>
            <span className="font-semibold text-ink">Opens: </span>
            <span className="text-ink/80">{formatIstDateTime(openAt)}</span>
          </p>
          <p>
            <span className="font-semibold text-ink">Closes: </span>
            <span className="text-ink/80">{formatIstDateTime(closeAt)}</span>
          </p>
        </div>
        <EventCountdown
          openAt={openAt}
          closeAt={closeAt}
          serverNow={serverNow}
          variant="admin"
          onStatusChange={setStatus}
        />
      </div>

      {/* Schedule Form */}
      <form
        onSubmit={handleSaveSchedule}
        noValidate
        className="space-y-5 rounded-2xl border border-ink/15 bg-mist/40 p-6"
      >
        <h2 className="font-display text-xl font-bold text-ink">
          Set Open &amp; Close Times (IST)
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="open-at-ist"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Open Date &amp; Time (IST)
            </label>
            <input
              id="open-at-ist"
              type="datetime-local"
              value={openInput}
              onChange={(e) => {
                setOpenInput(e.target.value);
                if (error) setError(null);
              }}
              className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
            />
          </div>

          <div>
            <label
              htmlFor="close-at-ist"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Close Date &amp; Time (IST)
            </label>
            <input
              id="close-at-ist"
              type="datetime-local"
              value={closeInput}
              onChange={(e) => {
                setCloseInput(e.target.value);
                if (error) setError(null);
              }}
              className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
            />
          </div>
        </div>

        {error ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-umber">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button
            type="submit"
            variant="primary"
            isLoading={saving}
            icon={<Save className="h-4 w-4" />}
          >
            {saving ? "Saving…" : "Save Schedule"}
          </Button>

          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="highlight"
              icon={<Play className="h-4 w-4" />}
              onClick={() => setConfirmAction("open_now")}
            >
              Open now
            </Button>
            <Button
              type="button"
              variant="danger"
              icon={<Lock className="h-4 w-4" />}
              onClick={() => setConfirmAction("close_now")}
            >
              Close now
            </Button>
          </div>
        </div>
      </form>

      <Modal
        open={confirmAction === "open_now"}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleQuickAction}
        isLoading={runningAction}
        title="Open event now?"
        description="Students will immediately be able to upload and replace posters. If the close time is in the past or unset, it will be set to 24 hours from now."
        confirmLabel="Open event now"
      />

      <Modal
        open={confirmAction === "close_now"}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleQuickAction}
        variant="danger"
        isLoading={runningAction}
        title="Close event now?"
        description="Students will no longer be able to upload or replace posters. You can reopen or extend the close time later."
        confirmLabel="Close event now"
      />
    </div>
  );
}
