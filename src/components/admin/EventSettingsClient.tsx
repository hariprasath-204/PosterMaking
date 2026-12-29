"use client";

import React, { useState } from "react";
import { AlertCircle, Plus, Save, Trash2 } from "lucide-react";
import type { EventData } from "@/lib/event/time";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export interface ClassItem {
  id: string;
  name: string;
}

interface EventSettingsClientProps {
  initialEvent: EventData;
  initialClasses: ClassItem[];
}

export function EventSettingsClient({
  initialEvent,
  initialClasses,
}: EventSettingsClientProps) {
  const { showToast } = useToast();

  const [name, setName] = useState(initialEvent.name);
  const [theme, setTheme] = useState(initialEvent.theme);
  const [themeDescription, setThemeDescription] = useState(
    initialEvent.themeDescription
  );
  const [titleRule, setTitleRule] = useState(initialEvent.titleRule);
  const [rules, setRules] = useState(initialEvent.rules);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    theme?: string;
  }>({});
  const [savingEvent, setSavingEvent] = useState(false);

  const [classes, setClasses] = useState<ClassItem[]>(initialClasses);
  const [newClassName, setNewClassName] = useState("");
  const [classError, setClassError] = useState<string | null>(null);
  const [addingClass, setAddingClass] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClassItem | null>(null);
  const [deletingClass, setDeletingClass] = useState(false);

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { name?: string; theme?: string } = {};
    if (!name.trim()) errs.name = "Enter the event name.";
    if (!theme.trim()) errs.theme = "Enter the poster theme.";
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingEvent(true);
    try {
      const res = await fetch("/api/admin/event", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          theme,
          themeDescription,
          titleRule,
          rules,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Could not save event",
          message: data.error || "Please try again.",
        });
        return;
      }
      showToast({
        type: "success",
        title: "Event saved",
        message: "Event name, theme, and rules are updated.",
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not reach the server. Please try again.",
      });
    } finally {
      setSavingEvent(false);
    }
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newClassName.trim();
    if (!trimmed) {
      setClassError("Enter a class name (for example, I BCA).");
      return;
    }
    setClassError(null);
    setAddingClass(true);
    try {
      const res = await fetch("/api/admin/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = (await res.json()) as {
        classItem?: ClassItem;
        error?: string;
      };
      if (!res.ok || !data.classItem) {
        setClassError(data.error || "Could not add class.");
        return;
      }
      setClasses((prev) =>
        [...prev, data.classItem!].sort((a, b) => a.name.localeCompare(b.name))
      );
      setNewClassName("");
      showToast({
        type: "success",
        title: "Class added",
        message: `${data.classItem.name} is now available for students.`,
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not add class. Please try again.",
      });
    } finally {
      setAddingClass(false);
    }
  };

  const handleDeleteClass = async () => {
    if (!deleteTarget) return;
    setDeletingClass(true);
    try {
      const res = await fetch(
        `/api/admin/classes?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Cannot delete class",
          message: data.error || "Please try again.",
        });
        setDeleteTarget(null);
        return;
      }
      setClasses((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      showToast({
        type: "success",
        title: "Class removed",
        message: `${deleteTarget.name} was deleted.`,
      });
      setDeleteTarget(null);
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not delete class. Please try again.",
      });
    } finally {
      setDeletingClass(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">
          Event &amp; Classes
        </h1>
        <p className="mt-1 text-sm text-ink/75">
          Set the event title, poster theme, rules, and eligible classes.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Event Details Form */}
        <form
          onSubmit={handleSaveEvent}
          noValidate
          className="space-y-4 rounded-2xl border border-ink/15 bg-mist/40 p-6 lg:col-span-3"
        >
          <h2 className="font-display text-xl font-bold text-ink">
            Event Details
          </h2>

          <div>
            <label
              htmlFor="event-name"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Event Name
            </label>
            <input
              id="event-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name)
                  setFieldErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder="PosterVerse 2026"
              className={`w-full rounded-lg border-2 bg-paper px-3.5 py-2.5 text-sm text-ink ${
                fieldErrors.name
                  ? "border-umber"
                  : "border-ink/20 focus:border-plum"
              }`}
            />
            {fieldErrors.name ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-umber">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.name}</span>
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="event-theme"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Poster Theme
            </label>
            <input
              id="event-theme"
              type="text"
              value={theme}
              onChange={(e) => {
                setTheme(e.target.value);
                if (fieldErrors.theme)
                  setFieldErrors((p) => ({ ...p, theme: undefined }));
              }}
              placeholder="AI for Sustainable Campus"
              className={`w-full rounded-lg border-2 bg-paper px-3.5 py-2.5 text-sm text-ink ${
                fieldErrors.theme
                  ? "border-umber"
                  : "border-ink/20 focus:border-plum"
              }`}
            />
            {fieldErrors.theme ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-umber">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.theme}</span>
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="event-theme-desc"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Theme Description
            </label>
            <textarea
              id="event-theme-desc"
              rows={3}
              value={themeDescription}
              onChange={(e) => setThemeDescription(e.target.value)}
              placeholder="Describe what students should convey in their poster."
              className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
            />
          </div>

          <div>
            <label
              htmlFor="event-title-rule"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Poster Title Rule
            </label>
            <input
              id="event-title-rule"
              type="text"
              value={titleRule}
              onChange={(e) => setTitleRule(e.target.value)}
              placeholder="Short, original title (max 8 words)"
              className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
            />
          </div>

          <div>
            <label
              htmlFor="event-rules"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Event Rules
            </label>
            <textarea
              id="event-rules"
              rows={5}
              value={rules}
              onChange={(e) => setRules(e.target.value)}
              placeholder="List rules (one per line)…"
              className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
            />
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              isLoading={savingEvent}
              icon={<Save className="h-4 w-4" />}
            >
              {savingEvent ? "Saving…" : "Save Event Settings"}
            </Button>
          </div>
        </form>

        {/* Classes Manager */}
        <div className="space-y-4 rounded-2xl border border-ink/15 bg-mist/40 p-6 lg:col-span-2">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Classes</h2>
            <p className="mt-1 text-xs text-ink/75">
              Used when adding or importing students.
            </p>
          </div>

          <form onSubmit={handleAddClass} noValidate className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                aria-label="New class name"
                value={newClassName}
                onChange={(e) => {
                  setNewClassName(e.target.value);
                  if (classError) setClassError(null);
                }}
                placeholder="e.g. III BCA"
                className={`min-w-0 flex-1 rounded-lg border-2 bg-paper px-3 py-2 text-sm text-ink ${
                  classError
                    ? "border-umber"
                    : "border-ink/20 focus:border-plum"
                }`}
              />
              <Button
                type="submit"
                variant="highlight"
                isLoading={addingClass}
                icon={<Plus className="h-4 w-4" />}
              >
                Add
              </Button>
            </div>
            {classError ? (
              <p className="flex items-center gap-1.5 text-xs font-medium text-umber">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{classError}</span>
              </p>
            ) : null}
          </form>

          <ul className="divide-y divide-ink/10 rounded-xl border border-ink/15 bg-paper">
            {classes.length === 0 ? (
              <li className="px-4 py-6 text-center text-sm text-ink/60">
                No classes added yet.
              </li>
            ) : (
              classes.map((cls) => (
                <li
                  key={cls.id}
                  className="flex items-center justify-between gap-2 px-4 py-2.5"
                >
                  <span className="text-sm font-medium text-ink">
                    {cls.name}
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete ${cls.name}`}
                    onClick={() => setDeleteTarget(cls)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-umber hover:bg-mist cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteClass}
        variant="danger"
        isLoading={deletingClass}
        title={`Delete ${deleteTarget?.name ?? "class"}?`}
        description="This removes the class from the list. Classes with enrolled students cannot be deleted."
        confirmLabel="Delete class"
      />
    </div>
  );
}
