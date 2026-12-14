import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export function ScrollIndicator({ ratio, progress }: { ratio: number; progress: number }) {
  if (ratio >= 0.999) return null;
  const count = Math.min(6, Math.max(2, Math.round(1 / Math.max(ratio, 0.01))));
  const active = Math.round(Math.min(1, Math.max(0, progress)) * (count - 1));

  return (
    <div aria-hidden className="flex items-center justify-center gap-1.5 pt-2.5">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={`size-1.5 rounded-full transition-[background-color,transform] duration-200 ${
            i === active ? "scale-125 bg-primary" : "bg-foreground/25"
          }`}
        />
      ))}
    </div>
  );
}

/** Horizontal scroll container with elastic overscroll support and reactive progress dots. */
export function ScrollRail({
  children,
  className = "",
  innerClassName = "gap-3",
  snap = false,
  onIndex,
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  snap?: boolean;
  onIndex?: (index: number, el: HTMLDivElement) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState({ ratio: 1, progress: 0 });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const ratio = el.scrollWidth ? el.clientWidth / el.scrollWidth : 1;
    const progress = max > 0 ? Math.min(1, Math.max(0, el.scrollLeft / max)) : 0;
    setState((prev) =>
      Math.abs(prev.ratio - ratio) < 0.005 && Math.abs(prev.progress - progress) < 0.005
        ? prev
        : { ratio, progress },
    );
    onIndex?.(Math.round(el.scrollLeft / Math.max(1, el.clientWidth - 8)), el);
  }, [onIndex]);

  useEffect(() => {
    measure();
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div
        ref={ref}
        onScroll={measure}
        className={`inf-rail -mx-3 -my-3 overflow-x-auto px-3 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          snap ? "snap-x snap-mandatory" : ""
        }`}
      >
        <div className={`flex w-max min-w-full ${innerClassName}`}>{children}</div>
      </div>
      <ScrollIndicator ratio={state.ratio} progress={state.progress} />
    </div>
  );
}
