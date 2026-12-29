import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { normalizeRollNo } from "@/lib/cloudinary/server";
import { checkRateLimit, getClientIp } from "@/lib/auth/rateLimit";

export async function GET(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`lookup:${ip}`, 30, 60_000)) {
    return NextResponse.json(
      { error: "Too many lookups. Please wait a moment and try again." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(req.url);
  const rawRollNo = searchParams.get("rollNo") ?? "";
  const rollNo = normalizeRollNo(rawRollNo);

  if (!rollNo) {
    return NextResponse.json({ found: false });
  }

  try {
    const db = getAdminDb();
    const stuDoc = await db.collection("students").doc(rollNo).get();
    if (!stuDoc.exists) {
      return NextResponse.json({ found: false });
    }

    const data = stuDoc.data() ?? {};
    const classId = String(data.classId ?? "");
    let className = "";
    if (classId) {
      const clsDoc = await db.collection("classes").doc(classId).get();
      if (clsDoc.exists) {
        className = String(clsDoc.data()?.name ?? "");
      }
    }

    return NextResponse.json({
      found: true,
      name: String(data.name ?? ""),
      className,
    });
  } catch (err) {
    console.error("Student lookup failed:", err);
    return NextResponse.json(
      { error: "Could not check roll number. Please try again." },
      { status: 500 }
    );
  }
}
