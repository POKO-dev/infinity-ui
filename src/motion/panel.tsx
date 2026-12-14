import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "../utils";

/** Retain the last committed snapshot while an overlay or panel runs its exit transition. */
export function usePanelSnapshot<T>(value: T, open: boolean): T {
  const snapshot = useRef(value);
  useEffect(() => {
    if (open) snapshot.current = value;
  }, [open, value]);
  return open ? value : snapshot.current;
}

export function PanelReady({
  ready,
  children,
  fallback,
  className,
}: {
  ready: boolean;
  children: ReactNode;
  fallback: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("inf-panel-ready", className)} aria-busy={!ready}>
      {ready ? <div className="inf-fade-in">{children}</div> : fallback}
    </div>
  );
}
