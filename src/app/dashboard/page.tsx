import { Suspense } from "react";
import { requireSessionRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { getEventData } from "@/lib/event/server";
import { StudentHeader } from "@/components/student/StudentHeader";
import { DashboardClient } from "@/components/student/DashboardClient";
import { Skeleton } from "@/components/ui/Skeleton";

async function DashboardContent() {
  const user = await requireSessionRole("student");
  const rollNo = user.rollNo!;
  const db = getAdminDb();

  const [{ event, status, serverNow }, stuDoc, posterDoc] = await Promise.all([
    getEventData(),
    db.collection("students").doc(rollNo).get(),
    db.collection("posters").doc(rollNo).get(),
  ]);

  const stuData = stuDoc.data() ?? {};
  const studentName = String(stuData.name ?? "");
  const classId = String(stuData.classId ?? "");
  const studentStatus: "Pending" | "Complete" =
    stuData.status === "Complete" ? "Complete" : "Pending";

  let className = "";
  if (classId) {
    const clsDoc = await db.collection("classes").doc(classId).get();
    if (clsDoc.exists) {
      className = String(clsDoc.data()?.name ?? "");
    }
  }

  const poster = posterDoc.exists
    ? {
        title: String(posterDoc.data()?.title ?? ""),
        imageUrl: String(posterDoc.data()?.imageUrl ?? ""),
      }
    : null;

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-paper">
      <StudentHeader
        rollNo={rollNo}
        studentName={studentName}
        className={className}
      />
      <DashboardClient
        event={event}
        initialStatus={status}
        serverNow={serverNow}
        studentStatus={studentStatus}
        poster={poster}
      />
    </div>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
