import * as React from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "../utils";
import { DURATION, EASE, prefersReducedMotion, hapticTick } from "../motion/tokens";
import { readableOn } from "../material/theme";

export type SegmentIcon = React.ReactNode | React.ComponentType<{ className?: string }>;

export type SegmentItem<K extends string = string> = {
  id: K;
  label: React.ReactNode;
  icon?: SegmentIcon;
  count?: number;
  badge?: React.ReactNode;
  accent?: string | null;
  /** Optional custom background layer rendered strictly when this segment is active. */
  bg?: React.ReactNode;
  dot?: boolean;
  disabled?: boolean;
};

export type SegmentedRailProps<K extends string = string> = {
  items: SegmentItem<K>[];
  value: K;
  onChange: (id: K) => void;
  accent?: string | null;
  size?: "xs" | "sm" | "md";
  compact?: boolean;
  fullWidth?: boolean;
  className?: string;
  ariaLabel?: string;
  lens?: boolean;
};

function renderSegmentIcon(icon: SegmentIcon, size: "xs" | "sm" | "md"): React.ReactNode {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  if (typeof icon === "function" || typeof icon === "object") {
    const IconComp = icon as React.ComponentType<{ className?: string }>;
    return <IconComp className={cn("relative z-[1] shrink-0", size === "xs" ? "size-3.5" : "size-4")} />;
  }
  return null;
}

