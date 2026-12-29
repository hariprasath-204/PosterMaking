import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  resolveCriteria,
  type JudgingCriterion,
} from "@/lib/marks/leaderboard";

function slugifyId(label: string, usedIds: Set<string>): string {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "criterion";

  let candidate = base;
  let n = 2;
  while (usedIds.has(candidate)) {
    candidate = `${base}_${n++}`;
  }
  usedIds.add(candidate);
  return candidate;
}

export async function GET() {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  const doc = await getAdminDb().collection("event").doc("main").get();
  const criteria = resolveCriteria(doc.exists ? doc.data()?.criteria : null);
  return NextResponse.json({ criteria });
}

export async function PUT(req: Request) {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const db = getAdminDb();
    const eventRef = db.collection("event").doc("main");
    const eventDoc = await eventRef.get();

    if (eventDoc.exists && eventDoc.data()?.submitted === true) {
      return NextResponse.json(
        { error: "Unlock marks before changing judging columns." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      criteria?: Array<{ id?: string; label?: string; max?: unknown }>;
    };

    const rawList = body.criteria ?? [];
    if (!Array.isArray(rawList) || rawList.length === 0) {
      return NextResponse.json(
        { error: "At least one judging column is required." },
        { status: 400 }
      );
    }

    const usedIds = new Set<string>();
    const normalized: JudgingCriterion[] = [];

    for (const item of rawList) {
      const label = String(item.label ?? "").trim();
      const max = Number(item.max ?? 0);
      if (!label) {
        return NextResponse.json(
          { error: "Every column must have a name." },
          { status: 400 }
        );
      }
      if (!Number.isFinite(max) || max <= 0 || max > 1000) {
        return NextResponse.json(
          { error: `Max mark for "${label}" must be between 1 and 1000.` },
          { status: 400 }
        );
      }

      const rawId = String(item.id ?? "").trim();
      const id =
        rawId && /^[a-z0-9_]+$/.test(rawId) && !usedIds.has(rawId)
          ? (usedIds.add(rawId), rawId)
          : slugifyId(label, usedIds);

      normalized.push({
        id,
        label,
        max: Math.round(max * 100) / 100,
      });
    }

    await eventRef.set({ criteria: normalized }, { merge: true });
    return NextResponse.json({ ok: true, criteria: normalized });
  } catch (err) {
    console.error("Failed to save judging criteria:", err);
    return NextResponse.json(
      { error: "Could not save judging columns." },
      { status: 500 }
    );
  }
}
