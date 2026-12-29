"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CheckCircle2,
  Image as ImageIcon,
  Lock,
  Save,
  Send,
  X,
} from "lucide-react";
import type { JudgingCriterion } from "@/lib/marks/leaderboard";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export interface JudgeStudentRow {
  rollNo: string;
  name: string;
  className: string;
  poster: {
    title: string;
    imageUrl: string;
  } | null;
  scores: Record<string, string>;
}

interface JudgeMarksClientProps {
  criteria: JudgingCriterion[];
  initialRows: JudgeStudentRow[];
  initialSubmitted: boolean;
}

function computeTotal(
  scores: Record<string, string>,
  criteria: JudgingCriterion[]
): number {
  let sum = 0;
  for (const c of criteria) {
    const raw = scores[c.id] ?? "";
    const num = raw === "" ? 0 : Number(raw);
    if (Number.isFinite(num)) sum += num;
  }
  return Math.round(sum * 100) / 100;
}

function isRowComplete(
  scores: Record<string, string>,
  criteria: JudgingCriterion[]
): boolean {
  return criteria.every((c) => {
    const val = scores[c.id];
    return val !== undefined && val !== "";
  });
}

export function JudgeMarksClient({
  criteria,
  initialRows,
  initialSubmitted,
}: JudgeMarksClientProps) {
  const { showToast } = useToast();
  const shouldReduceMotion = useReducedMotion();

  const [rows, setRows] = useState<JudgeStudentRow[]>(initialRows);
  const [submitted, setSubmitted] = useState(initialSubmitted);
  const [savingRoll, setSavingRoll] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activePosterRow, setActivePosterRow] =
    useState<JudgeStudentRow | null>(null);

  const missingWithPosterCount = useMemo(
    () =>
      rows.filter(
        (r) => r.poster !== null && !isRowComplete(r.scores, criteria)
      ).length,
    [rows, criteria]
  );

  const handleMarkChange = (
    rollNo: string,
    criterion: JudgingCriterion,
    rawValue: string
  ) => {
    if (submitted) return;
    if (rawValue !== "") {
      const num = Number(rawValue);
      if (!Number.isFinite(num) || num < 0 || num > criterion.max) {
        showToast({
          type: "warning",
          title: "Invalid mark",
          message: `${criterion.label} must be between 0 and ${criterion.max}.`,
        });
        return;
      }
    }

    setRows((prev) =>
      prev.map((r) =>
        r.rollNo === rollNo
          ? { ...r, scores: { ...r.scores, [criterion.id]: rawValue } }
          : r
      )
    );
  };

  const handleSaveRow = async (row: JudgeStudentRow) => {
    if (!isRowComplete(row.scores, criteria)) {
      showToast({
        type: "error",
        title: "Incomplete marks",
        message: `Enter all marks for ${row.rollNo} before saving.`,
      });
      return;
    }

    setSavingRoll(row.rollNo);
    try {
      const res = await fetch("/api/judge/marks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: [{ rollNo: row.rollNo, scores: row.scores }],
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Save failed",
          message: data.error || "Please try again.",
        });
        return;
      }
      showToast({
        type: "success",
        title: "Marks saved",
        message: `${row.rollNo} saved.`,
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not save marks.",
      });
    } finally {
      setSavingRoll(null);
    }
  };

  const handleSaveAll = async (): Promise<boolean> => {
    const completeRows = rows.filter((r) => isRowComplete(r.scores, criteria));
    if (completeRows.length === 0) {
      showToast({
        type: "warning",
        title: "Nothing to save",
        message: "Enter complete marks for at least one student.",
      });
      return false;
    }

    setSavingAll(true);
    try {
      const res = await fetch("/api/judge/marks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: completeRows.map((r) => ({
            rollNo: r.rollNo,
            scores: r.scores,
          })),
        }),
      });
      const data = (await res.json()) as { saved?: number; error?: string };
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Save all failed",
          message: data.error || "Please try again.",
        });
        return false;
      }
      showToast({
        type: "success",
        title: "All marks saved",
        message: `Saved marks for ${data.saved ?? completeRows.length} student(s).`,
      });
      return true;
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not save all marks.",
      });
      return false;
    } finally {
      setSavingAll(false);
    }
  };

  const handleSubmitAll = async () => {
    setSubmitting(true);
    try {
      const completeRows = rows.filter((r) => isRowComplete(r.scores, criteria));
      if (completeRows.length > 0) {
        const saveRes = await fetch("/api/judge/marks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rows: completeRows.map((r) => ({
              rollNo: r.rollNo,
              scores: r.scores,
            })),
          }),
        });
        if (!saveRes.ok) {
          const errData = (await saveRes.json()) as { error?: string };
          showToast({
            type: "error",
            title: "Save before submit failed",
            message: errData.error || "Please check the marks.",
          });
          return;
        }
      }

      const res = await fetch("/api/judge/submit", { method: "POST" });
      const data = (await res.json()) as {
        rankedCount?: number;
        error?: string;
      };
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Submit failed",
          message: data.error || "Please try again.",
        });
        return;
      }

      setSubmitted(true);
      setSubmitOpen(false);
      showToast({
        type: "success",
        title: "Marks submitted & locked",
        message: `Leaderboard generated with ${data.rankedCount ?? 0} ranked student(s).`,
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not submit marks.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Marks Table
          </h1>
          <p className="mt-1 text-xs text-ink/75">
            Click a roll number to view their poster in the side panel.
          </p>
        </div>

        {submitted ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald px-3.5 py-1.5 text-xs font-semibold text-paper">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Marks Submitted &amp; Locked</span>
          </span>
        ) : (
          <Button
            variant="primary"
            isLoading={savingAll}
            icon={<Save className="h-4 w-4" />}
            onClick={handleSaveAll}
          >
            {savingAll ? "Saving…" : "Save All"}
          </Button>
        )}
      </div>

      {/* Horizontally scrollable marks table */}
      <div className="overflow-x-auto rounded-2xl border border-ink/15 bg-paper shadow-xs">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-mist text-xs font-semibold tracking-wider text-ink uppercase">
            <tr>
              <th className="px-3.5 py-3">Roll No</th>
              <th className="px-3.5 py-3">Name</th>
              {criteria.map((c) => (
                <th key={c.id} className="px-2.5 py-3">
                  {c.label} ({c.max})
                </th>
              ))}
              <th className="px-3 py-3">Total</th>
              <th className="px-3.5 py-3 text-right">Save</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={criteria.length + 4}
                  className="px-4 py-10 text-center text-sm text-ink/60"
                >
                  No students found.
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => {
                const total = computeTotal(row.scores, criteria);
                return (
                  <tr
                    key={row.rollNo}
                    className={idx % 2 === 1 ? "bg-mist/30" : "bg-paper"}
                  >
                    <td className="px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => setActivePosterRow(row)}
                        className="inline-flex items-center gap-1.5 font-semibold text-plum underline decoration-plum/40 hover:decoration-plum cursor-pointer"
                      >
                        <span>{row.rollNo}</span>
                        {row.poster ? (
                          <ImageIcon
                            className="h-3.5 w-3.5 text-emerald"
                            aria-label="Poster uploaded"
                          />
                        ) : null}
                      </button>
                    </td>
                    <td className="px-3.5 py-2.5 text-ink">
                      <p className="font-medium">{row.name}</p>
                      {row.className ? (
                        <p className="text-[11px] text-ink/65">
                          {row.className}
                        </p>
                      ) : null}
                    </td>

                    {criteria.map((c) => (
                      <td key={c.id} className="px-2.5 py-2.5">
                        <input
                          type="number"
                          min={0}
                          max={c.max}
                          step="0.5"
                          disabled={submitted}
                          aria-label={`${row.rollNo} ${c.label}`}
                          value={row.scores[c.id] ?? ""}
                          onChange={(e) =>
                            handleMarkChange(row.rollNo, c, e.target.value)
                          }
                          className="w-20 rounded-lg border-2 border-ink/20 bg-paper px-2.5 py-1.5 text-sm font-medium tabular-nums text-ink focus:border-plum disabled:bg-mist/50 disabled:opacity-70"
                        />
                      </td>
                    ))}

                    <td className="px-3 py-2.5 font-display text-base font-bold tabular-nums text-ink">
                      {total}
                    </td>

                    <td className="px-3.5 py-2.5 text-right">
                      <Button
                        variant="secondary"
                        disabled={submitted}
                        isLoading={savingRoll === row.rollNo}
                        onClick={() => handleSaveRow(row)}
                        className="px-3 py-1.5 text-xs"
                      >
                        Save
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Bottom-right Submit */}
      {!submitted && rows.length > 0 ? (
        <div className="flex justify-end pt-2">
          <Button
            variant="highlight"
            icon={<Send className="h-4 w-4" />}
            onClick={() => setSubmitOpen(true)}
          >
            Submit Final Marks
          </Button>
        </div>
      ) : null}

      {/* Poster Side Panel */}
      <AnimatePresence>
        {activePosterRow ? (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActivePosterRow(null)}
              className="fixed inset-0 bg-ink/50"
              aria-hidden="true"
            />
            <motion.aside
              initial={shouldReduceMotion ? { opacity: 0 } : { x: "100%" }}
              animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { x: "100%" }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="relative z-10 flex h-full w-full max-w-lg flex-col border-l-2 border-ink/15 bg-paper shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-ink/10 bg-mist/45 px-5 py-4">
                <div>
                  <p className="font-display text-lg font-bold text-ink">
                    {activePosterRow.rollNo} — {activePosterRow.name}
                  </p>
                  <p className="text-xs text-ink/75">
                    {activePosterRow.poster
                      ? activePosterRow.poster.title
                      : "No poster uploaded"}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close poster panel"
                  onClick={() => setActivePosterRow(null)}
                  className="rounded-lg p-1.5 text-ink/70 hover:bg-mist hover:text-ink cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-1 items-center justify-center overflow-auto p-5">
                {activePosterRow.poster ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activePosterRow.poster.imageUrl}
                    alt={activePosterRow.poster.title}
                    className="max-h-[78vh] w-auto rounded-xl border border-ink/15 object-contain shadow-sm"
                  />
                ) : (
                  <div className="text-center text-sm text-ink/65">
                    <ImageIcon
                      className="mx-auto mb-2 h-10 w-10 text-ink/35"
                      aria-hidden="true"
                    />
                    <p>This student has not uploaded a poster yet.</p>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Submit Confirmation Modal */}
      <Modal
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        onConfirm={handleSubmitAll}
        isLoading={submitting}
        title="Submit final marks?"
        description={
          missingWithPosterCount > 0
            ? `Warning: ${missingWithPosterCount} student(s) with uploaded posters still have missing marks. Submitting will lock all marks and build the leaderboard.`
            : "Submitting will lock all marks and build the final leaderboard. Only the admin can unlock marks afterwards."
        }
        confirmLabel="Submit & lock marks"
      >
        <div className="flex items-center gap-2 rounded-lg bg-mist/60 px-3 py-2 text-xs text-ink/80">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
          <span>Only students with a poster and complete marks are ranked.</span>
        </div>
      </Modal>
    </div>
  );
}
