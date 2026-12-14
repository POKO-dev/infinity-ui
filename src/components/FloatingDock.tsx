import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { scrollVisibleSurfaceBy } from "../gestures/elastic-scroll";
import { hapticTick } from "../motion/tokens";
import { cn } from "../utils";

export type DockItem<K extends string = string> = {
  id: K;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
};

export type FloatingDockProps<K extends string = string> = {
  items: DockItem<K>[];
  value: K;
  onChange: (id: K) => void;
  /** Optional detached circular action button beside the floating dock. */
  moreIcon?: React.ComponentType<{ className?: string }>;
  moreLabel?: string;
  onMoreClick?: () => void;
  className?: string;
  ariaLabel?: string;
};

/**
 * Floating bottom navigation pill with equal-width sliding indicator,
 * finger-scrub selection across items, scroll-reactive compaction (`useScrollChrome`),
 * and an optional detached circular action button.
 */
export function FloatingDock<K extends string = string>({
  items,
  value,
  onChange,
  moreIcon: MoreIcon,
  moreLabel = "More",
  onMoreClick,
  className,
  ariaLabel = "Primary navigation",
}: FloatingDockProps<K>) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const [swipeHover, setSwipeHover] = useState<K | null>(null);
  const swipeHoverRef = useRef<K | null>(null);
  swipeHoverRef.current = swipeHover;
  const swipingRef = useRef(false);

  const visibleIds = items.map((i) => i.id);

  const gestureRef = useRef<{
    id: K;
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
    scrolling: boolean;
    scrollY: number;
  } | null>(null);

  const winListenersRef = useRef<{
    move: (e: PointerEvent) => void;
    up: (e: PointerEvent) => void;
  } | null>(null);

  const detachWinListeners = () => {
    const l = winListenersRef.current;
    if (l) {
      window.removeEventListener("pointermove", l.move);
      window.removeEventListener("pointerup", l.up);
      window.removeEventListener("pointercancel", l.up);
      winListenersRef.current = null;
    }
  };

  useEffect(() => () => detachWinListeners(), []);

  const onTilePointerDown = (id: K, e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.pointerType === "mouse") e.preventDefault();
    detachWinListeners();
    if (!visibleIds.includes(id)) return;

    gestureRef.current = {
      id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      scrolling: false,
      scrollY: e.clientY,
    };

    const handleMove = (ev: PointerEvent) => {
      const gesture = gestureRef.current;
      if (!gesture || gesture.pointerId !== ev.pointerId) return;
      const delta = ev.clientX - gesture.startX;
      const drift = Math.hypot(delta, ev.clientY - gesture.startY);
      const rect = barRef.current?.getBoundingClientRect();

      if (
        !swipingRef.current &&
        Math.abs(ev.clientY - gesture.startY) > 10 &&
        Math.abs(ev.clientY - gesture.startY) > Math.abs(delta) * 1.2
      ) {
        if (!gesture.scrolling) {
          gesture.scrolling = true;
          gesture.scrollY = ev.clientY;
        }
      }

      if (gesture.scrolling) {
        const dy = ev.clientY - gesture.scrollY;
        gesture.scrollY = ev.clientY;
        scrollVisibleSurfaceBy(-dy, barRef.current);
        return;
      }

      if (drift > 18 && Math.abs(delta) > Math.abs(ev.clientY - gesture.startY)) {
        if (!swipingRef.current) swipingRef.current = true;
        gesture.moved = true;
        if (rect && visibleIds.length > 0) {
          const localX = Math.max(0, Math.min(rect.width - 1, ev.clientX - rect.left));
          const idx = Math.min(
            visibleIds.length - 1,
            Math.max(0, Math.floor((localX / rect.width) * visibleIds.length)),
          );
          const overId = visibleIds[idx] ?? null;
          if (overId && overId !== swipeHoverRef.current) {
            setSwipeHover(overId);
            hapticTick("light");
          }
        }
      }
    };

    const handleUp = (ev: PointerEvent) => {
      const gesture = gestureRef.current;
      if (!gesture || gesture.pointerId !== ev.pointerId) return;
      detachWinListeners();
      const hovered = swipeHoverRef.current;
      if (!gesture.scrolling) {
        const chosen = hovered ?? (gesture.moved ? null : gesture.id);
        if (chosen) {
          onChange(chosen);
          hapticTick("medium");
        }
      }
      gestureRef.current = null;
      swipingRef.current = false;
      setSwipeHover(null);
    };

    winListenersRef.current = { move: handleMove, up: handleUp };
    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerup", handleUp, { passive: true });
    window.addEventListener("pointercancel", handleUp, { passive: true });
  };

  const highlightIndex = (() => {
    if (swipeHover) {
      const i = visibleIds.indexOf(swipeHover);
      if (i >= 0) return i;
    }
    const i = visibleIds.indexOf(value);
    return i >= 0 ? i : -1;
  })();

  const tileWidthPct = items.length > 0 ? 100 / items.length : 0;

  return (
    <nav
      aria-label={ariaLabel}
      className={cn("fixed inset-x-0 bottom-0 z-30 pointer-events-none select-none", className)}
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 10px)" }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div data-chrome-scope className="inf-dock-row">
        <div
          ref={barRef}
          className="inf-dock inf-surface-bar pointer-events-auto relative grid overflow-hidden"
          style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
          <div aria-hidden className="pointer-events-none absolute inset-y-1 left-1 right-1 z-0">
            <span
              className="inf-dock-lens absolute inset-y-0 left-0 block"
              style={{
                width: `${tileWidthPct}%`,
                opacity: highlightIndex >= 0 ? 1 : 0,
                transform: `translate3d(${Math.max(0, highlightIndex) * 100}%,0,0)`,
              }}
            >
              <span className="inf-dock-puck absolute inset-0" />
            </span>
          </div>

          {items.map(({ id, label, icon: Icon, badge }) => {
            const active = (swipeHover ?? value) === id;
            return (
              <button
                key={id}
                type="button"
                data-active={active}
                onPointerDown={(e) => onTilePointerDown(id, e)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  onChange(id);
                }}
                style={{ touchAction: "none" }}
                className={cn(
                  "relative z-[1] flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-200 inf-focus",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="relative flex items-center justify-center">
                  <Icon className="inf-dock-icon" />
                  {badge && badge > 0 ? (
                    <span className="absolute -right-2 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground tabular-nums">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  ) : null}
                </span>
                <span className="inf-dock-label max-w-[68px] truncate px-1 text-[10px] font-semibold tracking-tight">
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        {MoreIcon && onMoreClick ? (
          <button
            type="button"
            aria-label={moreLabel}
            onClick={onMoreClick}
            className="inf-dock-more inf-surface-bar inf-press inf-focus pointer-events-auto cursor-pointer text-muted-foreground hover:text-foreground"
          >
            <MoreIcon className="inf-dock-icon" />
          </button>
        ) : null}
      </div>
    </nav>
  );
}
