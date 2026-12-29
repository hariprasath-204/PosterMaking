"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export function JudgeHeader({ email }: { email?: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "judge" }),
      });
      router.push("/judge/login");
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
      <div className="flex w-full items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div>
          <p className="font-display text-xl font-bold text-plum">
            PosterVerse Judging
          </p>
          {email ? (
            <p className="text-xs text-ink/70">{email}</p>
          ) : null}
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
