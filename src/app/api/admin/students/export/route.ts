import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";

export async function GET() {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  const db = getAdminDb();
  const [studentsSnap, classesSnap] = await Promise.all([
    db.collection("students").get(),
    db.collection("classes").get(),
  ]);

  const classMap = new Map<string, string>();
  for (const d of classesSnap.docs) {
    classMap.set(d.id, String(d.data().name ?? ""));
  }

  const rows = studentsSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        rollNo: d.id,
        name: String(data.name ?? ""),
        className: classMap.get(String(data.classId ?? "")) ?? "Unknown",
        status: data.status === "Complete" ? "Complete" : "Pending",
      };
    })
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Students");

  sheet.columns = [
    { header: "Roll No", key: "rollNo", width: 18 },
    { header: "Name", key: "name", width: 30 },
    { header: "Class", key: "className", width: 18 },
    { header: "Status", key: "status", width: 14 },
  ];

  sheet.getRow(1).font = { bold: true };
  for (const r of rows) {
    sheet.addRow(r);
  }

  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="posterverse-students.xlsx"',
    },
  });
}
