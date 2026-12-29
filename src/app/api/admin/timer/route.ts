import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { computeEventStatus } from "@/lib/event/time";

type TimerAction = "set" | "open_now" | "close_now" | "clear";

export async function PUT(req: Request) {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      action?: TimerAction;
      openAt?: number | null;
      closeAt?: number | null;
    };

    const action = body.action ?? "set";
    const db = getAdminDb();
    const ref = db.collection("event").doc("main");
    const snap = await ref.get();
    const current = snap.exists ? snap.data() ?? {} : {};
    const now = Date.now();

    let nextOpenAt: number | null =
      typeof current.openAt === "number" ? current.openAt : null;
    let nextCloseAt: number | null =
      typeof current.closeAt === "number" ? current.closeAt : null;

    if (action === "set") {
      if (typeof body.openAt !== "number" || typeof body.closeAt !== "number") {
        return NextResponse.json(
          { error: "Select both open and close date/time in IST." },
          { status: 400 }
        );
      }
      if (body.closeAt <= body.openAt) {
        return NextResponse.json(
          { error: "Close time must be after open time." },
          { status: 400 }
        );
      }
      nextOpenAt = body.openAt;
      nextCloseAt = body.closeAt;
    } else if (action === "open_now") {
      nextOpenAt = now;
      if (!nextCloseAt || nextCloseAt <= now) {
        nextCloseAt = now + 24 * 60 * 60 * 1000;
      }
    } else if (action === "close_now") {
      if (!nextOpenAt || nextOpenAt > now) {
        nextOpenAt = now - 1000;
      }
      nextCloseAt = now;
    } else if (action === "clear") {
      nextOpenAt = null;
      nextCloseAt = null;
    }

    await ref.set(
      {
        openAt: nextOpenAt,
        closeAt: nextCloseAt,
      },
      { merge: true }
    );

    return NextResponse.json({
      ok: true,
      openAt: nextOpenAt,
      closeAt: nextCloseAt,
      status: computeEventStatus(nextOpenAt, nextCloseAt, now),
      serverNow: now,
    });
  } catch (err) {
    console.error("Failed to update timer:", err);
    return NextResponse.json(
      { error: "Could not update event timer. Please try again." },
      { status: 500 }
    );
  }
}
