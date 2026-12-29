import Link from "next/link";
import { connection } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { getEventData } from "@/lib/event/server";
import { formatIstDateTime } from "@/lib/event/time";
import { PosterSheet } from "@/components/ui/PosterSheet";

const STATUS_LABELS = {
  not_set: { text: "Not set", badge: "bg-mist text-ink" },
  upcoming: { text: "Upcoming", badge: "bg-marigold text-ink" },
  open: { text: "Open", badge: "bg-emerald text-paper" },
  closed: { text: "Closed", badge: "bg-umber text-paper" },
} as const;

export default async function AdminOverviewPage() {
  await connection();
  const db = getAdminDb();
  const [{ event, status }, studentsSnap, postersSnap] = await Promise.all([
    getEventData(),
    db.collection("students").count().get(),
    db.collection("posters").count().get(),
  ]);

  const studentCount = studentsSnap.data().count;
  const posterCount = postersSnap.data().count;
  const pendingCount = Math.max(0, studentCount - posterCount);
  const badge = STATUS_LABELS[status];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">
            Studio Overview
          </h1>
          <p className="mt-1 text-sm text-ink/75">
            {event.name} — live counts and event schedule.
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold ${badge.badge}`}
        >
          Status: {badge.text}
        </span>
      </div>

      {/* Counts */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-ink/15 bg-mist/55 p-5">
          <p className="text-xs font-semibold tracking-wider text-ink/70 uppercase">
            Students
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-ink tabular-nums">
            {studentCount}
          </p>
        </div>

        <div className="rounded-xl border border-ink/15 bg-mist/55 p-5">
          <p className="text-xs font-semibold tracking-wider text-emerald uppercase">
            Posters Uploaded
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-emerald tabular-nums">
            {posterCount}
          </p>
        </div>

        <div className="rounded-xl border border-ink/15 bg-mist/55 p-5">
          <p className="text-xs font-semibold tracking-wider text-umber uppercase">
            Pending
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-umber tabular-nums">
            {pendingCount}
          </p>
        </div>
      </div>

      {/* Event Summary */}
      <PosterSheet>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wider text-plum uppercase">
              Current Theme
            </p>
            <h2 className="font-display text-2xl font-bold text-ink">
              {event.theme || "Theme not set yet"}
            </h2>
            {event.themeDescription ? (
              <p className="max-w-2xl text-sm text-ink/80">
                {event.themeDescription}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/event"
              className="rounded-lg bg-plum px-4 py-2 text-sm font-medium text-paper hover:bg-plum/90 no-underline"
            >
              Edit Event &amp; Classes
            </Link>
            <Link
              href="/admin/timer"
              className="rounded-lg border border-ink/15 bg-mist px-4 py-2 text-sm font-medium text-ink hover:bg-mist/80 no-underline"
            >
              Manage Timer
            </Link>
          </div>
        </div>

        <div className="mt-5 grid gap-3 border-t border-ink/10 pt-4 text-xs text-ink/75 sm:grid-cols-2">
          <div>
            <span className="font-semibold text-ink">Opens: </span>
            {formatIstDateTime(event.openAt)}
          </div>
          <div>
            <span className="font-semibold text-ink">Closes: </span>
            {formatIstDateTime(event.closeAt)}
          </div>
        </div>
      </PosterSheet>
    </div>
  );
}
