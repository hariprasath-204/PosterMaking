import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getEventData } from "@/lib/event/server";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png"]);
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
      fileType?: string;
      fileSize?: number;
    };

    const fileType = (body.fileType ?? "").toLowerCase();
    const fileSize = Number(body.fileSize ?? 0);

    if (!ALLOWED_TYPES.has(fileType)) {
      return NextResponse.json(
        { error: "Only JPG and PNG images are allowed." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File size must be 5 MB or less." },
        { status: 400 }
      );
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const folder = process.env.CLOUDINARY_FOLDER || "public";

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Cloudinary is not configured on the server." },
        { status: 500 }
      );
    }

    const rollNo = auth.user.rollNo!;
    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = `${rollNo}-${timestamp}`;
    const allowedFormats = "jpg,png";

    // Cloudinary requires parameters to be sorted alphabetically before signing
    const toSign =
      `allowed_formats=${allowedFormats}` +
      `&folder=${folder}` +
      `&public_id=${publicId}` +
      `&timestamp=${timestamp}` +
      apiSecret;

    const signature = crypto.createHash("sha1").update(toSign).digest("hex");

    return NextResponse.json({
      cloudName,
      apiKey,
      folder,
      publicId,
      timestamp,
      allowedFormats,
      signature,
    });
  } catch (err) {
    console.error("Upload signature error:", err);
    return NextResponse.json(
      { error: "Could not prepare upload. Please try again." },
      { status: 500 }
    );
  }
}
