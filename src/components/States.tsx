import type { ComponentType, ReactNode } from "react";
import { AlertCircle, Inbox, RotateCw } from "lucide-react";
import { SurfaceButton } from "./SurfaceButton";
import { cn } from "../utils";

export function SurfaceSkeleton({ className }: { className?: string }) {
  return <div className={cn("inf-skeleton rounded-2xl bg-foreground/10", className)} aria-hidden />;
}

export type EmptyStateProps = {
  icon?: ComponentType<{ className?: string }>;
  title: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
};

export function EmptyState({
  icon: Icon = Inbox,
  title,
  hint,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "inf-surface flex flex-col items-center justify-center rounded-[20px] text-center",
        compact ? "px-4 py-6 gap-2" : "px-6 py-10 gap-3",
        className,
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-full bg-foreground/8 text-muted-foreground">
        <Icon className="size-5" />
      </div>
      <div className="space-y-1">
        <div className="text-sm font-semibold text-foreground">{title}</div>
        {hint ? <div className="max-w-xs text-xs text-muted-foreground">{hint}</div> : null}
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}

export function LoadingRows({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)} aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <SurfaceSkeleton key={i} className="h-14 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function LoadingCards({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3", className)} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <SurfaceSkeleton key={i} className="aspect-[4/5] w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function LoadingState({
  variant = "rows",
  count,
  label = "Loading",
  className,
}: {
  variant?: "rows" | "cards" | "block";
  count?: number;
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("inf-enter-soft", className)} role="status" aria-label={label}>
      {variant === "cards" ? (
        <LoadingCards count={count ?? 4} />
      ) : variant === "block" ? (
        <SurfaceSkeleton className="h-40 w-full rounded-2xl" />
      ) : (
        <LoadingRows rows={count ?? 3} />
      )}
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorState({
  title = "Unable to load content",
  hint = "Check your connection and try again.",
  onRetry,
  retryLabel = "Retry",
  icon = AlertCircle,
  compact,
  className,
}: {
  title?: ReactNode;
  hint?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  icon?: ComponentType<{ className?: string }>;
  compact?: boolean;
  className?: string;
}) {
  return (
    <EmptyState
      icon={icon}
      title={title}
      hint={hint}
      compact={compact}
      className={className}
      action={
        onRetry ? (
          <SurfaceButton size="sm" onClick={onRetry}>
            <RotateCw className="size-3.5" />
            {retryLabel}
          </SurfaceButton>
        ) : null
      }
    />
  );
}

export function AsyncState({
  loading,
  error,
  empty,
  onRetry,
  loadingVariant = "rows",
  emptyProps,
  children,
}: {
  loading?: boolean;
  error?: unknown;
  empty?: boolean;
  onRetry?: () => void;
  loadingVariant?: "rows" | "cards" | "block";
  emptyProps?: EmptyStateProps;
  children: ReactNode;
}) {
  if (loading) return <LoadingState variant={loadingVariant} />;
  if (error) return <ErrorState {...(onRetry ? { onRetry } : {})} />;
  if (empty && emptyProps) return <EmptyState {...emptyProps} />;
  return <>{children}</>;
}
