"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { AlertCircle, Lock, Mail } from "lucide-react";
import { getFirebaseClientAuth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/Button";
import { PosterSheet } from "@/components/ui/PosterSheet";
import { useToast } from "@/components/ui/Toast";

interface EmailLoginFormProps {
  role: "admin" | "judge";
  title: string;
  subtitle: string;
  redirectTo: string;
}

export function EmailLoginForm({
  role,
  title,
  subtitle,
  redirectTo,
}: EmailLoginFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = "Enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Enter your password.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const auth = getFirebaseClientAuth();
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      const idToken = await cred.user.getIdToken();

      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken, expectedRole: role }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Sign-in failed",
          message: data.error || "Please check your account permissions.",
        });
        return;
      }

      showToast({
        type: "success",
        title: "Welcome back",
        message: "Signed in successfully.",
      });
      router.push(redirectTo);
      router.refresh();
    } catch {
      showToast({
        type: "error",
        title: "Incorrect email or password",
        message: "Check your credentials and try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <PosterSheet>
        <div className="mb-6">
          <p className="text-xs font-semibold tracking-wider text-plum uppercase">
            PosterVerse
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">
            {title}
          </h1>
          <p className="mt-1 text-sm text-ink/75">{subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Email
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/50"
                aria-hidden="true"
              />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                }}
                placeholder="name@example.com"
                className={`w-full rounded-lg border-2 bg-paper py-2.5 pr-3.5 pl-9 text-sm text-ink placeholder:text-ink/45 ${
                  errors.email ? "border-umber" : "border-ink/20 focus:border-plum"
                }`}
              />
            </div>
            {errors.email ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-umber">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.email}</span>
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/50"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password)
                    setErrors((p) => ({ ...p, password: undefined }));
                }}
                placeholder="Enter password"
                className={`w-full rounded-lg border-2 bg-paper py-2.5 pr-3.5 pl-9 text-sm text-ink placeholder:text-ink/45 ${
                  errors.password
                    ? "border-umber"
                    : "border-ink/20 focus:border-plum"
                }`}
              />
            </div>
            {errors.password ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-umber">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.password}</span>
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            variant="primary"
            isLoading={submitting}
            className="w-full"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </PosterSheet>
    </main>
  );
}
