import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { verifyApiRole } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { normalizeRollNo } from "@/lib/cloudinary/server";

export interface ImportPreviewRow {
  rowNumber: number;
  rollNo: string;
  name: string;
  className: string;
  classId: string | null;
  errors: string[];
  valid: boolean;
}

function cellText(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "object" && "text" in val && typeof val.text === "string") {
    return val.text.trim();
  }
  if (typeof val === "object" && "result" in val) {
    return String(val.result ?? "").trim();
  }
  return String(val).trim();
}

export async function POST(req: Request) {
  const auth = await verifyApiRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode") ?? "preview";
    const db = getAdminDb();

    if (mode === "commit") {
      const body = (await req.json()) as {
        rows?: Array<{ rollNo: string; name: string; classId: string }>;
      };
      const rows = body.rows ?? [];
      if (rows.length === 0) {
        return NextResponse.json(
          { error: "No valid rows to import." },
          { status: 400 }
        );
      }

      for (let i = 0; i < rows.length; i += 400) {
        const batch = db.batch();
        for (const row of rows.slice(i, i + 400)) {
          const rollNo = normalizeRollNo(row.rollNo);
          if (!rollNo || !row.name.trim() || !row.classId) continue;
          batch.set(db.collection("students").doc(rollNo), {
            name: row.name.trim(),
            classId: row.classId,
            status: "Pending",
          });
        }
        await batch.commit();
      }

      return NextResponse.json({ ok: true, imported: rows.length });
    }

    // Preview mode: parse uploaded .xlsx file
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please choose an .xlsx file to import." },
        { status: 400 }
      );
    }

    const arrayBuf = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuf);

    const sheet = workbook.worksheets[0];
    if (!sheet) {
      return NextResponse.json(
        { error: "The workbook has no sheets." },
        { status: 400 }
      );
    }

    // Locate Roll No, Name, Class headers on row 1
    const headerRow = sheet.getRow(1);
    let rollCol = -1;
    let nameCol = -1;
    let classCol = -1;

    headerRow.eachCell((cell, colNumber) => {
      const h = cellText(cell.value).toLowerCase().replace(/\s+/g, " ");
      if (h === "roll no" || h === "rollno" || h === "roll number") {
        rollCol = colNumber;
      } else if (h === "name" || h === "student name") {
        nameCol = colNumber;
      } else if (h === "class") {
        classCol = colNumber;
      }
    });

    if (rollCol === -1 || nameCol === -1 || classCol === -1) {
      return NextResponse.json(
        {
          error:
            'Missing required columns. Row 1 must have "Roll No", "Name", and "Class".',
        },
        { status: 400 }
      );
    }

    const [classesSnap, studentsSnap] = await Promise.all([
      db.collection("classes").get(),
      db.collection("students").get(),
    ]);

    const classByName = new Map<string, { id: string; name: string }>();
    for (const d of classesSnap.docs) {
      const cname = String(d.data().name ?? "").trim();
      classByName.set(cname.toLowerCase(), { id: d.id, name: cname });
    }

    const existingRolls = new Set<string>(studentsSnap.docs.map((d) => d.id));
    const seenInFile = new Set<string>();
    const rows: ImportPreviewRow[] = [];

    for (let r = 2; r <= sheet.rowCount; r++) {
      const row = sheet.getRow(r);
      const rawRoll = cellText(row.getCell(rollCol).value);
      const rawName = cellText(row.getCell(nameCol).value);
      const rawClass = cellText(row.getCell(classCol).value);

      // Skip completely blank trailing rows
      if (!rawRoll && !rawName && !rawClass) continue;

      const rollNo = normalizeRollNo(rawRoll);
      const errors: string[] = [];

      if (!rollNo) errors.push("Empty Roll No");
      if (!rawName) errors.push("Empty Name");
      if (!rawClass) errors.push("Empty Class");

      if (rollNo) {
        if (seenInFile.has(rollNo)) {
          errors.push("Duplicate Roll No in file");
        } else {
          seenInFile.add(rollNo);
        }

        if (existingRolls.has(rollNo)) {
          errors.push("Already exists");
        }
      }

      const matchedClass = rawClass
        ? classByName.get(rawClass.toLowerCase()) ?? null
        : null;
      if (rawClass && !matchedClass) {
        errors.push(`Unknown class "${rawClass}"`);
      }

      rows.push({
        rowNumber: r,
        rollNo: rollNo || rawRoll,
        name: rawName,
        className: matchedClass ? matchedClass.name : rawClass,
        classId: matchedClass ? matchedClass.id : null,
        errors,
        valid: errors.length === 0,
      });
    }

    const validCount = rows.filter((r) => r.valid).length;
    return NextResponse.json({
      rows,
      summary: {
        total: rows.length,
        valid: validCount,
        flagged: rows.length - validCount,
      },
    });
  } catch (err) {
    console.error("Excel import error:", err);
    return NextResponse.json(
      { error: "Could not read the Excel file. Make sure it is a valid .xlsx file." },
      { status: 400 }
    );
  }
}
