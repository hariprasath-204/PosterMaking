import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";

export async function GET() {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  const snap = await getAdminDb().collection("classes").orderBy("name").get();
  const classes = snap.docs.map((doc) => ({
    id: doc.id,
    name: String(doc.data().name ?? ""),
  }));
  return NextResponse.json({ classes });
}

export async function POST(req: Request) {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as { name?: string };
    const name = (body.name ?? "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Enter a class name." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const existing = await db.collection("classes").get();
    const duplicate = existing.docs.some(
      (d) => String(d.data().name ?? "").trim().toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      return NextResponse.json(
        { error: "That class already exists." },
        { status: 409 }
      );
    }

    const ref = await db.collection("classes").add({ name });
    return NextResponse.json({ classItem: { id: ref.id, name } });
  } catch (err) {
    console.error("Failed to add class:", err);
    return NextResponse.json(
      { error: "Could not add class. Please try again." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "Missing class ID." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const usedBy = await db
      .collection("students")
      .where("classId", "==", id)
      .limit(1)
      .get();

    if (!usedBy.empty) {
      return NextResponse.json(
        {
          error:
            "Cannot delete this class while students are assigned to it. Remove or update those students first.",
        },
        { status: 409 }
      );
    }

    await db.collection("classes").doc(id).delete();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to delete class:", err);
    return NextResponse.json(
      { error: "Could not delete class. Please try again." },
      { status: 500 }
    );
  }
}
