"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

interface StudentHeaderProps {
  rollNo: string;
  studentName: string;
  className: string;
}

export function StudentHeader({
  rollNo,
  studentName,
  className,
}: StudentHeaderProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "student" }),
      });
      router.push("/login");
      router.refresh();
    } catch {
      showToast({
        type: "error",
        title: "Logout failed",
        message: "Please try again.",
      });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="border-b border-ink/15 bg-paper">
      <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <Link
            href="/dashboard"
            className="font-display text-lg font-bold text-plum no-underline"
          >
            PosterVerse
          </Link>
          <p className="truncate text-xs text-ink/75">
            {rollNo} • {studentName}
            {className ? ` (${className})` : ""}
          </p>
        </div>
        <Button
          variant="secondary"
          isLoading={loggingOut}
          icon={<LogOut className="h-4 w-4" />}
          onClick={handleLogout}
        >
          {loggingOut ? "Logging out…" : "Logout"}
        </Button>
      </div>
    </header>
  );
}
