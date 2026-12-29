import { Suspense } from "react";
import { requireSessionRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { getEventData } from "@/lib/event/server";
import { StudentHeader } from "@/components/student/StudentHeader";
import { UploadClient } from "@/components/student/UploadClient";
import { Skeleton } from "@/components/ui/Skeleton";

async function UploadContent() {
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

  let className = "";
  if (classId) {
    const clsDoc = await db.collection("classes").doc(classId).get();
    if (clsDoc.exists) {
      className = String(clsDoc.data()?.name ?? "");
    }
  }

  const existingPoster = posterDoc.exists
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
      <UploadClient
        openAt={event.openAt}
        closeAt={event.closeAt}
        initialStatus={status}
        serverNow={serverNow}
        titleRule={event.titleRule}
        existingPoster={existingPoster}
      />
    </div>
  );
}

export default function StudentUploadPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-2xl space-y-6 p-6">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      }
    >
      <UploadContent />
    </Suspense>
  );
}
