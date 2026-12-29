import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";

export async function POST() {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    await getAdminDb()
      .collection("event")
      .doc("main")
      .set({ submitted: false }, { merge: true });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to unlock marks:", err);
    return NextResponse.json(
      { error: "Could not unlock marks." },
      { status: 500 }
    );
  }
}
