import { NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebase/admin";
import {
  getSessionCookieName,
  SESSION_EXPIRES_IN_MS,
  type UserRole,
} from "@/lib/auth/session";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      idToken?: string;
      expectedRole?: UserRole;
    };

    const idToken = body.idToken;
    const expectedRole = body.expectedRole;

    if (!idToken || !expectedRole) {
      return NextResponse.json(
        { error: "Missing sign-in token or role." },
        { status: 400 }
      );
    }

    const adminAuth = getAdminAuth();
    const decoded = await adminAuth.verifyIdToken(idToken, true);

    const hasRole =
      (expectedRole === "admin" && decoded.admin === true) ||
      (expectedRole === "judge" && decoded.judge === true) ||
      (expectedRole === "student" && decoded.student === true);

    if (!hasRole) {
      return NextResponse.json(
        {
          error:
            expectedRole === "admin"
              ? "This account does not have admin access."
              : expectedRole === "judge"
                ? "This account does not have judge access."
                : "This account does not have student access.",
        },
        { status: 403 }
      );
    }

    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: SESSION_EXPIRES_IN_MS,
    });

    const res = NextResponse.json({ ok: true, role: expectedRole });
    res.cookies.set(getSessionCookieName(expectedRole), sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(SESSION_EXPIRES_IN_MS / 1000),
    });
    return res;
  } catch (err) {
    console.error("Session creation failed:", err);
    const detail = err instanceof Error ? err.message : "";
    return NextResponse.json(
      {
        error: detail
          ? `Could not verify your sign-in (${detail}).`
          : "Could not verify your sign-in. Please check your credentials and try again.",
      },
      { status: 401 }
    );
  }
}
