"use client";

import React from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Award, Download } from "lucide-react";
import type {
  JudgingCriterion,
  LeaderboardRow,
} from "@/lib/marks/leaderboard";
import { Button } from "@/components/ui/Button";

interface LeaderboardClientProps {
  eventName: string;
  theme: string;
  generatedAt: number | null;
  submitted: boolean;
  criteria: JudgingCriterion[];
  rows: LeaderboardRow[];
}

export function LeaderboardClient({
  eventName,
  theme,
  generatedAt,
  submitted,
  criteria,
  rows,
}: LeaderboardClientProps) {
  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const dateStr = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
    }).format(generatedAt ? new Date(generatedAt) : new Date());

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
      body: rows.map((r) => [
        String(r.rank),
        r.rollNo,
        r.name,
        r.className,
        String(r.total),
      ]),
      headStyles: {
        fillColor: [74, 31, 69], // --plum
        textColor: [251, 246, 236], // --paper
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [237, 228, 214], // --mist
      },
      styles: {
        textColor: [35, 31, 32], // --ink
        fontSize: 10,
      },
    });

    doc.save("posterverse-leaderboard.pdf");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">
            Leaderboard
          </h1>
          <p className="mt-1 text-sm text-ink/75">
            {submitted
              ? `${rows.length} ranked student${rows.length === 1 ? "" : "s"}.`
              : "Waiting for the judge to submit final marks."}
          </p>
        </div>

        <Button
          variant="primary"
          disabled={rows.length === 0}
          icon={<Download className="h-4 w-4" />}
          onClick={handleExportPdf}
        >
          Export PDF
        </Button>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-ink/15 bg-mist/40 px-6 py-16 text-center">
          <Award className="h-10 w-10 text-ink/40" aria-hidden="true" />
          <p className="mt-3 font-display text-lg font-bold text-ink">
            No leaderboard yet
          </p>
          <p className="mt-1 text-sm text-ink/70">
            The leaderboard appears once the judge submits marks for students
            who uploaded a poster.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-ink/15 bg-paper">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-mist text-xs font-semibold tracking-wider text-ink uppercase">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Class</th>
                {criteria.map((c) => (
                  <th key={c.id} className="px-3 py-3">
                    {c.label}
                  </th>
                ))}
                <th className="px-4 py-3">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {rows.map((r, idx) => {
                const legacy = r as unknown as Record<string, unknown>;
                return (
                  <tr
                    key={r.rollNo}
                    className={idx % 2 === 1 ? "bg-mist/30" : "bg-paper"}
                  >
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex h-7 min-w-[1.75rem] items-center justify-center rounded-full px-2 text-xs font-bold ${
                          r.rank === 1
                            ? "bg-marigold text-ink"
                            : r.rank <= 3
                              ? "bg-plum text-paper"
                              : "bg-mist text-ink"
                        }`}
                      >
                        #{r.rank}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-ink">
                      {r.rollNo}
                    </td>
                    <td className="px-4 py-3 text-ink">{r.name}</td>
                    <td className="px-4 py-3 text-ink/80">{r.className}</td>
                    {criteria.map((c) => (
                      <td
                        key={c.id}
                        className="px-3 py-3 tabular-nums text-ink/85"
                      >
                        {r.scores?.[c.id] ?? Number(legacy[c.id] ?? 0)}
                      </td>
                    ))}
                    <td className="px-4 py-3 font-display text-base font-bold tabular-nums text-ink">
                      {r.total}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
