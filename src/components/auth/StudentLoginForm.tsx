"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithCustomToken } from "firebase/auth";
import { AlertCircle, CheckCircle2, UserCheck } from "lucide-react";
import { getFirebaseClientAuth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

interface StudentLookupResult {
  name: string;
  className: string;
}

export function StudentLoginForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [rollInput, setRollInput] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [studentInfo, setStudentInfo] = useState<StudentLookupResult | null>(
    null
  );
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [entering, setEntering] = useState(false);

  const requestIdRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const trimmed = rollInput.trim().replace(/\s+/g, "");
    if (!trimmed) {
      return;
    }

    const currentReqId = ++requestIdRef.current;
    const timer = window.setTimeout(async () => {
      setLookingUp(true);
      try {
        const res = await fetch(
          `/api/student/lookup?rollNo=${encodeURIComponent(trimmed)}`
        );
        if (currentReqId !== requestIdRef.current) return;

        const data = (await res.json()) as {
          found?: boolean;
          name?: string;
          className?: string;
          error?: string;
        };

        if (!res.ok) {
          setStudentInfo(null);
          setLookupError(
            data.error || "Could not look up roll number. Please try again."
          );
          return;
        }

        if (data.found && data.name) {
          setStudentInfo({
            name: data.name,
            className: data.className ?? "",
          });
          setLookupError(null);
        } else {
          setStudentInfo(null);
          setLookupError(
            "Roll number not found. Check it or ask your coordinator."
          );
        }
      } catch {
        if (currentReqId !== requestIdRef.current) return;
        setStudentInfo(null);
        setLookupError("Could not check roll number. Please try again.");
      } finally {
        if (currentReqId === requestIdRef.current) {
          setLookingUp(false);
        }
      }
    }, 400);

    return () => window.clearTimeout(timer);
  }, [rollInput]);

  const handleRollChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setRollInput(next);
    setStudentInfo(null);
    setLookupError(null);
    requestIdRef.current += 1;
    if (!next.trim()) {
      setLookingUp(false);
    }
  };

  const handleEnterDashboard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentInfo || !rollInput.trim()) return;

    setEntering(true);
    try {
      const loginRes = await fetch("/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rollNo: rollInput }),
      });
      const loginData = (await loginRes.json()) as {
        customToken?: string;
        error?: string;
      };

      if (!loginRes.ok || !loginData.customToken) {
        showToast({
          type: "error",
          title: "Cannot enter dashboard",
          message:
            loginData.error ||
            "Roll number not found. Check it or ask your coordinator.",
        });
        return;
      }

      const auth = getFirebaseClientAuth();
      const cred = await signInWithCustomToken(auth, loginData.customToken);
      const idToken = await cred.user.getIdToken();

      const sessionRes = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken, expectedRole: "student" }),
      });
      const sessionData = (await sessionRes.json()) as { error?: string };

      if (!sessionRes.ok) {
        showToast({
          type: "error",
          title: "Session error",
          message: sessionData.error || "Please try again.",
        });
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      showToast({
        type: "error",
        title: "Sign-in failed",
        message: "Could not enter dashboard. Please try again.",
      });
    } finally {
      setEntering(false);
    }
  };

  return (
    <form onSubmit={handleEnterDashboard} noValidate className="space-y-4 text-left">
      <div>
        <label
          htmlFor="student-roll"
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          Roll Number
        </label>
        <input
          ref={inputRef}
          id="student-roll"
          type="text"
          autoComplete="off"
          value={rollInput}
          onChange={handleRollChange}
          placeholder="e.g. 23BCA01"
          className={`w-full rounded-lg border-2 bg-paper px-3.5 py-2.5 text-sm font-semibold uppercase tracking-wide text-ink placeholder:font-normal placeholder:normal-case placeholder:text-ink/45 ${
            lookupError
              ? "border-umber"
              : studentInfo
                ? "border-emerald"
                : "border-ink/20 focus:border-plum"
          }`}
        />

        {lookingUp ? (
          <p className="mt-1.5 text-xs font-medium text-ink/65">
            Looking up roll number…
          </p>
        ) : null}

        {lookupError ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-umber">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{lookupError}</span>
          </p>
        ) : null}
      </div>

      {studentInfo ? (
        <div className="rounded-xl border border-emerald/35 bg-mist/60 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Student verified</span>
          </div>
          <div className="mt-2.5 space-y-1.5 text-sm">
            <div>
              <span className="text-xs text-ink/65">Name: </span>
              <span className="font-semibold text-ink">
                {studentInfo.name}
              </span>
            </div>
            <div>
              <span className="text-xs text-ink/65">Class: </span>
              <span className="font-semibold text-ink">
                {studentInfo.className}
              </span>
            </div>
          </div>
        </div>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        isLoading={entering}
        disabled={!studentInfo || lookingUp}
        icon={<UserCheck className="h-4 w-4" />}
        className="w-full"
      >
        {entering ? "Entering…" : "Enter dashboard"}
      </Button>
    </form>
  );
}
