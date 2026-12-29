"use client";

import React from "react";

export type ButtonVariant = "primary" | "secondary" | "highlight" | "danger" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isLoading?: boolean;
  icon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-plum text-paper hover:bg-plum/90 border border-plum shadow-sm",
  secondary:
    "bg-mist text-ink hover:bg-mist/80 border border-ink/15",
  highlight:
    "bg-marigold text-ink hover:bg-marigold/90 border border-ink/15 font-semibold",
  danger:
    "bg-umber text-paper hover:bg-umber/90 border border-umber shadow-sm",
  ghost:
    "bg-transparent text-ink hover:bg-mist/60 border border-transparent",
};

export function Button({
  variant = "primary",
  isLoading = false,
  icon,
  children,
  disabled,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
        />
      ) : icon ? (
        <span className="shrink-0" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
    </button>
  );
}
