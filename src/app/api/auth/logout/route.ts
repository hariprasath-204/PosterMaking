import { NextResponse } from "next/server";
import { getSessionCookieName, type UserRole } from "@/lib/auth/session";

export async function POST(req: Request) {
  let role: UserRole | undefined;
  try {
    const body = (await req.json()) as { role?: UserRole };
    if (
      body.role === "admin" ||
      body.role === "judge" ||
      body.role === "student"
    ) {
      role = body.role;
    }
  } catch {
    // No JSON body provided; clear all role cookies
  }

  const res = NextResponse.json({ ok: true });
  const rolesToClear: UserRole[] = role ? [role] : ["admin", "judge", "student"];

  for (const r of rolesToClear) {
    res.cookies.set(getSessionCookieName(r), "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }

  return res;
}
