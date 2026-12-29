"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { AlertCircle, CheckCircle2, Clock, Upload } from "lucide-react";
import type { EventData, EventStatus } from "@/lib/event/time";
import { EventCountdown } from "@/components/event/EventCountdown";
import { Button } from "@/components/ui/Button";
import { FilePicker } from "@/components/ui/FilePicker";
import { PosterSheet } from "@/components/ui/PosterSheet";
import { useToast } from "@/components/ui/Toast";

interface DashboardClientProps {
  event: EventData;
  initialStatus: EventStatus;
  serverNow: number;
  studentStatus: "Pending" | "Complete";
  poster: {
    title: string;
    imageUrl: string;
  } | null;
}

export function DashboardClient({
  event,
  initialStatus,
  serverNow,
  studentStatus: initialStudentStatus,
  poster: initialPoster,
}: DashboardClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const shouldReduceMotion = useReducedMotion();

  const [status, setStatus] = useState<EventStatus>(initialStatus);
  const [studentStatus, setStudentStatus] = useState<"Pending" | "Complete">(
    initialStudentStatus
  );
  const [poster, setPoster] = useState(initialPoster);

  const fixedTitle = event.titleRule || event.theme || event.name;
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [successTick, setSuccessTick] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (nextFile: File | null) => {
    setFile(nextFile);
    setPreviewUrl(nextFile ? URL.createObjectURL(nextFile) : null);
    setSuccessTick(false);
    if (error) setError(null);
  };

  const isOpen = status === "open";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isOpen) {
      setError("Uploads are currently closed.");
      return;
    }

    if (!file) {
      setError("Choose a JPG or PNG poster image (max 5 MB).");
      return;
    }

    setUploading(true);
    setProgress(0);
    setSuccessTick(false);

    try {
      const sigRes = await fetch("/api/student/upload-signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileType: file.type,
          fileSize: file.size,
        }),
      });
      const sigData = (await sigRes.json()) as {
        cloudName?: string;
        apiKey?: string;
        folder?: string;
        publicId?: string;
        timestamp?: number;
        allowedFormats?: string;
        signature?: string;
        error?: string;
      };

      if (!sigRes.ok || !sigData.signature || !sigData.cloudName) {
        setError(sigData.error || "Could not prepare upload.");
        setUploading(false);
        return;
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", sigData.apiKey!);
      formData.append("timestamp", String(sigData.timestamp!));
      formData.append("signature", sigData.signature);
      formData.append("folder", sigData.folder!);
      formData.append("public_id", sigData.publicId!);
      formData.append("allowed_formats", sigData.allowedFormats!);

      const cloudResult = await new Promise<{
        secure_url: string;
        public_id: string;
        bytes: number;
        format: string;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(
          "POST",
          `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`
        );
        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable) {
            setProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText));
          } else {
            reject(new Error("Cloudinary upload failed."));
          }
        };
        xhr.onerror = () => reject(new Error("Network error during upload."));
        xhr.send(formData);
      });

      const saveRes = await fetch("/api/student/poster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fixedTitle,
          imageUrl: cloudResult.secure_url,
          publicId: cloudResult.public_id,
          bytes: cloudResult.bytes,
          format: cloudResult.format,
        }),
      });
      const saveData = (await saveRes.json()) as { error?: string };

      if (!saveRes.ok) {
        setError(saveData.error || "Could not save poster.");
        setUploading(false);
        return;
      }

      setProgress(100);
      setSuccessTick(true);
      setStudentStatus("Complete");
      setPoster({ title: fixedTitle, imageUrl: cloudResult.secure_url });
      setFile(null);
      setPreviewUrl(null);
      showToast({
        type: "success",
        title: "Poster submitted",
        message: "Your status is now Complete.",
      });
      router.refresh();
    } catch (err) {
      showToast({
        type: "error",
        title: "Upload failed",
        message:
          err instanceof Error
            ? err.message
            : "Please check your connection and try again.",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <main className="w-full flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Top bar: Event name + Student status + Timer */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink/15 bg-mist/50 p-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-wider text-plum uppercase">
            {event.name}
          </p>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-ink/70">Your Status:</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${
                studentStatus === "Complete"
                  ? "bg-emerald text-paper"
                  : "bg-marigold text-ink"
              }`}
            >
              {studentStatus === "Complete" ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{studentStatus}</span>
            </span>
          </div>
        </div>

        <EventCountdown
          openAt={event.openAt}
          closeAt={event.closeAt}
          serverNow={serverNow}
          variant="dashboard"
          onStatusChange={setStatus}
        />
      </div>

      {/* Largest item on page: Theme on PosterSheet with marigold tape */}
      <PosterSheet>
        <p className="text-xs font-semibold tracking-wider text-plum uppercase">
          Poster Theme
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
          {event.theme || "Theme will be announced soon"}
        </h1>
        {event.themeDescription ? (
          <p className="mt-4 max-w-4xl text-base leading-relaxed text-ink/85">
            {event.themeDescription}
          </p>
        ) : null}
      </PosterSheet>

      {/* Main 2-column grid: Rules on left, Inline Upload/Replace on right */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: Title rule & Event rules */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-ink/15 bg-mist/40 p-5">
            <h2 className="font-display text-lg font-bold text-ink">
              Poster Title Rule
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/80">
              {event.titleRule || "Follow the theme and keep your title clear."}
            </p>
          </section>

          <section className="rounded-2xl border border-ink/15 bg-mist/40 p-5">
            <h2 className="font-display text-lg font-bold text-ink">Rules</h2>
            {event.rules ? (
              <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink/80">
                {event.rules
                  .split(/\r?\n/)
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-plum"
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ink/70">
                JPG or PNG poster, maximum 5 MB.
              </p>
            )}
          </section>
        </div>

        {/* Right column: Upload / Replace Poster directly on dashboard */}
        <section className="rounded-2xl border-2 border-ink/15 bg-paper p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                {poster ? "Your Poster & Replacement" : "Upload Poster"}
              </h2>
              {event.titleRule ? (
                <p className="mt-0.5 text-xs text-ink/70">
                  Title rule: {event.titleRule}
                </p>
              ) : null}
            </div>
            {poster ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald/15 px-3 py-1 text-xs font-semibold text-emerald">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Submitted</span>
              </span>
            ) : null}
          </div>

          {!isOpen ? (
            <div className="mt-4 rounded-xl border border-umber/35 bg-mist/70 p-4 text-sm font-medium text-umber">
              Uploads are currently disabled because the event is{" "}
              {status === "closed"
                ? "closed"
                : status === "upcoming"
                  ? "not open yet"
                  : "not scheduled"}
              .
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <p className="mb-1.5 block text-sm font-medium text-ink">
                Poster Title
              </p>
              <div className="w-full rounded-lg border border-ink/15 bg-mist/50 px-3.5 py-2.5 text-sm font-semibold text-ink select-none">
                {fixedTitle}
              </div>
            </div>

            <FilePicker
              label="Poster Image"
              accept="image/jpeg,image/png"
              maxSizeBytes={5 * 1024 * 1024}
              selectedFile={file}
              onFileSelect={handleFileChange}
              helperText="JPG or PNG, maximum 5 MB."
              disabled={!isOpen || uploading}
            />

            {(previewUrl || poster?.imageUrl) ? (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-ink/75">
                  {previewUrl ? "New Poster Preview" : `Submitted: ${poster?.title}`}
                </p>
                <div className="overflow-hidden rounded-xl border border-ink/15 bg-mist/35 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl || poster?.imageUrl}
                    alt={poster?.title || "Poster preview"}
                    className="mx-auto max-h-80 w-auto rounded-lg object-contain"
                  />
                </div>
              </div>
            ) : null}

            {uploading || successTick ? (
              <div className="space-y-2 rounded-xl border border-ink/15 bg-mist/40 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-ink">
                  <span>{successTick ? "Upload complete" : "Uploading…"}</span>
                  <span className="tabular-nums">{progress}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-mist">
                  <div
                    className="h-full rounded-full bg-marigold transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                {successTick ? (
                  <div className="flex items-center gap-2 pt-1 text-sm font-semibold text-emerald">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-6 w-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M5 13l4 4L19 7"
                        initial={
                          shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0 }
                        }
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                      />
                    </svg>
                    <span>Poster saved and marked Complete!</span>
                  </div>
                ) : null}
              </div>
            ) : null}

            {error ? (
              <p className="flex items-center gap-1.5 text-xs font-medium text-umber">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              isLoading={uploading}
              disabled={!isOpen}
              icon={<Upload className="h-4 w-4" />}
            >
              {uploading
                ? "Uploading…"
                : poster
                  ? "Submit Replacement"
                  : "Submit Poster"}
            </Button>
          </form>
        </section>
      </div>
    </main>
  );
}
