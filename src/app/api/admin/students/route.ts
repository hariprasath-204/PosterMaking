import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  deleteCloudinaryImage,
  normalizeRollNo,
} from "@/lib/cloudinary/server";

export async function GET() {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  const db = getAdminDb();
  const [studentsSnap, classesSnap] = await Promise.all([
    db.collection("students").get(),
    db.collection("classes").orderBy("name").get(),
  ]);

  const classMap = new Map<string, string>();
  const classes = classesSnap.docs.map((d) => {
    const name = String(d.data().name ?? "");
    classMap.set(d.id, name);
    return { id: d.id, name };
  });

  const students = studentsSnap.docs
    .map((d) => {
      const data = d.data();
      const classId = String(data.classId ?? "");
      return {
        rollNo: d.id,
        name: String(data.name ?? ""),
        classId,
        className: classMap.get(classId) ?? "Unknown",
        status: data.status === "Complete" ? "Complete" : "Pending",
      };
    })
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  return NextResponse.json({ students, classes });
}

export async function POST(req: Request) {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      rollNo?: string;
      name?: string;
      classId?: string;
    };

    const rollNo = normalizeRollNo(body.rollNo ?? "");
    const name = (body.name ?? "").trim();
    const classId = (body.classId ?? "").trim();

    if (!rollNo) {
      return NextResponse.json(
        { error: "Enter a roll number." },
        { status: 400 }
      );
    }
    if (!name) {
      return NextResponse.json(
        { error: "Enter the student's name." },
        { status: 400 }
      );
    }
    if (!classId) {
      return NextResponse.json(
        { error: "Select a class." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const [classDoc, studentDoc] = await Promise.all([
      db.collection("classes").doc(classId).get(),
      db.collection("students").doc(rollNo).get(),
    ]);

    if (!classDoc.exists) {
      return NextResponse.json(
        { error: "Selected class does not exist." },
        { status: 400 }
      );
    }
    if (studentDoc.exists) {
      return NextResponse.json(
        { error: `Student ${rollNo} already exists.` },
        { status: 409 }
      );
    }

    await db.collection("students").doc(rollNo).set({
      name,
      classId,
      status: "Pending",
    });

    return NextResponse.json({
      student: {
        rollNo,
        name,
        classId,
        className: String(classDoc.data()?.name ?? ""),
        status: "Pending",
      },
    });
  } catch (err) {
    console.error("Failed to add student:", err);
    return NextResponse.json(
      { error: "Could not add student. Please try again." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const deleteAll = searchParams.get("all") === "true";
    const db = getAdminDb();

    if (deleteAll) {
      const body = (await req.json().catch(() => ({}))) as {
        confirmation?: string;
      };
      if (body.confirmation !== "DELETE ALL") {
        return NextResponse.json(
          { error: 'Type "DELETE ALL" to confirm.' },
          { status: 400 }
        );
      }

      // Delete posters (+ Cloudinary images), marks, and students in batches of 400
      const [postersSnap, marksSnap, studentsSnap] = await Promise.all([
        db.collection("posters").get(),
        db.collection("marks").get(),
        db.collection("students").get(),
      ]);

      const publicIds = postersSnap.docs
        .map((d) => String(d.data().publicId ?? ""))
        .filter(Boolean);

      await Promise.allSettled(
        publicIds.map((pid) => deleteCloudinaryImage(pid))
      );

      const allRefs = [
        ...postersSnap.docs.map((d) => d.ref),
        ...marksSnap.docs.map((d) => d.ref),
        ...studentsSnap.docs.map((d) => d.ref),
      ];

      for (let i = 0; i < allRefs.length; i += 400) {
        const batch = db.batch();
        for (const ref of allRefs.slice(i, i + 400)) {
          batch.delete(ref);
        }
        await batch.commit();
      }

      return NextResponse.json({ ok: true, deleted: studentsSnap.size });
    }

    const rawRollNo = searchParams.get("rollNo") ?? "";
    const rollNo = normalizeRollNo(rawRollNo);
    if (!rollNo) {
      return NextResponse.json(
        { error: "Missing roll number." },
        { status: 400 }
      );
    }

    const posterDoc = await db.collection("posters").doc(rollNo).get();
    if (posterDoc.exists) {
      const publicId = String(posterDoc.data()?.publicId ?? "");
      if (publicId) {
        await deleteCloudinaryImage(publicId);
      }
    }

    const batch = db.batch();
    batch.delete(db.collection("students").doc(rollNo));
    batch.delete(db.collection("posters").doc(rollNo));
    batch.delete(db.collection("marks").doc(rollNo));
    await batch.commit();

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to delete student(s):", err);
    return NextResponse.json(
      { error: "Could not delete student(s). Please try again." },
      { status: 500 }
    );
  }
}
