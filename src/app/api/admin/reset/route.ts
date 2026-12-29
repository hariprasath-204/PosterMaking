import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { deleteCloudinaryImage } from "@/lib/cloudinary/server";

export type ResetStepId = "cloudinary" | "student_auth" | "judge" | "firestore";

export async function GET() {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  const db = getAdminDb();
  const [students, posters, marks, classes, judge, eventDoc] = await Promise.all([
    db.collection("students").count().get(),
    db.collection("posters").count().get(),
    db.collection("marks").count().get(),
    db.collection("classes").count().get(),
    db.collection("judge").doc("main").get(),
    db.collection("event").doc("main").get(),
  ]);

  return NextResponse.json({
    counts: {
      students: students.data().count,
      posters: posters.data().count,
      marks: marks.data().count,
      classes: classes.data().count,
      judge: judge.exists ? 1 : 0,
      event: eventDoc.exists ? 1 : 0,
    },
  });
}

export async function POST(req: Request) {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      step?: ResetStepId;
      confirmation?: string;
      idToken?: string;
    };

    if (body.confirmation !== "RESET ALL") {
      return NextResponse.json(
        { error: 'Type "RESET ALL" to confirm.' },
        { status: 400 }
      );
    }

    if (!body.idToken) {
      return NextResponse.json(
        { error: "Re-enter your admin password to continue." },
        { status: 401 }
      );
    }

    const adminAuth = getAdminAuth();
    const decoded = await adminAuth.verifyIdToken(body.idToken, true);
    if (decoded.admin !== true) {
      return NextResponse.json(
        { error: "Admin verification failed." },
        { status: 403 }
      );
    }

    const authAgeSec = Math.floor(Date.now() / 1000) - (decoded.auth_time ?? 0);
    if (authAgeSec > 300) {
      return NextResponse.json(
        { error: "Password verification expired. Re-enter your password." },
        { status: 401 }
      );
    }

    const db = getAdminDb();
    const step = body.step;

    if (step === "cloudinary") {
      const postersSnap = await db.collection("posters").get();
      const publicIds = postersSnap.docs
        .map((d) => String(d.data().publicId ?? ""))
        .filter(Boolean);

      for (let i = 0; i < publicIds.length; i += 20) {
        await Promise.all(
          publicIds.slice(i, i + 20).map((pid) => deleteCloudinaryImage(pid))
        );
      }

      return NextResponse.json({ ok: true, deletedImages: publicIds.length });
    }

    if (step === "student_auth") {
      let pageToken: string | undefined;
      let deletedCount = 0;
      do {
        const list = await adminAuth.listUsers(1000, pageToken);
        const studentUids = list.users
          .filter(
            (u) =>
              u.customClaims?.admin !== true &&
              (u.uid.startsWith("student:") || u.customClaims?.student === true)
          )
          .map((u) => u.uid);

        for (let i = 0; i < studentUids.length; i += 100) {
          const batch = studentUids.slice(i, i + 100);
          await adminAuth.deleteUsers(batch);
          deletedCount += batch.length;
        }
        pageToken = list.pageToken;
      } while (pageToken);

      return NextResponse.json({ ok: true, deletedUsers: deletedCount });
    }

    if (step === "judge") {
      const judgeDoc = await db.collection("judge").doc("main").get();
      if (judgeDoc.exists) {
        const uid = String(judgeDoc.data()?.uid ?? "");
        if (uid) {
          try {
            await adminAuth.deleteUser(uid);
          } catch (err: unknown) {
            const code = (err as { code?: string })?.code;
            if (code !== "auth/user-not-found") throw err;
          }
        }
        await db.collection("judge").doc("main").delete();
      }
      return NextResponse.json({ ok: true });
    }

    if (step === "firestore") {
      const collections = [
        "posters",
        "marks",
        "students",
        "classes",
        "leaderboard",
        "event",
      ];

      for (const col of collections) {
        const snap = await db.collection(col).get();
        const refs = snap.docs.map((d) => d.ref);
        for (let i = 0; i < refs.length; i += 400) {
          const batch = db.batch();
          for (const ref of refs.slice(i, i + 400)) {
            batch.delete(ref);
          }
          await batch.commit();
        }
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown reset step." }, { status: 400 });
  } catch (err) {
    console.error("Reset step failed:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Reset failed partway. You can run it again.",
      },
      { status: 500 }
    );
  }
}
