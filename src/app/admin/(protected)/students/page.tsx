import { connection } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  StudentsClient,
  type ClassOption,
  type StudentRow,
} from "@/components/admin/StudentsClient";

export default async function AdminStudentsPage() {
  await connection();
  const db = getAdminDb();

  const [studentsSnap, classesSnap] = await Promise.all([
    db.collection("students").get(),
    db.collection("classes").orderBy("name").get(),
  ]);

  const classMap = new Map<string, string>();
  const classes: ClassOption[] = classesSnap.docs.map((d) => {
    const name = String(d.data().name ?? "");
    classMap.set(d.id, name);
    return { id: d.id, name };
  });

  const students: StudentRow[] = studentsSnap.docs
    .map((d) => {
      const data = d.data();
      const classId = String(data.classId ?? "");
      return {
        rollNo: d.id,
        name: String(data.name ?? ""),
        classId,
        className: classMap.get(classId) ?? "Unknown",
        status: (data.status === "Complete" ? "Complete" : "Pending") as
          | "Complete"
          | "Pending",
      };
    })
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  return <StudentsClient initialStudents={students} classes={classes} />;
}
