import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebase/admin";

export const SESSION_EXPIRES_IN_MS = 1000 * 60 * 60 * 24 * 5; // 5 days

export type UserRole = "admin" | "judge" | "student";

export function getSessionCookieName(role: UserRole): string {
  return `pv_${role}_session`;
}

export interface SessionUser {
  uid: string;
  email?: string;
  role: UserRole;
  rollNo?: string;
}

export async function getSessionUser(
  expectedRole?: UserRole
): Promise<SessionUser | null> {
  await connection();
  const cookieStore = await cookies();

  const rolesToCheck: UserRole[] = expectedRole
    ? [expectedRole]
    : ["admin", "judge", "student"];

  for (const role of rolesToCheck) {
    const sessionCookie = cookieStore.get(getSessionCookieName(role))?.value;
    if (!sessionCookie) continue;

    try {
      const decoded = await getAdminAuth().verifySessionCookie(
        sessionCookie,
        true
      );
      if (role === "admin" && decoded.admin === true) {
        return { uid: decoded.uid, email: decoded.email, role: "admin" };
      }
      if (role === "judge" && decoded.judge === true) {
        return { uid: decoded.uid, email: decoded.email, role: "judge" };
      }
      if (
        role === "student" &&
        decoded.student === true &&
        typeof decoded.rollNo === "string"
      ) {
        return {
          uid: decoded.uid,
          email: decoded.email,
          role: "student",
          rollNo: decoded.rollNo,
        };
      }
    } catch {
      // Invalid or expired cookie for this role
    }
  }

  return null;
}

export async function requireSessionRole(role: UserRole): Promise<SessionUser> {
  const user = await getSessionUser(role);
  if (!user || user.role !== role) {
    if (role === "admin") redirect("/admin/login");
    if (role === "judge") redirect("/judge/login");
    redirect("/login");
  }
  return user;
}

export async function verifyApiRole(
  role: UserRole
): Promise<
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse }
> {
  const user = await getSessionUser(role);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Please sign in to continue." },
        { status: 401 }
      ),
    };
  }
  if (user.role !== role) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "You do not have permission to perform this action." },
        { status: 403 }
      ),
    };
  }
  return { ok: true, user };
}
