"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { AlertCircle, ArrowLeft, Upload } from "lucide-react";
import type { EventStatus } from "@/lib/event/time";
import { Button } from "@/components/ui/Button";
import { FilePicker } from "@/components/ui/FilePicker";
import { PosterSheet } from "@/components/ui/PosterSheet";
import { useToast } from "@/components/ui/Toast";
import { EventCountdown } from "@/components/event/EventCountdown";

interface UploadClientProps {
  openAt: number | null;
  closeAt: number | null;
  initialStatus: EventStatus;
  serverNow: number;
  titleRule: string;
  existingPoster: {
    title: string;
    imageUrl: string;
  } | null;
}

export function UploadClient({
  openAt,
  closeAt,
  initialStatus,
  serverNow,
  titleRule,
  existingPoster,
}: UploadClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const shouldReduceMotion = useReducedMotion();

  const [status, setStatus] = useState<EventStatus>(initialStatus);
  const [title, setTitle] = useState(existingPoster?.title ?? "");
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

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Enter a poster title.");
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
      // 1. Get server-signed Cloudinary upload parameters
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

      // 2. Upload directly from browser to Cloudinary with progress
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

      // 3. Save poster metadata & mark student Complete on server
      const saveRes = await fetch("/api/student/poster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-plum hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to dashboard</span>
        </Link>

        <EventCountdown
          openAt={openAt}
          closeAt={closeAt}
          serverNow={serverNow}
          variant="dashboard"
          onStatusChange={setStatus}
        />
      </div>

      <PosterSheet>
        <h1 className="font-display text-2xl font-bold text-ink">
          {existingPoster ? "Replace Poster" : "Upload Poster"}
        </h1>
        {titleRule ? (
          <p className="mt-1 text-xs text-ink/75">Title rule: {titleRule}</p>
        ) : null}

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

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="poster-title"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Poster Title
            </label>
            <input
              id="poster-title"
              type="text"
              disabled={!isOpen || uploading}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter your poster title"
              className="w-full rounded-lg border-2 border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-plum disabled:opacity-60"
            />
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

          {/* Image preview */}
          {(previewUrl || existingPoster?.imageUrl) ? (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-ink/75">
                {previewUrl ? "New Poster Preview" : "Current Submitted Poster"}
              </p>
              <div className="overflow-hidden rounded-xl border border-ink/15 bg-mist/35 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl || existingPoster?.imageUrl}
                  alt="Poster preview"
                  className="mx-auto max-h-80 w-auto rounded-lg object-contain"
                />
              </div>
            </div>
          ) : null}

          {/* Marigold progress bar + Emerald tick on success */}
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
              : existingPoster
                ? "Submit Replacement"
                : "Submit Poster"}
          </Button>
        </form>
      </PosterSheet>
    </main>
  );
}
