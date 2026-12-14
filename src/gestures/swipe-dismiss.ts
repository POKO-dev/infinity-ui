import { useCallback, useEffect, useRef, type PointerEvent, type MouseEvent } from "react";

export type SwipeDirection = "up" | "down" | "left" | "right";

export type SwipeDismissOptions = {
  /** Directions allowed to dismiss; non-allowed axes gently rubber-band. */
  directions?: SwipeDirection[];
  onDragStart?: () => void;
  onDragEnd?: (dismissed: boolean) => void;
  disabled?: boolean;
  /** Reset inline transform after `onDismiss` finishes. Turn off for unmounting exit transitions. */
  resetAfterDismiss?: boolean;
  touchAction?: "none" | "pan-y" | "pan-x";
};

const ALL: SwipeDirection[] = ["up", "down", "left", "right"];
const SLOP = 8;
const FLICK_VELOCITY = 0.45;
const FLICK_MIN = 18;
const SPRING = "cubic-bezier(0.22, 1, 0.36, 1)";

function rubber(d: number): number {
  return Math.sign(d) * (1 - Math.exp(-Math.abs(d) / 160)) * 42;
}

function prefersReduced(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

type Drag = {
  id: number;
  x0: number;
  y0: number;
  axis: "x" | "y" | null;
  captured: boolean;
  dx: number;
  dy: number;
  samples: Array<{ t: number; x: number; y: number }>;
};

/**
 * 1:1 axis-locked swipe-to-dismiss hook writing directly to element styles
 * so dragging never triggers React re-renders.
 */
export function useSwipeDismiss(
  onDismiss: (direction: SwipeDirection) => void | Promise<unknown>,
  options: SwipeDismissOptions = {},
) {
  const ref = useRef<HTMLElement | null>(null);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const leaving = useRef(false);
  const opts = useRef(options);
  opts.current = options;
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  const paint = useCallback((x: number, y: number, transition: string | null, opacity?: number) => {
    const el = ref.current;
    if (!el) return;
    const tilt = prefersReduced() ? 0 : x / 28;
    el.style.transition = transition ?? "none";
    el.style.transform =
      x || y
        ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg)`
        : "";
    const dist = Math.hypot(x, y);
    el.style.opacity =
      opacity !== undefined
        ? String(opacity)
        : dist
          ? String(Math.max(0.35, 1 - dist / 420))
          : "";
  }, []);

  const reset = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = "";
    el.style.transform = "";
    el.style.opacity = "";
  }, []);

  useEffect(() => () => reset(), [reset]);

  const onPointerDown = useCallback((e: PointerEvent) => {
    if (opts.current.disabled || leaving.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    suppressClick.current = false;
    drag.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      axis: null,
      captured: false,
      dx: 0,
      dy: 0,
      samples: [{ t: performance.now(), x: e.clientX, y: e.clientY }],
    };
  }, []);

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const rawX = e.clientX - d.x0;
      const rawY = e.clientY - d.y0;
      if (!d.axis) {
        if (Math.abs(rawX) < SLOP && Math.abs(rawY) < SLOP) return;
        d.axis = Math.abs(rawX) > Math.abs(rawY) ? "x" : "y";
        const el = e.currentTarget as HTMLElement;
        try {
          el.setPointerCapture(e.pointerId);
          d.captured = true;
        } catch {
          /* ignore */
        }
        suppressClick.current = true;
        opts.current.onDragStart?.();
      }
      const dirs = opts.current.directions ?? ALL;
      let x = 0;
      let y = 0;
      if (d.axis === "x") {
        const ok = rawX < 0 ? dirs.includes("left") : dirs.includes("right");
        x = ok ? rawX : rubber(rawX);
        y = rubber(rawY) * 0.35;
      } else {
        const ok = rawY < 0 ? dirs.includes("up") : dirs.includes("down");
        y = ok ? rawY : rubber(rawY);
        x = rubber(rawX) * 0.35;
      }
      d.dx = x;
      d.dy = y;
      const now = performance.now();
      d.samples.push({ t: now, x: e.clientX, y: e.clientY });
      while (d.samples.length > 2 && now - d.samples[0]!.t > 90) d.samples.shift();
      paint(x, y, null);
      if (e.cancelable) e.preventDefault();
    },
    [paint],
  );

  const finish = useCallback(
    (e: PointerEvent, cancelled: boolean) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      drag.current = null;
      if (d.captured) {
        try {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      }
      if (!d.axis) return;

      const first = d.samples[0]!;
      const last = d.samples[d.samples.length - 1]!;
      const dt = Math.max(1, last.t - first.t);
      const vx = (last.x - first.x) / dt;
      const vy = (last.y - first.y) / dt;
      const el = ref.current;
      const w = el?.offsetWidth ?? 320;
      const h = el?.offsetHeight ?? 80;
      const dirs = opts.current.directions ?? ALL;

      let dir: SwipeDirection | null = null;
      if (!cancelled) {
        if (d.axis === "x") {
          const cand: SwipeDirection = d.dx < 0 ? "left" : "right";
          const far = Math.abs(d.dx) > Math.min(110, w * 0.35);
          const flick =
            Math.abs(vx) > FLICK_VELOCITY &&
            Math.abs(d.dx) > FLICK_MIN &&
            Math.sign(vx) === Math.sign(d.dx);
          if (dirs.includes(cand) && (far || flick)) dir = cand;
        } else {
          const cand: SwipeDirection = d.dy < 0 ? "up" : "down";
          const far = Math.abs(d.dy) > Math.min(90, Math.max(36, h * 0.6));
          const flick =
            Math.abs(vy) > FLICK_VELOCITY &&
            Math.abs(d.dy) > FLICK_MIN &&
            Math.sign(vy) === Math.sign(d.dy);
          if (dirs.includes(cand) && (far || flick)) dir = cand;
        }
      }

      if (!dir) {
        paint(0, 0, `transform 380ms ${SPRING}, opacity 240ms ease-out`);
        window.setTimeout(() => {
          if (!drag.current && !leaving.current) reset();
        }, 400);
        opts.current.onDragEnd?.(false);
        return;
      }

      leaving.current = true;
      const reduced = prefersReduced();
      const vw = typeof window !== "undefined" ? window.innerWidth : 400;
      const vh = typeof window !== "undefined" ? window.innerHeight : 800;
      const tx = dir === "left" ? -vw - w : dir === "right" ? vw + w : d.dx;
      const ty = dir === "up" ? -vh * 0.6 - h : dir === "down" ? vh * 0.6 + h : d.dy;
      const speed = Math.max(0.8, Math.hypot(vx, vy));
      const dur = reduced ? 160 : Math.round(Math.min(320, Math.max(180, 420 / speed)));
      paint(tx, ty, `transform ${dur}ms cubic-bezier(0.2, 0.7, 0.3, 1), opacity ${dur}ms ease-out`, 0);
      try {
        (navigator as Navigator & { vibrate?: (n: number) => boolean }).vibrate?.(6);
      } catch {
        /* ignore */
      }
      opts.current.onDragEnd?.(true);
      window.setTimeout(() => {
        const done = () => {
          leaving.current = false;
          if (opts.current.resetAfterDismiss !== false) reset();
        };
        try {
          const res = dismissRef.current(dir!);
          if (res && typeof (res as Promise<unknown>).then === "function") {
            (res as Promise<unknown>).then(done, done);
          } else {
            done();
          }
        } catch {
          done();
        }
      }, dur);
    },
    [paint, reset],
  );

  const onPointerUp = useCallback((e: PointerEvent) => finish(e, false), [finish]);
  const onPointerCancel = useCallback((e: PointerEvent) => finish(e, true), [finish]);
  const onClickCapture = useCallback((e: MouseEvent) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  const setRef = useCallback((el: HTMLElement | null) => {
    ref.current = el;
    if (el) {
      el.dataset["elastic"] = "off";
      el.dataset["swipeDismiss"] = "";
    }
  }, []);

  const style = {
    touchAction: options.touchAction ?? ("none" as const),
    userSelect: "none" as const,
    WebkitUserSelect: "none" as const,
  };
  const handlers = { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture };
  const bind = { ref: setRef, style, ...handlers };

  return { bind, ref: setRef, style, handlers };
}
