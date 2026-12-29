import { connection } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  PosterShowClient,
  type PosterShowItem,
} from "@/components/admin/PosterShowClient";

export default async function AdminPostersPage() {
  await connection();
  const db = getAdminDb();

  const [postersSnap, studentsSnap, classesSnap] = await Promise.all([
    db.collection("posters").get(),
    db.collection("students").get(),
    db.collection("classes").get(),
  ]);

  const classMap = new Map<string, string>();
  for (const d of classesSnap.docs) {
    classMap.set(d.id, String(d.data().name ?? ""));
  }

  const studentMap = new Map<string, { name: string; className: string }>();
  for (const d of studentsSnap.docs) {
    const data = d.data();
    studentMap.set(d.id, {
      name: String(data.name ?? ""),
      className: classMap.get(String(data.classId ?? "")) ?? "",
    });
  }

  const posters: PosterShowItem[] = postersSnap.docs
    .map((d) => {
      const data = d.data();
      const stu = studentMap.get(d.id);
      return {
        rollNo: d.id,
        studentName: stu?.name ?? "",
        className: stu?.className ?? "",
        title: String(data.title ?? ""),
        imageUrl: String(data.imageUrl ?? ""),
      };
    })
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  return <PosterShowClient posters={posters} />;
}
