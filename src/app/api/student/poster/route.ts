import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { getEventData } from "@/lib/event/server";
import { deleteCloudinaryImage } from "@/lib/cloudinary/server";

const ALLOWED_FORMATS = new Set(["jpg", "jpeg", "png"]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const auth = await verifyApiRole("student");
  if (!auth.ok) return auth.response;

  const { status } = await getEventData();
  if (status !== "open") {
    return NextResponse.json(
      { error: "Uploads are currently closed." },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      title?: string;
      imageUrl?: string;
      publicId?: string;
      bytes?: number;
      format?: string;
    };

    const title = (body.title ?? "").trim();
    const imageUrl = (body.imageUrl ?? "").trim();
    const publicId = (body.publicId ?? "").trim();
    const bytes = Number(body.bytes ?? 0);
    const format = (body.format ?? "").toLowerCase();

    if (!title) {
      return NextResponse.json(
        { error: "Enter a poster title." },
        { status: 400 }
      );
    }
    if (!imageUrl || !publicId) {
      return NextResponse.json(
        { error: "Missing uploaded poster details." },
        { status: 400 }
      );
    }
    if (!ALLOWED_FORMATS.has(format)) {
      return NextResponse.json(
        { error: "Only JPG and PNG images are allowed." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(bytes) || bytes <= 0 || bytes > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Poster file must be 5 MB or less." },
        { status: 400 }
      );
    }

    const rollNo = auth.user.rollNo!;
    const db = getAdminDb();

    // Remove previous Cloudinary image if replacing
    const prevPoster = await db.collection("posters").doc(rollNo).get();
    if (prevPoster.exists) {
      const oldPublicId = String(prevPoster.data()?.publicId ?? "");
      if (oldPublicId && oldPublicId !== publicId) {
        await deleteCloudinaryImage(oldPublicId);
      }
    }

    const batch = db.batch();
    batch.set(db.collection("posters").doc(rollNo), {
      title,
      imageUrl,
      publicId,
      uploadedAt: Date.now(),
    });
    batch.set(
      db.collection("students").doc(rollNo),
      { status: "Complete" },
      { merge: true }
    );
    await batch.commit();

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to save poster:", err);
    return NextResponse.json(
      { error: "Could not save poster. Please try again." },
      { status: 500 }
    );
  }
}
