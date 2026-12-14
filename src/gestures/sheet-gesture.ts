import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeFrame } from "../motion/frame";
import { motionLevel } from "../motion/tokens";

const INTERACTIVE =
  "button, a, input, textarea, select, label, [role=button], [role=slider], [role=tab], [role=switch], [contenteditable=true], [data-sheet-no-drag]";

/** Direct-manipulation drag controller for bottom and modal sheets without per-frame React renders. */
export function useSheetGesture(open: boolean, onDismiss: () => void) {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;
  const surfaceRef = useCallback((node: HTMLDivElement | null) => setElement(node), []);

  useEffect(() => {
    if (!element || !open) return;
    let stopFrame: (() => void) | undefined;
    let offset = 0;
    let dirty = false;
    let pointerId: number | null = null;
    let touchId: number | null = null;
    let suppressNextClickUntil = 0;
    let session: {
      x: number;
      y: number;
      lastY: number;
      lastAt: number;
      velocity: number;
      active: boolean;
      rejected: boolean;
      maxDy: number;
      target: HTMLElement;
    } | null = null;

    const paint = () => {
      element.style.setProperty("--inf-sheet-offset", `${offset}px`);
      overlayRef.current?.style.setProperty(
        "--inf-sheet-scrim",
        `${Math.max(0, 1 - offset / Math.max(1, element.clientHeight))}`,
      );
      if (overlayRef.current && element.dataset["sheetGesture"]) {
        overlayRef.current.dataset["sheetTracking"] = "";
      }
      dirty = false;
    };

    const stop = () => {
      stopFrame?.();
      stopFrame = undefined;
    };

    const clear = () => {
      stop();
      offset = 0;
      paint();
      delete element.dataset["sheetGesture"];
    };

    clear();
    delete element.dataset["sheetArrived"];
    if (overlayRef.current) delete overlayRef.current.dataset["sheetTracking"];

    const begin = (x: number, y: number, target: EventTarget | null) => {
      if (!(target instanceof HTMLElement) || target.closest(INTERACTIVE)) return false;
      if (target.closest("[data-infinity-sheet]") !== element) return false;
      stop();
      session = {
        x,
        y: y - offset,
        lastY: y,
        lastAt: performance.now(),
        velocity: 0,
        active: offset > 4,
        rejected: false,
        maxDy: 0,
        target,
      };
      if (session.active) {
        element.dataset["sheetArrived"] = "";
        element.dataset["sheetGesture"] = "dragging";
      }
      return true;
    };

    const canPull = (target: HTMLElement) => {
      let node: HTMLElement | null = target;
      while (node && node !== element) {
        if (
          node.scrollHeight > node.clientHeight + 1 &&
          /auto|scroll/.test(getComputedStyle(node).overflowY) &&
          node.scrollTop > 0
        ) {
          return false;
        }
        node = node.parentElement;
      }
      return true;
    };

    const move = (x: number, y: number, prevent: () => void) => {
      if (!session || session.rejected) return;
      const now = performance.now();
      const dx = x - session.x;
      const dy = y - session.y;

      if (!session.active) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          session.rejected = true;
          return;
        }
        if (!canPull(session.target) || dy < 0) {
          session.x = x;
          session.y = y;
          session.lastY = y;
          session.lastAt = now;
          return;
        }
        if (dy < 8) return;
        session.active = true;
        element.dataset["sheetArrived"] = "";
        element.dataset["sheetGesture"] = "dragging";
        stopFrame = subscribeFrame(() => {
          if (dirty) paint();
        }, "essential");
      }

      prevent();
      const dt = Math.max(1, now - session.lastAt);
      session.velocity =
        dt > 100 ? 0 : session.velocity * 0.35 + ((y - session.lastY) / dt) * 0.65;
      session.lastY = y;
      session.lastAt = now;
      session.maxDy = Math.max(session.maxDy, Math.abs(dy));
      offset = Math.max(0, dy);
      dirty = true;
      if (!stopFrame) {
        stopFrame = subscribeFrame(() => {
          if (dirty) paint();
        }, "essential");
      }
    };

    const finish = (cancelled: boolean) => {
      const current = session;
      session = null;
      stop();
      if (!current?.active) {
        if (offset === 0) clear();
        return;
      }
      if (current.maxDy > 14) {
        suppressNextClickUntil = performance.now() + 120;
      }
      paint();
      const velocity = performance.now() - current.lastAt > 100 ? 0 : current.velocity;
      const threshold = Math.min(180, Math.max(90, element.clientHeight * 0.25));
      if (!cancelled && (offset > threshold || (offset > 28 && velocity > 0.65))) {
        element.dataset["sheetGesture"] = "closing";
        dismissRef.current();
        return;
      }
      if (motionLevel() === "none" || motionLevel() === "reduced") {
        clear();
        return;
      }
      element.dataset["sheetGesture"] = "settling";
      let speed = Math.min(800, Math.max(-800, velocity * 1000));
      let elapsed = 0;
      stopFrame = subscribeFrame(({ delta }) => {
        const steps = Math.max(1, Math.ceil(delta / 8));
        const dt = delta / steps / 1000;
        for (let i = 0; i < steps; i += 1) {
          speed += (-420 * offset - 41 * speed) * dt;
          offset = Math.max(0, offset + speed * dt);
        }
        elapsed += delta;
        paint();
        if ((offset < 0.25 && Math.abs(speed) < 8) || elapsed > 600) clear();
      }, "essential");
    };

    const touchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        finish(true);
        touchId = null;
        return;
      }
      const touch = event.changedTouches[0];
      if (touch && begin(touch.clientX, touch.clientY, event.target)) {
        touchId = touch.identifier;
      }
    };

    const touchMove = (event: TouchEvent) => {
      const touch = Array.from(event.touches).find((entry) => entry.identifier === touchId);
      if (touch) {
        move(touch.clientX, touch.clientY, () => {
          if (event.cancelable) event.preventDefault();
        });
      }
    };

    const touchEnd = (event: TouchEvent) => {
      if (!Array.from(event.changedTouches).some((entry) => entry.identifier === touchId)) return;
      touchId = null;
      finish(event.type === "touchcancel");
    };

    const pointerDown = (event: PointerEvent) => {
      if (event.pointerType === "touch" || event.button !== 0) return;
      if (begin(event.clientX, event.clientY, event.target)) {
        pointerId = event.pointerId;
        element.setPointerCapture(event.pointerId);
      }
    };

    const pointerMove = (event: PointerEvent) => {
      if (event.pointerId === pointerId) {
        move(event.clientX, event.clientY, () => event.preventDefault());
      }
    };

    const pointerEnd = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      finish(event.type !== "pointerup");
      if (element.hasPointerCapture(event.pointerId)) {
        element.releasePointerCapture(event.pointerId);
      }
    };

    const suppressDragClick = (event: MouseEvent) => {
      if (element.dataset["sheetGesture"] === "dragging" || performance.now() < suppressNextClickUntil) {
        suppressNextClickUntil = 0;
        event.preventDefault();
        event.stopPropagation();
      }
    };

    element.addEventListener("touchstart", touchStart, { passive: true });
    element.addEventListener("touchmove", touchMove, { passive: false });
    element.addEventListener("touchend", touchEnd);
    element.addEventListener("touchcancel", touchEnd);
    element.addEventListener("pointerdown", pointerDown);
    element.addEventListener("pointermove", pointerMove);
    element.addEventListener("pointerup", pointerEnd);
    element.addEventListener("pointercancel", pointerEnd);
    element.addEventListener("lostpointercapture", pointerEnd);
    element.addEventListener("click", suppressDragClick, true);

    return () => {
      stop();
      element.removeEventListener("touchstart", touchStart);
      element.removeEventListener("touchmove", touchMove);
      element.removeEventListener("touchend", touchEnd);
      element.removeEventListener("touchcancel", touchEnd);
      element.removeEventListener("pointerdown", pointerDown);
      element.removeEventListener("pointermove", pointerMove);
      element.removeEventListener("pointerup", pointerEnd);
      element.removeEventListener("pointercancel", pointerEnd);
      element.removeEventListener("lostpointercapture", pointerEnd);
      element.removeEventListener("click", suppressDragClick, true);
    };
  }, [element, open]);

  return { surfaceRef, overlayRef };
}
