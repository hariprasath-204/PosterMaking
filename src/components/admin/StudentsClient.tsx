"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Search,
  Trash2,
  UserPlus,
} from "lucide-react";
import type { ImportPreviewRow } from "@/app/api/admin/students/import/route";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { FilePicker } from "@/components/ui/FilePicker";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export interface StudentRow {
  rollNo: string;
  name: string;
  classId: string;
  className: string;
  status: "Pending" | "Complete";
}

export interface ClassOption {
  id: string;
  name: string;
}

interface StudentsClientProps {
  initialStudents: StudentRow[];
  classes: ClassOption[];
}

export function StudentsClient({
  initialStudents,
  classes,
}: StudentsClientProps) {
  const { showToast } = useToast();

  const [students, setStudents] = useState<StudentRow[]>(initialStudents);
  const [search, setSearch] = useState("");

  // Add one student
  const [rollNo, setRollNo] = useState("");
  const [name, setName] = useState("");
  const [classId, setClassId] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  // Import Excel
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [previewRows, setPreviewRows] = useState<ImportPreviewRow[] | null>(null);
  const [previewSummary, setPreviewSummary] = useState<{
    total: number;
    valid: number;
    flagged: number;
  } | null>(null);

  // Delete one / Delete all
  const [deleteTarget, setDeleteTarget] = useState<StudentRow | null>(null);
  const [deletingOne, setDeletingOne] = useState(false);

  const [deleteAllOpen, setDeleteAllOpen] = useState(false);
  const [deleteAllText, setDeleteAllText] = useState("");
  const [deletingAll, setDeletingAll] = useState(false);

  const refreshStudents = async () => {
    const res = await fetch("/api/admin/students");
    if (!res.ok) return;
    const data = (await res.json()) as { students?: StudentRow[] };
    if (data.students) {
      setStudents(data.students);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);

    if (!rollNo.trim()) {
      setAddError("Enter a roll number.");
      return;
    }
    if (!name.trim()) {
      setAddError("Enter the student's name.");
      return;
    }
    if (!classId) {
      setAddError("Select a class.");
      return;
    }

    setAdding(true);
    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rollNo, name, classId }),
      });
      const data = (await res.json()) as { student?: StudentRow; error?: string };
      if (!res.ok || !data.student) {
        setAddError(data.error || "Could not add student.");
        return;
      }
      setStudents((prev) =>
        [...prev, data.student!].sort((a, b) => a.rollNo.localeCompare(b.rollNo))
      );
      setRollNo("");
      setName("");
      setClassId("");
      showToast({
        type: "success",
        title: "Student added",
        message: `${data.student.rollNo} — ${data.student.name}`,
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not add student. Please try again.",
      });
    } finally {
      setAdding(false);
    }
  };

  const handlePreviewImport = async (file: File | null) => {
    setExcelFile(file);
    setPreviewRows(null);
    setPreviewSummary(null);
    if (!file) return;

    setPreviewing(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/students/import?mode=preview", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        rows?: ImportPreviewRow[];
        summary?: { total: number; valid: number; flagged: number };
        error?: string;
      };
      if (!res.ok || !data.rows || !data.summary) {
        showToast({
          type: "error",
          title: "Excel preview failed",
          message: data.error || "Could not parse the Excel file.",
        });
        return;
      }
      setPreviewRows(data.rows);
      setPreviewSummary(data.summary);
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not upload file for preview.",
      });
    } finally {
      setPreviewing(false);
    }
  };

  const handleCommitImport = async () => {
    if (!previewRows) return;
    const validRows = previewRows
      .filter((r) => r.valid && r.classId)
      .map((r) => ({
        rollNo: r.rollNo,
        name: r.name,
        classId: r.classId!,
      }));

    if (validRows.length === 0) return;

    setImporting(true);
    try {
      const res = await fetch("/api/admin/students/import?mode=commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: validRows }),
      });
      const data = (await res.json()) as { imported?: number; error?: string };
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Import failed",
          message: data.error || "Please try again.",
        });
        return;
      }

      await refreshStudents();
      setExcelFile(null);
      setPreviewRows(null);
      setPreviewSummary(null);
      showToast({
        type: "success",
        title: "Students imported",
        message: `${data.imported ?? validRows.length} student(s) added.`,
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not save imported students.",
      });
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteOne = async () => {
    if (!deleteTarget) return;
    setDeletingOne(true);
    try {
      const res = await fetch(
        `/api/admin/students?rollNo=${encodeURIComponent(deleteTarget.rollNo)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Delete failed",
          message: data.error || "Please try again.",
        });
        return;
      }
      setStudents((prev) =>
        prev.filter((s) => s.rollNo !== deleteTarget.rollNo)
      );
      showToast({
        type: "success",
        title: "Student deleted",
        message: `${deleteTarget.rollNo} and any associated poster/marks were removed.`,
      });
      setDeleteTarget(null);
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not delete student.",
      });
    } finally {
      setDeletingOne(false);
    }
  };

  const handleDeleteAll = async () => {
    if (deleteAllText !== "DELETE ALL") return;
    setDeletingAll(true);
    try {
      const res = await fetch("/api/admin/students?all=true", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "DELETE ALL" }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Delete all failed",
          message: data.error || "Please try again.",
        });
        return;
      }
      setStudents([]);
      setDeleteAllOpen(false);
      setDeleteAllText("");
      showToast({
        type: "warning",
        title: "All students deleted",
        message: "Students, posters, and marks have been cleared.",
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not delete all students.",
      });
    } finally {
      setDeletingAll(false);
    }
  };

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.rollNo.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
    );
  }, [students, search]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Students</h1>
          <p className="mt-1 text-sm text-ink/75">
            {students.length} student{students.length === 1 ? "" : "s"} registered.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <a
            href="/api/admin/students/export"
            className="inline-flex items-center gap-2 rounded-lg border border-ink/15 bg-mist px-4 py-2.5 text-sm font-medium text-ink hover:bg-mist/80 no-underline"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export Excel</span>
          </a>
          {students.length > 0 ? (
            <Button
              variant="danger"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={() => {
                setDeleteAllText("");
                setDeleteAllOpen(true);
              }}
            >
              Delete All
            </Button>
          ) : null}
        </div>
      </div>

      {/* Add one + Import Excel */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleAddStudent}
          noValidate
          className="space-y-4 rounded-2xl border border-ink/15 bg-mist/40 p-6"
        >
          <h2 className="font-display text-xl font-bold text-ink">
            Add One Student
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="stu-roll"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Roll No
              </label>
              <input
                id="stu-roll"
                type="text"
                value={rollNo}
                onChange={(e) => {
                  setRollNo(e.target.value);
                  if (addError) setAddError(null);
                }}
                placeholder="e.g. 23BCA01"
                className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
              />
            </div>

            <Dropdown
              label="Class"
              placeholder="Select class"
              value={classId}
              onChange={(val) => {
                setClassId(val);
                if (addError) setAddError(null);
              }}
              options={classes.map((c) => ({ value: c.id, label: c.name }))}
            />
          </div>

          <div>
            <label
              htmlFor="stu-name"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Student Name
            </label>
            <input
              id="stu-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (addError) setAddError(null);
              }}
              placeholder="Full name"
              className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
            />
          </div>

          {addError ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-umber">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{addError}</span>
            </p>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            isLoading={adding}
            icon={<UserPlus className="h-4 w-4" />}
          >
            {adding ? "Adding…" : "Add Student"}
          </Button>
        </form>

        <div className="space-y-4 rounded-2xl border border-ink/15 bg-mist/40 p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              Import Excel (.xlsx)
            </h2>
            <p className="mt-1 text-xs text-ink/75">
              Row 1 must have columns: <strong>Roll No</strong>,{" "}
              <strong>Name</strong>, <strong>Class</strong>.
            </p>
          </div>

          <FilePicker
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            maxSizeBytes={10 * 1024 * 1024}
            selectedFile={excelFile}
            onFileSelect={handlePreviewImport}
            helperText="Upload an .xlsx spreadsheet to preview & validate rows."
            disabled={previewing || importing}
          />

          {previewing ? (
            <p className="text-xs font-medium text-plum">
              Validating rows…
            </p>
          ) : null}
        </div>
      </div>

      {/* Import Preview Table */}
      {previewRows && previewSummary ? (
        <div className="space-y-4 rounded-2xl border-2 border-plum/30 bg-paper p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-5 w-5 text-plum" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Import Preview ({previewSummary.total} rows)
                </h2>
                <p className="text-xs text-ink/75">
                  <span className="font-semibold text-emerald">
                    {previewSummary.valid} valid
                  </span>{" "}
                  •{" "}
                  <span className="font-semibold text-umber">
                    {previewSummary.flagged} flagged
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                disabled={importing}
                onClick={() => {
                  setExcelFile(null);
                  setPreviewRows(null);
                  setPreviewSummary(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                isLoading={importing}
                disabled={previewSummary.valid === 0}
                onClick={handleCommitImport}
              >
                {importing
                  ? "Importing…"
                  : `Import ${previewSummary.valid} Valid Student${previewSummary.valid === 1 ? "" : "s"}`}
              </Button>
            </div>
          </div>

          <div className="max-h-80 overflow-auto rounded-xl border border-ink/15">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-mist text-ink">
                <tr>
                  <th className="px-3 py-2 font-semibold">Row</th>
                  <th className="px-3 py-2 font-semibold">Roll No</th>
                  <th className="px-3 py-2 font-semibold">Name</th>
                  <th className="px-3 py-2 font-semibold">Class</th>
                  <th className="px-3 py-2 font-semibold">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {previewRows.map((row) => (
                  <tr
                    key={`${row.rowNumber}-${row.rollNo}`}
                    className={row.valid ? "bg-paper" : "bg-mist/50"}
                  >
                    <td className="px-3 py-2 tabular-nums text-ink/70">
                      {row.rowNumber}
                    </td>
                    <td className="px-3 py-2 font-medium text-ink">
                      {row.rollNo || "—"}
                    </td>
                    <td className="px-3 py-2 text-ink">{row.name || "—"}</td>
                    <td className="px-3 py-2 text-ink">
                      {row.className || "—"}
                    </td>
                    <td className="px-3 py-2">
                      {row.valid ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-umber">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {row.errors.join("; ")}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Student List Table */}
      <div className="space-y-3">
        <div className="relative max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/50"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search students"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by roll no, name, or class…"
            className="w-full rounded-lg border-2 border-ink/20 bg-paper py-2 pr-3.5 pl-9 text-sm text-ink focus:border-plum"
          />
        </div>

        <div className="overflow-x-auto rounded-2xl border border-ink/15 bg-paper">
          <table className="w-full min-w-[580px] text-left text-sm">
            <thead className="bg-mist text-xs font-semibold tracking-wider text-ink uppercase">
              <tr>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-sm text-ink/60"
                  >
                    {students.length === 0
                      ? "No students added yet."
                      : "No students match your search."}
                  </td>
                </tr>
              ) : (
                filteredStudents.map((stu, idx) => (
                  <tr
                    key={stu.rollNo}
                    className={idx % 2 === 1 ? "bg-mist/30" : "bg-paper"}
                  >
                    <td className="px-4 py-3 font-semibold text-ink">
                      {stu.rollNo}
                    </td>
                    <td className="px-4 py-3 text-ink">{stu.name}</td>
                    <td className="px-4 py-3 text-ink/80">{stu.className}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          stu.status === "Complete"
                            ? "bg-emerald text-paper"
                            : "bg-mist text-ink"
                        }`}
                      >
                        {stu.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(stu)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-umber hover:bg-mist cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete one modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteOne}
        variant="danger"
        isLoading={deletingOne}
        title={`Delete ${deleteTarget?.rollNo ?? "student"}?`}
        description="Deleting a student also deletes their poster, marks, and Cloudinary image."
        confirmLabel="Delete student"
      />

      {/* Delete all modal */}
      <Modal
        open={deleteAllOpen}
        onClose={() => setDeleteAllOpen(false)}
        onConfirm={handleDeleteAll}
        variant="danger"
        isLoading={deletingAll}
        confirmDisabled={deleteAllText !== "DELETE ALL"}
        title="Delete all students?"
        description="This removes every student, poster, mark, and uploaded image. Type DELETE ALL below to confirm."
        confirmLabel="Delete all students"
      >
        <input
          type="text"
          aria-label="Type DELETE ALL to confirm"
          value={deleteAllText}
          onChange={(e) => setDeleteAllText(e.target.value)}
          placeholder="DELETE ALL"
          className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm font-semibold text-ink focus:border-plum"
        />
      </Modal>
    </div>
  );
}
