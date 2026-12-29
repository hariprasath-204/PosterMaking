import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { normalizeRollNo } from "@/lib/cloudinary/server";
import {
  resolveCriteria,
  validateMarkValues,
} from "@/lib/marks/leaderboard";

interface MarkInputRow {
  rollNo: string;
  scores?: Record<string, unknown>;
  [key: string]: unknown;
}

export async function POST(req: Request) {
  const auth = await verifyApiRole("judge");
  if (!auth.ok) return auth.response;

  try {
    const db = getAdminDb();
    const eventDoc = await db.collection("event").doc("main").get();
    if (eventDoc.exists && eventDoc.data()?.submitted === true) {
      return NextResponse.json(
        { error: "Marks are locked after submission. Ask the admin to unlock them." },
        { status: 403 }
      );
    }

    const criteria = resolveCriteria(
      eventDoc.exists ? eventDoc.data()?.criteria : null
    );

    const body = (await req.json()) as { rows?: MarkInputRow[] };
    const rows = body.rows ?? [];
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "No marks provided to save." },
        { status: 400 }
      );
    }

    const validated: Array<{
      rollNo: string;
      scores: Record<string, number>;
      total: number;
    }> = [];

    for (const row of rows) {
      const rollNo = normalizeRollNo(row.rollNo ?? "");
      if (!rollNo) {
        return NextResponse.json(
          { error: "Missing roll number in marks." },
          { status: 400 }
        );
      }
      const rawScores =
        row.scores && typeof row.scores === "object" ? row.scores : row;
      const check = validateMarkValues(rawScores, criteria);
      if (!check.ok) {
        return NextResponse.json(
          { error: `${rollNo}: ${check.error}` },
          { status: 400 }
        );
      }
      validated.push({ rollNo, ...check.values });
    }

    const now = Date.now();
    for (let i = 0; i < validated.length; i += 400) {
      const batch = db.batch();
      for (const item of validated.slice(i, i + 400)) {
        batch.set(db.collection("marks").doc(item.rollNo), {
          scores: item.scores,
          ...item.scores,
          total: item.total,
          updatedAt: now,
        });
      }
      await batch.commit();
    }

    return NextResponse.json({ ok: true, saved: validated.length });
  } catch (err) {
    console.error("Failed to save marks:", err);
    return NextResponse.json(
      { error: "Could not save marks. Please try again." },
      { status: 500 }
    );
  }
}
