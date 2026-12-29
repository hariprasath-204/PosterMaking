"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Gavel,
  KeyRound,
  LockOpen,
  Plus,
  Save,
  Trash2,
  UserPlus,
} from "lucide-react";
import type { JudgingCriterion } from "@/lib/marks/leaderboard";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export interface JudgeInfo {
  uid: string;
  name: string;
  email: string;
}

export interface AdminMarkRow {
  rollNo: string;
  name: string;
  scores: Record<string, number>;
  total: number;
}

export function JudgeAccountClient({
  initialJudge,
  initialSubmitted,
  initialCriteria,
  initialMarks,
}: {
  initialJudge: JudgeInfo | null;
  initialSubmitted: boolean;
  initialCriteria: JudgingCriterion[];
  initialMarks: AdminMarkRow[];
}) {
  const { showToast } = useToast();
  const [judge, setJudge] = useState<JudgeInfo | null>(initialJudge);
  const [submitted, setSubmitted] = useState(initialSubmitted);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  // Judging Columns state
  const [criteria, setCriteria] = useState<JudgingCriterion[]>(initialCriteria);
  const [newColLabel, setNewColLabel] = useState("");
  const [newColMax, setNewColMax] = useState("10");
  const [colError, setColError] = useState<string | null>(null);
  const [savingCriteria, setSavingCriteria] = useState(false);

  // Judge creation state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Password reset state
  const [newPassword, setNewPassword] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  // Remove judge state
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removing, setRemoving] = useState(false);

  const handleAddColumn = () => {
    setColError(null);
    const label = newColLabel.trim();
    const max = Number(newColMax);
    if (!label) {
      setColError("Enter a column name.");
      return;
    }
    if (!Number.isFinite(max) || max <= 0 || max > 1000) {
      setColError("Max mark must be between 1 and 1000.");
      return;
    }
    setCriteria((prev) => [
      ...prev,
      { id: "", label, max: Math.round(max * 100) / 100 },
    ]);
    setNewColLabel("");
    setNewColMax("10");
  };

  const handleRemoveColumn = (idx: number) => {
    if (criteria.length <= 1) {
      setColError("At least one judging column is required.");
      return;
    }
    setColError(null);
    setCriteria((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveCriteria = async () => {
    setColError(null);
    if (criteria.length === 0) {
      setColError("At least one judging column is required.");
      return;
    }
    for (const c of criteria) {
      if (!c.label.trim()) {
        setColError("Every column must have a name.");
        return;
      }
      if (!Number.isFinite(c.max) || c.max <= 0 || c.max > 1000) {
        setColError(`Max mark for "${c.label}" must be between 1 and 1000.`);
        return;
      }
    }

    setSavingCriteria(true);
    try {
      const res = await fetch("/api/admin/criteria", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ criteria }),
      });
      const data = (await res.json()) as {
        criteria?: JudgingCriterion[];
        error?: string;
      };
      if (!res.ok || !data.criteria) {
        setColError(data.error || "Could not save judging columns.");
        return;
      }
      setCriteria(data.criteria);
      showToast({
        type: "success",
        title: "Judging columns saved",
        message: "The judge marks table now uses the updated columns.",
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not save judging columns.",
      });
    } finally {
      setSavingCriteria(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError("Enter the judge's name.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/admin/judge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = (await res.json()) as { judge?: JudgeInfo; error?: string };
      if (!res.ok || !data.judge) {
        setFormError(data.error || "Could not create judge account.");
        return;
      }
      setJudge(data.judge);
      setName("");
      setEmail("");
      setPassword("");
      showToast({
        type: "success",
        title: "Judge account created",
        message: `${data.judge.name} can now sign in at /judge/login.`,
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not create judge account.",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    if (newPassword.length < 8) {
      setResetError("New password must be at least 8 characters.");
      return;
    }

    setResetting(true);
    try {
      const res = await fetch("/api/admin/judge", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setResetError(data.error || "Could not reset password.");
        return;
      }
      setNewPassword("");
      showToast({
        type: "success",
        title: "Password updated",
        message: "Share the new password with your judge.",
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not reset password.",
      });
    } finally {
      setResetting(false);
    }
  };

  const handleRemove = async () => {
    setRemoving(true);
    try {
      const res = await fetch("/api/admin/judge", { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Could not remove judge",
          message: data.error || "Please try again.",
        });
        return;
      }
      setJudge(null);
      setRemoveOpen(false);
      showToast({
        type: "success",
        title: "Judge removed",
        message: "The judge account has been deleted.",
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not remove judge.",
      });
    } finally {
      setRemoving(false);
    }
  };

  const handleUnlockMarks = async () => {
    setUnlocking(true);
    try {
      const res = await fetch("/api/admin/marks/unlock", { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Unlock failed",
          message: data.error || "Please try again.",
        });
        return;
      }
      setSubmitted(false);
      setUnlockOpen(false);
      showToast({
        type: "success",
        title: "Marks unlocked",
        message: "The judge can now edit and re-submit marks.",
      });
    } catch {
      showToast({
        type: "error",
        title: "Network error",
        message: "Could not unlock marks.",
      });
    } finally {
      setUnlocking(false);
    }
  };

  const totalMax = criteria.reduce((sum, c) => sum + (Number(c.max) || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">
          Judge Account &amp; Marking Columns
        </h1>
        <p className="mt-1 text-sm text-ink/75">
          Manage the judge account, customize judging columns, and view or unlock marks.
        </p>
      </div>

      {/* Judge account section */}
      {judge ? (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-ink/15 bg-mist/45 p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-plum text-paper">
                  <Gavel className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    {judge.name}
                  </h2>
                  <p className="text-sm text-ink/75">{judge.email}</p>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-ink/10 pt-4">
              <Button
                variant="danger"
                icon={<Trash2 className="h-4 w-4" />}
                onClick={() => setRemoveOpen(true)}
              >
                Remove Judge
              </Button>
            </div>
          </div>

          <form
            onSubmit={handleResetPassword}
            noValidate
            className="space-y-4 rounded-2xl border border-ink/15 bg-mist/45 p-6"
          >
            <h2 className="font-display text-lg font-bold text-ink">
              Reset Judge Password
            </h2>
            <div>
              <label
                htmlFor="judge-new-password"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                New Password (min 8 characters)
              </label>
              <input
                id="judge-new-password"
                type="password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (resetError) setResetError(null);
                }}
                placeholder="At least 8 characters"
                className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
              />
              {resetError ? (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-umber">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{resetError}</span>
                </p>
              ) : null}
            </div>
            <Button
              type="submit"
              variant="primary"
              isLoading={resetting}
              icon={<KeyRound className="h-4 w-4" />}
            >
              {resetting ? "Updating…" : "Reset Password"}
            </Button>
          </form>
        </div>
      ) : (
        <form
          onSubmit={handleCreate}
          noValidate
          className="max-w-lg space-y-4 rounded-2xl border border-ink/15 bg-mist/45 p-6"
        >
          <h2 className="font-display text-xl font-bold text-ink">
            Create Judge Account
          </h2>

          <div>
            <label
              htmlFor="judge-name"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Judge Name
            </label>
            <input
              id="judge-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Dr. A. Kumar"
              className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
            />
          </div>

          <div>
            <label
              htmlFor="judge-email"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Judge Email
            </label>
            <input
              id="judge-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="judge@example.com"
              className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
            />
          </div>

          <div>
            <label
              htmlFor="judge-password"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Password (at least 8 characters)
            </label>
            <input
              id="judge-password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Minimum 8 characters"
              className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum"
            />
          </div>

          {formError ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-umber">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </p>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            isLoading={creating}
            icon={<UserPlus className="h-4 w-4" />}
          >
            {creating ? "Creating…" : "Create Judge Account"}
          </Button>
        </form>
      )}

      {/* Judging Columns Manager */}
      <div className="space-y-4 rounded-2xl border border-ink/15 bg-mist/40 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              Judging Columns (Total: {totalMax})
            </h2>
            <p className="text-xs text-ink/75">
              Add, rename, or remove columns shown in the judge marks table.
            </p>
          </div>
          <Button
            variant="primary"
            disabled={submitted}
            isLoading={savingCriteria}
            icon={<Save className="h-4 w-4" />}
            onClick={handleSaveCriteria}
          >
            {savingCriteria ? "Saving…" : "Save Columns"}
          </Button>
        </div>

        <div className="space-y-2.5">
          {criteria.map((c, idx) => (
            <div
              key={`${c.id || "new"}-${idx}`}
              className="flex flex-wrap items-center gap-2.5 rounded-xl border border-ink/15 bg-paper p-3"
            >
              <input
                type="text"
                disabled={submitted}
                aria-label={`Column ${idx + 1} name`}
                value={c.label}
                onChange={(e) => {
                  const val = e.target.value;
                  setCriteria((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, label: val } : item
                    )
                  );
                }}
                placeholder="Column name"
                className="min-w-[160px] flex-1 rounded-lg border-2 border-ink/20 bg-paper px-3 py-2 text-sm font-medium text-ink focus:border-plum disabled:opacity-60"
              />
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-ink/70">Max:</span>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  disabled={submitted}
                  aria-label={`Column ${idx + 1} max mark`}
                  value={c.max}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setCriteria((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, max: val } : item
                      )
                    );
                  }}
                  className="w-20 rounded-lg border-2 border-ink/20 bg-paper px-2.5 py-2 text-sm font-medium tabular-nums text-ink focus:border-plum disabled:opacity-60"
                />
              </div>
              <button
                type="button"
                disabled={submitted || criteria.length <= 1}
                onClick={() => handleRemoveColumn(idx)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-umber hover:bg-mist disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          ))}
        </div>

        {/* Add new column */}
        {!submitted ? (
          <div className="flex flex-wrap items-center gap-2.5 border-t border-ink/10 pt-3">
            <input
              type="text"
              aria-label="New column name"
              value={newColLabel}
              onChange={(e) => {
                setNewColLabel(e.target.value);
                if (colError) setColError(null);
              }}
              placeholder="New column name (e.g. Presentation)"
              className="min-w-[200px] flex-1 rounded-lg border-2 border-ink/20 bg-paper px-3 py-2 text-sm text-ink focus:border-plum"
            />
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-ink/70">Max:</span>
              <input
                type="number"
                min={1}
                max={1000}
                aria-label="New column max mark"
                value={newColMax}
                onChange={(e) => {
                  setNewColMax(e.target.value);
                  if (colError) setColError(null);
                }}
                className="w-20 rounded-lg border-2 border-ink/20 bg-paper px-2.5 py-2 text-sm tabular-nums text-ink focus:border-plum"
              />
            </div>
            <Button
              type="button"
              variant="highlight"
              icon={<Plus className="h-4 w-4" />}
              onClick={handleAddColumn}
            >
              Add Column
            </Button>
          </div>
        ) : (
          <p className="text-xs text-ink/70">
            Unlock marks below to add, rename, or remove columns.
          </p>
        )}

        {colError ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-umber">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{colError}</span>
          </p>
        ) : null}
      </div>

      {/* View & Unlock Marks */}
      <div className="space-y-4 rounded-2xl border border-ink/15 bg-mist/35 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              Judge Marks ({initialMarks.length} saved)
            </h2>
            <p className="text-xs text-ink/75">
              Status:{" "}
              <span className="font-semibold text-ink">
                {submitted ? "Submitted & Locked" : "Open for Judging"}
              </span>
            </p>
          </div>

          {submitted ? (
            <Button
              variant="highlight"
              icon={<LockOpen className="h-4 w-4" />}
              onClick={() => setUnlockOpen(true)}
            >
              Unlock Marks
            </Button>
          ) : null}
        </div>

        {initialMarks.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-ink/15 bg-paper">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-mist font-semibold text-ink uppercase">
                <tr>
                  <th className="px-3 py-2.5">Roll No</th>
                  <th className="px-3 py-2.5">Name</th>
                  {criteria.map((c) => (
                    <th key={c.id} className="px-2.5 py-2.5">
                      {c.label} ({c.max})
                    </th>
                  ))}
                  <th className="px-3 py-2.5">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {initialMarks.map((m) => (
                  <tr key={m.rollNo}>
                    <td className="px-3 py-2 font-semibold text-ink">
                      {m.rollNo}
                    </td>
                    <td className="px-3 py-2 text-ink">{m.name}</td>
                    {criteria.map((c) => (
                      <td key={c.id} className="px-2.5 py-2 tabular-nums">
                        {m.scores[c.id] ?? 0}
                      </td>
                    ))}
                    <td className="px-3 py-2 font-bold tabular-nums text-ink">
                      {m.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-ink/65">No marks saved yet.</p>
        )}
      </div>

      <Modal
        open={removeOpen}
        onClose={() => setRemoveOpen(false)}
        onConfirm={handleRemove}
        variant="danger"
        isLoading={removing}
        title="Remove judge account?"
        description="The judge will no longer be able to sign in. Existing saved marks are preserved."
        confirmLabel="Remove judge"
      />

      <Modal
        open={unlockOpen}
        onClose={() => setUnlockOpen(false)}
        onConfirm={handleUnlockMarks}
        isLoading={unlocking}
        title="Unlock marks?"
        description="The judge will be able to edit marks and re-submit the leaderboard."
        confirmLabel="Unlock marks"
      />
    </div>
  );
}
