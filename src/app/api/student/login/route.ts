import { NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { normalizeRollNo } from "@/lib/cloudinary/server";
import { checkRateLimit, getClientIp } from "@/lib/auth/rateLimit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`login:${ip}`, 20, 60_000)) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as { rollNo?: string };
    const rollNo = normalizeRollNo(body.rollNo ?? "");

    if (!rollNo) {
      return NextResponse.json(
        { error: "Enter your roll number." },
        { status: 400 }
      );
    }

    const stuDoc = await getAdminDb().collection("students").doc(rollNo).get();
    if (!stuDoc.exists) {
      return NextResponse.json(
        { error: "Roll number not found. Check it or ask your coordinator." },
        { status: 404 }
      );
    }

    const customToken = await getAdminAuth().createCustomToken(
      `student:${rollNo}`,
      {
        student: true,
        rollNo,
      }
    );

    return NextResponse.json({ customToken, rollNo });
  } catch (err) {
    console.error("Student login failed:", err);
    return NextResponse.json(
      { error: "Could not sign in. Please try again." },
      { status: 500 }
    );
  }
}
