"use client";

import React, { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  RotateCcw,
} from "lucide-react";
import { getFirebaseClientAuth } from "@/lib/firebase/client";
import type { ResetStepId } from "@/app/api/admin/reset/route";
import type { LeaderboardRow } from "@/lib/marks/leaderboard";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

interface ResetCounts {
  students: number;
  posters: number;
  marks: number;
  classes: number;
  judge: number;
  event: number;
}

interface ResetClientProps {
  adminEmail: string;
  initialCounts: ResetCounts;
  eventName: string;
  theme: string;
  leaderboardRows: LeaderboardRow[];
}

const STEPS: Array<{ id: ResetStepId; label: string }> = [
  { id: "cloudinary", label: "Delete poster images from Cloudinary" },
  { id: "student_auth", label: "Delete student sign-ins from Firebase Auth" },
  { id: "judge", label: "Delete judge account" },
  { id: "firestore", label: "Clear Firestore collections (students, classes, event, posters, marks, leaderboard)" },
];

export function ResetClient({
  adminEmail,
  initialCounts,
  eventName,
  theme,
  leaderboardRows,
}: ResetClientProps) {
  const { showToast } = useToast();

  const [counts, setCounts] = useState<ResetCounts>(initialCounts);
  const [confirmText, setConfirmText] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<ResetStepId[]>([]);
  const [failedStep, setFailedStep] = useState<{
    id: ResetStepId;
    message: string;
  } | null>(null);

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const dateStr = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
    }).format(new Date());

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(35, 31, 32);
    doc.text(eventName || "PosterVerse", 14, 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Theme: ${theme || "—"}`, 14, 25);
    doc.text(`Date: ${dateStr}`, 14, 31);

    autoTable(doc, {
      startY: 38,
      head: [["Rank", "Roll No", "Name", "Class", "Total"]],
      body: leaderboardRows.map((r) => [
        String(r.rank),
        r.rollNo,
        r.name,
        r.className,
        String(r.total),
      ]),
      headStyles: { fillColor: [74, 31, 69], textColor: [251, 246, 236] },
      alternateRowStyles: { fillColor: [237, 228, 214] },
      styles: { textColor: [35, 31, 32], fontSize: 10 },
    });

    doc.save("posterverse-leaderboard.pdf");
  };

  const refreshCounts = async () => {
    const res = await fetch("/api/admin/reset");
    if (res.ok) {
      const data = (await res.json()) as { counts?: ResetCounts };
      if (data.counts) setCounts(data.counts);
    }
  };

  const openConfirmModal = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (confirmText !== "RESET ALL") {
      setError('Type "RESET ALL" in the confirmation box.');
      return;
    }
    if (!password) {
      setError("Re-enter your admin password.");
      return;
    }
    setConfirmOpen(true);
  };

  const runReset = async () => {
    setConfirmOpen(false);
    setRunning(true);
    setFailedStep(null);

    try {
      const auth = getFirebaseClientAuth();
      const cred = await signInWithEmailAndPassword(auth, adminEmail, password);
      const idToken = await cred.user.getIdToken(true);

      const remaining = STEPS.filter((s) => !completedSteps.includes(s.id));
      for (const step of remaining) {
        const res = await fetch("/api/admin/reset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            step: step.id,
            confirmation: "RESET ALL",
            idToken,
          }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setFailedStep({
            id: step.id,
            message: data.error || "Step failed.",
          });
          await refreshCounts();
          showToast({
            type: "error",
            title: "Reset paused partway",
            message: "See what is left below and run again.",
          });
          return;
        }
        setCompletedSteps((prev) => [...prev, step.id]);
      }

      await refreshCounts();
      setConfirmText("");
      setPassword("");
      showToast({
        type: "success",
        title: "All data reset",
        message: "Event data cleared. Your admin account was kept.",
      });
    } catch {
      setError("Incorrect admin password. Check it and try again.");
      showToast({
        type: "error",
        title: "Password verification failed",
        message: "Check your admin password and try again.",
      });
    } finally {
      setRunning(false);
    }
  };

  const progressPct = Math.round((completedSteps.length / STEPS.length) * 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">
          Reset All Data
        </h1>
        <p className="mt-1 text-sm text-ink/75">
          Clears all students, classes, event details, posters, marks,
          leaderboard, judge account, and Cloudinary images. Keeps the admin
          account.
        </p>
      </div>

      {/* Exports before reset */}
      <div className="rounded-2xl border border-ink/15 bg-mist/45 p-5">
        <h2 className="font-display text-lg font-bold text-ink">
          1. Download Backups First
        </h2>
        <p className="mt-1 text-xs text-ink/75">
          Save your student list and final leaderboard before resetting.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href="/api/admin/students/export"
            className="inline-flex items-center gap-2 rounded-lg border border-ink/15 bg-paper px-4 py-2.5 text-sm font-medium text-ink hover:bg-mist no-underline"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export Students Excel</span>
          </a>
          <Button
            variant="secondary"
            disabled={leaderboardRows.length === 0}
            icon={<Download className="h-4 w-4" />}
            onClick={handleExportPdf}
          >
            Export Leaderboard PDF
          </Button>
        </div>
      </div>

      {/* Current counts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Students", val: counts.students },
          { label: "Posters", val: counts.posters },
          { label: "Marks", val: counts.marks },
          { label: "Classes", val: counts.classes },
          { label: "Judge", val: counts.judge },
          { label: "Event", val: counts.event },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-ink/15 bg-paper p-3.5 text-center"
          >
            <p className="text-[11px] font-semibold text-ink/65 uppercase">
              {item.label}
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-ink">
              {item.val}
            </p>
          </div>
        ))}
      </div>

      {/* Progress bar & step checklist */}
      {(running || completedSteps.length > 0 || failedStep) ? (
        <div className="space-y-3 rounded-2xl border border-ink/15 bg-paper p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-ink">
            <span>Reset Progress</span>
            <span className="tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-mist">
            <div
              className="h-full rounded-full bg-marigold transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <ul className="space-y-2 pt-2 text-xs">
            {STEPS.map((s) => {
              const done = completedSteps.includes(s.id);
              const failed = failedStep?.id === s.id;
              return (
                <li key={s.id} className="flex items-center gap-2">
                  {done ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald"
                      aria-hidden="true"
                    />
                  ) : failed ? (
                    <AlertTriangle
                      className="h-4 w-4 shrink-0 text-umber"
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border-2 border-ink/25"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={
                      done
                        ? "font-medium text-emerald"
                        : failed
                          ? "font-semibold text-umber"
                          : "text-ink/75"
                    }
                  >
                    {s.label}
                    {failed && failedStep ? ` — ${failedStep.message}` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {/* Confirmation form */}
      <form
        onSubmit={openConfirmModal}
        noValidate
        className="max-w-lg space-y-4 rounded-2xl border-2 border-umber/35 bg-paper p-6"
      >
        <div className="flex items-center gap-2 text-umber">
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold">
            2. Confirm Permanent Reset
          </h2>
        </div>

        <div>
          <label
            htmlFor="reset-confirm-text"
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            Type <strong>RESET ALL</strong> to confirm
          </label>
          <input
            id="reset-confirm-text"
            type="text"
            disabled={running}
            value={confirmText}
            onChange={(e) => {
              setConfirmText(e.target.value);
              if (error) setError(null);
            }}
            placeholder="RESET ALL"
            className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm font-semibold text-ink focus:border-plum"
          />
        </div>

        <div>
          <label
            htmlFor="reset-admin-password"
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            Re-enter Admin Password ({adminEmail})
          </label>
          <input
            id="reset-admin-password"
            type="password"
            disabled={running}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Enter admin password"
            className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
          />
        </div>

        {error ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-umber">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : null}

        <Button
          type="submit"
          variant="danger"
          isLoading={running}
          icon={<RotateCcw className="h-4 w-4" />}
        >
          {running
            ? "Resetting…"
            : failedStep
              ? "Resume Reset"
              : "Reset All Data"}
        </Button>
      </form>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={runReset}
        variant="danger"
        title="Reset all event data?"
        description="This will permanently delete all students, posters, marks, classes, leaderboard, judge account, and Cloudinary images. Your admin account will be kept."
        confirmLabel="Reset all data"
      />
    </div>
  );
}
