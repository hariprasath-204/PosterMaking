import { NextResponse } from "next/server";

export async function GET() {
  let firebaseAdminError: string | null = null;
  try {
    const { getAdminDb } = await import("@/lib/firebase/admin");
    await getAdminDb().collection("event").doc("main").get();
  } catch (err) {
    firebaseAdminError =
      err instanceof Error ? err.message : "Unknown Firebase Admin error";
  }

  return NextResponse.json({
    ok: firebaseAdminError === null,
    env: {
      hasFirebaseProjectId: Boolean(process.env.FIREBASE_PROJECT_ID),
      hasFirebaseClientEmail: Boolean(process.env.FIREBASE_CLIENT_EMAIL),
      hasFirebasePrivateKey: Boolean(process.env.FIREBASE_PRIVATE_KEY),
      hasCloudinarySecret: Boolean(process.env.CLOUDINARY_API_SECRET),
    },
    firebaseAdminError,
  });
}
