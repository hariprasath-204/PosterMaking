import { Suspense } from "react";
import { requireSessionRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  extractRawScores,
  resolveCriteria,
} from "@/lib/marks/leaderboard";
import { JudgeHeader } from "@/components/judge/JudgeHeader";
import {
  JudgeMarksClient,
  type JudgeStudentRow,
} from "@/components/judge/JudgeMarksClient";
import { Skeleton } from "@/components/ui/Skeleton";

async function JudgeContent() {
  const user = await requireSessionRole("judge");
  const db = getAdminDb();

  const [eventDoc, studentsSnap, classesSnap, postersSnap, marksSnap] =
    await Promise.all([
      db.collection("event").doc("main").get(),
      db.collection("students").get(),
      db.collection("classes").get(),
      db.collection("posters").get(),
      db.collection("marks").get(),
    ]);

  const submitted = Boolean(eventDoc.exists && eventDoc.data()?.submitted);
  const criteria = resolveCriteria(
    eventDoc.exists ? eventDoc.data()?.criteria : null
  );

  const classMap = new Map<string, string>();
  for (const d of classesSnap.docs) {
    classMap.set(d.id, String(d.data().name ?? ""));
  }

  const posterMap = new Map<string, { title: string; imageUrl: string }>();
  for (const d of postersSnap.docs) {
    const data = d.data();
    posterMap.set(d.id, {
      title: String(data.title ?? ""),
      imageUrl: String(data.imageUrl ?? ""),
    });
  }

  const marksMap = new Map<string, Record<string, string>>();
  for (const d of marksSnap.docs) {
    const data = d.data() as Record<string, unknown>;
    const raw = extractRawScores(data, criteria);
    const scores: Record<string, string> = {};
    for (const c of criteria) {
      const val = raw[c.id];
      scores[c.id] =
        val !== undefined && val !== null && val !== "" ? String(val) : "";
    }
    marksMap.set(d.id, scores);
  }

  const rows: JudgeStudentRow[] = studentsSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        rollNo: d.id,
        name: String(data.name ?? ""),
        className: classMap.get(String(data.classId ?? "")) ?? "",
        poster: posterMap.get(d.id) ?? null,
        scores: marksMap.get(d.id) ?? {},
      };
    })
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-paper">
      <JudgeHeader email={user.email} />
      <main className="w-full flex-1 p-4 sm:p-6 lg:p-8">
        <JudgeMarksClient
          criteria={criteria}
          initialRows={rows}
          initialSubmitted={submitted}
        />
      </main>
    </div>
  );
}

export default function JudgePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl space-y-4 p-6">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      }
    >
      <JudgeContent />
    </Suspense>
  );
}
