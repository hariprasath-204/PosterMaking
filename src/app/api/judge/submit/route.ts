import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  buildLeaderboardRows,
  extractRawScores,
  resolveCriteria,
  validateMarkValues,
} from "@/lib/marks/leaderboard";

export async function POST() {
  const auth = await verifyApiRole("judge");
  if (!auth.ok) return auth.response;

  try {
    const db = getAdminDb();
    const [eventDoc, studentsSnap, classesSnap, postersSnap, marksSnap] =
      await Promise.all([
        db.collection("event").doc("main").get(),
        db.collection("students").get(),
        db.collection("classes").get(),
        db.collection("posters").get(),
        db.collection("marks").get(),
      ]);

    const criteria = resolveCriteria(
      eventDoc.exists ? eventDoc.data()?.criteria : null
    );

    const classMap = new Map<string, string>();
    for (const d of classesSnap.docs) {
      classMap.set(d.id, String(d.data().name ?? ""));
    }

    const posterSet = new Set<string>(postersSnap.docs.map((d) => d.id));
    const marksMap = new Map<
      string,
      ReturnType<typeof validateMarkValues>
    >();

    for (const d of marksSnap.docs) {
      const data = d.data() as Record<string, unknown>;
      const rawScores = extractRawScores(data, criteria);
      marksMap.set(d.id, validateMarkValues(rawScores, criteria));
    }

    const candidates = studentsSnap.docs.map((d) => {
      const data = d.data();
      const markCheck = marksMap.get(d.id);
      return {
        rollNo: d.id,
        name: String(data.name ?? ""),
        className: classMap.get(String(data.classId ?? "")) ?? "",
        hasPoster: posterSet.has(d.id),
        marks: markCheck && markCheck.ok ? markCheck.values : null,
      };
    });

    const rankedRows = buildLeaderboardRows(candidates, criteria);
    const now = Date.now();

    const batch = db.batch();
    batch.set(
      db.collection("event").doc("main"),
      { submitted: true },
      { merge: true }
    );
    batch.set(db.collection("leaderboard").doc("main"), {
      criteria,
      rankedRows,
      generatedAt: now,
    });
    await batch.commit();

    return NextResponse.json({
      ok: true,
      rankedCount: rankedRows.length,
    });
  } catch (err) {
    console.error("Failed to submit marks:", err);
    return NextResponse.json(
      { error: "Could not submit marks. Please try again." },
      { status: 500 }
    );
  }
}
