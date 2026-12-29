import { connection } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  extractRawScores,
  resolveCriteria,
} from "@/lib/marks/leaderboard";
import {
  JudgeAccountClient,
  type AdminMarkRow,
  type JudgeInfo,
} from "@/components/admin/JudgeAccountClient";

export default async function AdminJudgeAccountPage() {
  await connection();
  const db = getAdminDb();

  const [judgeDoc, eventDoc, studentsSnap, marksSnap] = await Promise.all([
    db.collection("judge").doc("main").get(),
    db.collection("event").doc("main").get(),
    db.collection("students").get(),
    db.collection("marks").get(),
  ]);

  const judge: JudgeInfo | null = judgeDoc.exists
    ? {
        uid: String(judgeDoc.data()?.uid ?? ""),
        name: String(judgeDoc.data()?.name ?? ""),
        email: String(judgeDoc.data()?.email ?? ""),
      }
    : null;

  const submitted = Boolean(eventDoc.exists && eventDoc.data()?.submitted);
  const criteria = resolveCriteria(
    eventDoc.exists ? eventDoc.data()?.criteria : null
  );

  const studentNames = new Map<string, string>();
  for (const d of studentsSnap.docs) {
    studentNames.set(d.id, String(d.data().name ?? ""));
  }

  const marks: AdminMarkRow[] = marksSnap.docs
    .map((d) => {
      const data = d.data() as Record<string, unknown>;
      const rawScores = extractRawScores(data, criteria);
      const scores: Record<string, number> = {};
      for (const c of criteria) {
        scores[c.id] = Number(rawScores[c.id] ?? 0);
      }
      return {
        rollNo: d.id,
        name: studentNames.get(d.id) ?? "",
        scores,
        total: Number(data.total ?? 0),
      };
    })
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  return (
    <JudgeAccountClient
      initialJudge={judge}
      initialSubmitted={submitted}
      initialCriteria={criteria}
      initialMarks={marks}
    />
  );
}
