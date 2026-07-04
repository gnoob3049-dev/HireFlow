"use client";

import { cn } from "@/lib/utils";

/** HireFlow brand logo (gradient mark + wordmark) */
export function Logo({
  className,
  showText = true,
  size = 32,
  dark = false,
}: {
  className?: string;
  showText?: boolean;
  size?: number;
  dark?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className="relative flex items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-emerald-500 text-white shadow-sm"
        style={{ width: size, height: size }}
      >
        <svg
          width={size * 0.6}
          height={size * 0.6}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Flow / hire mark: a person + flow arrow */}
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="m17 11 2 2 4-4" />
        </svg>
      </div>
      {showText && (
        <span
          className={cn(
            "text-lg font-bold tracking-tight",
            dark ? "text-white" : "text-foreground",
          )}
        >
          Hire<span className="text-blue-600">Flow</span>
        </span>
      )}
    </div>
  );
}
