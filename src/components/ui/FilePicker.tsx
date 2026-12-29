"use client";

import React, { useId, useRef, useState } from "react";
import { AlertCircle, FileImage, Upload, X } from "lucide-react";
import { Button } from "./Button";

interface FilePickerProps {
  label?: string;
  accept?: string;
  maxSizeBytes?: number;
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
  helperText?: string;
  error?: string;
  disabled?: boolean;
}

export function FilePicker({
  label,
  accept = "image/jpeg,image/png",
  maxSizeBytes = 5 * 1024 * 1024,
  selectedFile,
  onFileSelect,
  helperText = "JPG or PNG, maximum 5 MB.",
  error: externalError,
  disabled = false,
}: FilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);

  const displayError = externalError || internalError;

  const validateAndSelect = (file: File | null) => {
    setInternalError(null);
    if (!file) {
      onFileSelect(null);
      return;
    }

    const allowedTypes = accept
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (allowedTypes.length > 0) {
      const fileType = file.type.toLowerCase();
      const fileExt = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
      const matches = allowedTypes.some(
        (t) => t === fileType || t === fileExt
      );
      if (!matches) {
        setInternalError("Unsupported file type. Please choose a valid file.");
        return;
      }
    }

    if (maxSizeBytes && file.size > maxSizeBytes) {
      const maxMb = (maxSizeBytes / (1024 * 1024)).toFixed(0);
      setInternalError(`File is too large. Maximum allowed size is ${maxMb} MB.`);
      return;
    }

    onFileSelect(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0] ?? null;
    validateAndSelect(file);
  };

  return (
    <div>
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          {label}
        </label>
      ) : null}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          validateAndSelect(file);
          e.target.value = "";
        }}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
          disabled
            ? "border-ink/15 bg-mist/40 opacity-60"
            : displayError
              ? "border-umber bg-paper"
              : isDragging
                ? "border-plum bg-marigold/15"
                : "border-ink/25 bg-mist/35 hover:border-plum/60"
        }`}
      >
        {selectedFile ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-left">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald/15 text-emerald">
                <FileImage className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-ink/70">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
              >
                Replace file
              </Button>
              <button
                type="button"
                disabled={disabled}
                aria-label="Remove selected file"
                onClick={() => validateAndSelect(null)}
                className="rounded-lg p-2 text-umber hover:bg-mist cursor-pointer disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-plum/10 text-plum">
              <Upload className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium text-ink">
                Drag and drop your file here
              </p>
              <p className="mt-0.5 text-xs text-ink/70">{helperText}</p>
            </div>
            <Button
              variant="secondary"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
            >
              Choose file
            </Button>
          </div>
        )}
      </div>

      {displayError ? (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-umber">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{displayError}</span>
        </p>
      ) : null}
    </div>
  );
}
