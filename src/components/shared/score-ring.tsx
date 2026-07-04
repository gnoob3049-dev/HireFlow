"use client";

import { cn } from "@/lib/utils";

interface ScoreRingProps {
  score: number | null | undefined;
  size?: number;
  strokeWidth?: number;
  className?: string;
  showLabel?: boolean;
  labelClassName?: string;
}

/**
 * Circular progress ring for AI scores.
 * Green 80-100, yellow 60-79, red 0-59. Null/undefined shows "N/A".
 */
export function ScoreRing({
  score,
  size = 64,
  strokeWidth = 6,
  className,
  showLabel = true,
  labelClassName,
}: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const hasScore = score != null && !Number.isNaN(score);
  const clamped = hasScore ? Math.max(0, Math.min(100, score)) : 0;
  const offset = circumference - (clamped / 100) * circumference;

  const color = !hasScore
    ? "hsl(var(--muted-foreground))"
    : score >= 80
      ? "#16a34a"
      : score >= 60
        ? "#ca8a04"
        : "#dc2626";

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      {showLabel && (
        <span
          className={cn("absolute font-semibold tabular-nums", labelClassName)}
          style={{
            color: hasScore ? color : "hsl(var(--muted-foreground))",
            fontSize: size * 0.28,
          }}
        >
          {hasScore ? score : "N/A"}
        </span>
      )}
    </div>
  );
}
