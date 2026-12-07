import * as React from "react";
import { type VariantProps } from "class-variance-authority";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface CircularProgressButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Whether the download is in progress. */
  isDownloading?: boolean;
  /** Progress percentage (0-100). */
  progress?: number;
  /** Label shown when not downloading. */
  label?: string;
  /** Optional label shown next to the ring while downloading (non-icon sizes). */
  loadingLabel?: string;
  /** Icon component shown when not downloading. */
  icon?: React.ReactNode;
}

const RING_RADIUS = 16;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * A button that renders a circular percentage progress ring while downloading.
 * Matches the standard Button variants and sizing in both idle and active states.
 */
export function CircularProgressButton({
  isDownloading = false,
  progress = 0,
  label,
  loadingLabel,
  icon,
  variant = "outline",
  size = "default",
  type = "button",
  className,
  disabled,
  children,
  ...props
}: CircularProgressButtonProps) {
  const isIcon = size === "icon" || size === "icon-sm";
  const content = label ?? children;

  if (!isDownloading) {
    return (
      <button
        type={type}
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled}
        {...props}
      >
        {icon}
        {content}
      </button>
    );
  }

  const pct = Math.round(Math.max(0, Math.min(100, progress)));
  const strokeDashoffset = ((100 - pct) / 100) * RING_CIRCUMFERENCE;

  return (
    <button
      type={type}
      className={cn(
        buttonVariants({ variant, size, className }),
        "relative select-none",
      )}
      disabled
      aria-busy="true"
      aria-label={props["aria-label"] ?? label ?? "Downloading PDF"}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      {...props}
    >
      {isIcon ? (
        <span className="relative inline-flex h-8 w-8 items-center justify-center">
          <svg
            className="h-full w-full -rotate-90"
            viewBox="0 0 40 40"
            aria-hidden="true"
          >
            <circle
              cx="20"
              cy="20"
              r={RING_RADIUS}
              className="stroke-border"
              strokeWidth="3.5"
              fill="none"
            />
            <circle
              cx="20"
              cy="20"
              r={RING_RADIUS}
              className="stroke-primary transition-[stroke-dashoffset] duration-300 ease-out"
              strokeWidth="3.5"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold tabular-nums leading-none text-foreground">
            {pct}%
          </span>
        </span>
      ) : (
        <>
          <svg
            className="h-4 w-4 shrink-0 -rotate-90"
            viewBox="0 0 40 40"
            aria-hidden="true"
          >
            <circle
              cx="20"
              cy="20"
              r={RING_RADIUS}
              className="stroke-border"
              strokeWidth="4.5"
              fill="none"
            />
            <circle
              cx="20"
              cy="20"
              r={RING_RADIUS}
              className="stroke-primary transition-[stroke-dashoffset] duration-300 ease-out"
              strokeWidth="4.5"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
          <span className="tabular-nums">
            {loadingLabel ? `${loadingLabel} ${pct}%` : `${pct}%`}
          </span>
        </>
      )}
    </button>
  );
}