export function SegmentedRail<K extends string = string>({
  items,
  value,
  onChange,
  accent,
  size = "md",
  compact = false,
  fullWidth = false,
  className,
  ariaLabel,
  lens: useLens = true,
}: SegmentedRailProps<K>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [lens, setLens] = useState<{ x: number; w: number } | null>(null);
  const [ready, setReady] = useState(false);

  const activeItem = items.find((i) => i.id === value);
  const activeAccent = activeItem?.accent ?? accent ?? null;
  const effectiveSize = compact ? "xs" : size;
  const h = effectiveSize === "xs" ? 32 : effectiveSize === "sm" ? 36 : 42;

  const labelsKey = items
    .map((i) => (typeof i.label === "string" ? i.label : String(i.id)))
    .join("|");

  useLayoutEffect(() => {
    const track = trackRef.current;
    const el = btnRefs.current[value];
    if (!track || !el) return setLens(null);
    setLens({ x: el.offsetLeft, w: el.offsetWidth });
  }, [value, items.length, labelsKey]);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 45);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const scroller = scrollRef.current;
    const el = btnRefs.current[value];
    if (!scroller || !el) return;
    const left = el.offsetLeft - (scroller.clientWidth - el.offsetWidth) / 2;
    scroller.scrollTo({
      left: Math.max(0, left),
      behavior: ready && !prefersReducedMotion() ? "smooth" : "auto",
    });
  }, [value, ready]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const el = btnRefs.current[value];
      if (el) setLens({ x: el.offsetLeft, w: el.offsetWidth });
    });
    ro.observe(track);
    return () => ro.disconnect();
  }, [value]);

  const pressTimer = useRef<number | null>(null);
  const startPt = useRef<{ x: number; y: number } | null>(null);
  const lastId = useRef<K | null>(null);
  const scrubbing = useRef(false);
  const [scrub, setScrub] = useState(false);

  const idAt = (clientX: number): K | null => {
    let best: { id: K; d: number } | null = null;
    for (const it of items) {
      if (it.disabled) continue;
      const el = btnRefs.current[it.id];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right) return it.id;
      const d = clientX < r.left ? r.left - clientX : clientX - r.right;
      if (!best || d < best.d) best = { id: it.id, d };
    }
    return best?.id ?? null;
  };

  const endScrub = () => {
    if (pressTimer.current) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    if (scrubbing.current) {
      scrubbing.current = false;
      setScrub(false);
    }
    startPt.current = null;
  };

  useEffect(() => endScrub, []);

  return (
    <div
      className={cn("inf-seg-rail relative", fullWidth && "w-full", className)}
      role="tablist"
      aria-label={ariaLabel}
    >
      <div
        className={cn(
          "inf-seg-track inf-surface-bar relative overflow-hidden rounded-full",
          scrub && "inf-seg-scrubbing",
        )}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          startPt.current = { x: e.clientX, y: e.clientY };
          const pid = e.pointerId;
          const target = e.currentTarget;
          pressTimer.current = window.setTimeout(() => {
            scrubbing.current = true;
            setScrub(true);
            lastId.current = value;
            try {
              target.setPointerCapture(pid);
            } catch {
              /* ignore pointer capture failure */
            }
            hapticTick("light");
          }, 300);
        }}
        onPointerMove={(e) => {
          if (!scrubbing.current) {
            const s = startPt.current;
            if (s && (Math.abs(e.clientX - s.x) > 8 || Math.abs(e.clientY - s.y) > 8)) endScrub();
            return;
          }
          e.preventDefault();
          const id = idAt(e.clientX);
          if (id && id !== lastId.current) {
            lastId.current = id;
            hapticTick("light");
            onChange(id);
          }
        }}
        onPointerUp={endScrub}
        onPointerCancel={endScrub}
        onClickCapture={(e) => {
          if (lastId.current !== null && !scrubbing.current && scrub) e.stopPropagation();
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          ref={scrollRef}
          className="inf-seg-scroller inf-rail overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={scrub ? { overflowX: "hidden", touchAction: "none" } : undefined}
        >
          <div
            ref={trackRef}
            className={cn(
              "inf-seg-inner relative flex items-center gap-1 p-1",
              fullWidth ? "w-full" : "min-w-max",
            )}
          >
            {useLens && lens && (
              <span
                aria-hidden
                className="inf-seg-lens pointer-events-none absolute inset-y-1 left-0 overflow-hidden rounded-full"
                style={{
                  width: lens.w,
                  transform: `translate3d(${lens.x}px,0,0)`,
                  backgroundColor: activeAccent ?? "var(--primary)",
                  transition:
                    ready && !prefersReducedMotion()
                      ? `transform ${DURATION.base}ms ${EASE.spring}, width ${DURATION.base}ms ${EASE.spring}, background-color ${DURATION.fast}ms ${EASE.standard}`
                      : undefined,
                }}
              >
                {activeItem?.bg}
              </span>
            )}

            {items.map((it) => {
              const isActive = it.id === value;
              const tint = it.accent ?? accent ?? null;
              const countNode = it.count ?? it.badge;

              return (
                <button
                  key={it.id}
                  ref={(el) => {
                    btnRefs.current[it.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  disabled={it.disabled}
                  onClick={() => {
                    if (it.disabled) return;
                    hapticTick("light");
                    onChange(it.id);
                  }}
                  style={{
                    height: h,
                    color:
                      isActive && useLens
                        ? (tint && tint.startsWith("#") ? readableOn(tint) : "var(--primary-foreground)")
                        : undefined,
                    transition: `color ${DURATION.fast}ms ${EASE.standard}, opacity ${DURATION.fast}ms ${EASE.standard}`,
                  }}
                  className={cn(
                    "inf-seg-option relative z-[1] inline-flex cursor-pointer items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full font-semibold",
                    fullWidth && "flex-1",
                    effectiveSize === "xs"
                      ? "px-3 text-[11.5px]"
                      : effectiveSize === "sm"
                        ? "px-3.5 text-[12.5px]"
                        : "px-4 text-sm",
                    !useLens && isActive && "inf-seg-pill-active",
                    isActive && useLens
                      ? tint && tint.startsWith("#")
                        ? ""
                        : "text-primary-foreground"
                      : isActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    it.disabled && "opacity-40 pointer-events-none",
                    "inf-focus",
                  )}
                >
                  {!useLens && isActive && it.bg ? (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
                    >
                      {it.bg}
                    </span>
                  ) : null}
                  {renderSegmentIcon(it.icon, effectiveSize)}
                  <span className="relative z-[1] truncate max-w-[10rem]">{it.label}</span>
                  {countNode !== undefined && countNode !== null && (
                    <span
                      className={cn(
                        "relative z-[1] rounded-full px-1.5 py-0.5 text-[10px] font-mono leading-none tabular-nums",
                        isActive && useLens ? "bg-current/15" : "bg-foreground/10",
                      )}
                    >
                      {countNode}
                    </span>
                  )}
                  {it.dot && (
                    <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
