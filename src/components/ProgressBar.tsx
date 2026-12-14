import { cn } from "../utils";

export type ProgressBarProps = {
  value: number;
  max?: number;
  accent?: string | null;
  height?: "thin" | "md";
  className?: string;
  label?: string;
};

/** Calibrated smooth horizontal progress track with GPU transform scaling. */
export function ProgressBar({
  value,
  max = 100,
  accent,
  height = "md",
  className,
  label,
}: ProgressBarProps) {
  const safeMax = Math.max(0.0001, max);
  const ratio = Math.min(1, Math.max(0, value / safeMax));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      className={cn(
        "relative w-full overflow-hidden rounded-full bg-foreground/12",
        height === "thin" ? "h-1.5" : "h-2.5",
        className,
      )}
    >
      <div
        className="inf-progress-fill h-full w-full origin-left rounded-full"
        style={{
          transform: `scaleX(${ratio})`,
          backgroundColor: accent ?? "var(--primary)",
        }}
      />
    </div>
  );
}
