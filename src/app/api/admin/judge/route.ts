import { NextResponse } from "next/server";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";

export async function GET() {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  const snap = await getAdminDb().collection("judge").doc("main").get();
  if (!snap.exists) {
    return NextResponse.json({ judge: null });
  }
  const data = snap.data() ?? {};
  return NextResponse.json({
    judge: {
      uid: String(data.uid ?? ""),
      name: String(data.name ?? ""),
      email: String(data.email ?? ""),
    },
  });
}

export async function POST(req: Request) {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
    };

    const name = (body.name ?? "").trim();
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!name) {
      return NextResponse.json(
        { error: "Enter the judge's name." },
        { status: 400 }
      );
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const existingDoc = await db.collection("judge").doc("main").get();
    if (existingDoc.exists) {
      return NextResponse.json(
        { error: "A judge account already exists. Remove it first or reset its password." },
        { status: 409 }
      );
    }

    const adminAuth = getAdminAuth();
    let uid: string;

    try {
      const existingAuthUser = await adminAuth.getUserByEmail(email);
      // Do not overwrite an admin account
      if (existingAuthUser.customClaims?.admin === true) {
        return NextResponse.json(
          { error: "That email belongs to the admin account." },
          { status: 409 }
        );
      }
      uid = existingAuthUser.uid;
      await adminAuth.updateUser(uid, { displayName: name, password });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code !== "auth/user-not-found") throw err;
      const created = await adminAuth.createUser({
        email,
        password,
        displayName: name,
      });
      uid = created.uid;
    }

    await adminAuth.setCustomUserClaims(uid, { judge: true });

    // Store only non-sensitive profile metadata; never store password in Firestore.
    await db.collection("judge").doc("main").set({
      uid,
      name,
      email,
      updatedAt: Date.now(),
    });

    return NextResponse.json({ judge: { uid, name, email } });
  } catch (err) {
    console.error("Failed to create judge:", err);
    return NextResponse.json(
      { error: "Could not create judge account. Please try again." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as { password?: string };
    const password = body.password ?? "";
    if (password.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const doc = await db.collection("judge").doc("main").get();
    if (!doc.exists) {
      return NextResponse.json(
        { error: "No judge account exists." },
        { status: 404 }
      );
    }

    const uid = String(doc.data()?.uid ?? "");
    const adminAuth = getAdminAuth();
    await adminAuth.updateUser(uid, { password });
    await adminAuth.revokeRefreshTokens(uid);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to reset judge password:", err);
    return NextResponse.json(
      { error: "Could not reset judge password." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const db = getAdminDb();
    const doc = await db.collection("judge").doc("main").get();
    if (doc.exists) {
      const uid = String(doc.data()?.uid ?? "");
      if (uid) {
        try {
          await getAdminAuth().deleteUser(uid);
        } catch (err: unknown) {
          const code = (err as { code?: string })?.code;
          if (code !== "auth/user-not-found") throw err;
        }
      }
      await db.collection("judge").doc("main").delete();
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to delete judge:", err);
    return NextResponse.json(
      { error: "Could not remove judge account." },
      { status: 500 }
    );
  }
}
