import { connection } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { getEventData } from "@/lib/event/server";
import {
  resolveCriteria,
  type LeaderboardRow,
} from "@/lib/marks/leaderboard";
import { LeaderboardClient } from "@/components/admin/LeaderboardClient";

export default async function AdminLeaderboardPage() {
  await connection();
  const db = getAdminDb();

  const [{ event }, eventDoc, lbDoc] = await Promise.all([
    getEventData(),
    db.collection("event").doc("main").get(),
    db.collection("leaderboard").doc("main").get(),
  ]);

  const lbData = lbDoc.exists ? lbDoc.data() ?? {} : {};
  const criteria = resolveCriteria(
    lbData.criteria ?? (eventDoc.exists ? eventDoc.data()?.criteria : null)
  );
  const rows: LeaderboardRow[] = Array.isArray(lbData.rankedRows)
    ? (lbData.rankedRows as LeaderboardRow[])
    : [];
  const generatedAt =
    typeof lbData.generatedAt === "number" ? lbData.generatedAt : null;

  return (
    <LeaderboardClient
      eventName={event.name}
      theme={event.theme}
      generatedAt={generatedAt}
      submitted={event.submitted}
      criteria={criteria}
      rows={rows}
    />
  );
}
