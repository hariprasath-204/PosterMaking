import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { getEventData } from "@/lib/event/server";

export async function GET() {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  const data = await getEventData();
  return NextResponse.json(data);
}

export async function PUT(req: Request) {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      name?: string;
      theme?: string;
      themeDescription?: string;
      titleRule?: string;
      rules?: string;
    };

    const name = (body.name ?? "").trim();
    const theme = (body.theme ?? "").trim();
    const themeDescription = (body.themeDescription ?? "").trim();
    const titleRule = (body.titleRule ?? "").trim();
    const rules = (body.rules ?? "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Event name is required." },
        { status: 400 }
      );
    }

    if (!theme) {
      return NextResponse.json(
        { error: "Poster theme is required." },
        { status: 400 }
      );
    }

    await getAdminDb()
      .collection("event")
      .doc("main")
      .set(
        {
          name,
          theme,
          themeDescription,
          titleRule,
          rules,
        },
        { merge: true }
      );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to save event settings:", err);
    return NextResponse.json(
      { error: "Could not save event settings. Please try again." },
      { status: 500 }
    );
  }
}
