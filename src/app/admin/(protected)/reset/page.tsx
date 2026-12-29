import { connection } from "next/server";
import { requireSessionRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { getEventData } from "@/lib/event/server";
import type { LeaderboardRow } from "@/lib/marks/leaderboard";
import { ResetClient } from "@/components/admin/ResetClient";

export default async function AdminResetPage() {
  await connection();
  const user = await requireSessionRole("admin");
  const db = getAdminDb();

  const [
    { event },
    students,
    posters,
    marks,
    classes,
    judgeDoc,
    eventDoc,
    lbDoc,
  ] = await Promise.all([
    getEventData(),
    db.collection("students").count().get(),
    db.collection("posters").count().get(),
    db.collection("marks").count().get(),
    db.collection("classes").count().get(),
    db.collection("judge").doc("main").get(),
    db.collection("event").doc("main").get(),
    db.collection("leaderboard").doc("main").get(),
  ]);

  const lbRows: LeaderboardRow[] =
    lbDoc.exists && Array.isArray(lbDoc.data()?.rankedRows)
      ? (lbDoc.data()?.rankedRows as LeaderboardRow[])
      : [];

  return (
    <ResetClient
      adminEmail={user.email || process.env.ADMIN_EMAIL || "softtech.admin.st@gmail.com"}
      initialCounts={{
        students: students.data().count,
        posters: posters.data().count,
        marks: marks.data().count,
        classes: classes.data().count,
        judge: judgeDoc.exists ? 1 : 0,
        event: eventDoc.exists ? 1 : 0,
      }}
      eventName={event.name}
      theme={event.theme}
      leaderboardRows={lbRows}
    />
  );
}
