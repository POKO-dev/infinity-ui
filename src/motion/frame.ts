import { useEffect, useRef } from "react";
import { deviceTier, refreshRate } from "../gestures/device";

export type FrameQuality = "full" | "balanced" | "essential";
export type FramePriority = "essential" | "decorative";
export type FrameInfo = {
  now: number;
  delta: number;
  elapsed: number;
  quality: FrameQuality;
  refreshRate: number;
};

type Subscriber = { callback: (frame: FrameInfo) => void; priority: FramePriority };

const subscribers = new Set<Subscriber>();
const qualityListeners = new Set<() => void>();
let raf = 0;
let startedAt = 0;
let previous = 0;
let pressure = 0;
let recovery = 0;
let quality: FrameQuality = "full";
let decorativeFlip = false;
let reducedMotion: MediaQueryList | undefined;

function requestedQuality(): FrameQuality {
  if (typeof document === "undefined") return "full";
  const root = document.documentElement;
  reducedMotion ??= window.matchMedia?.("(prefers-reduced-motion: reduce)");
  if (
    root.dataset["perfMode"] === "on" ||
    root.dataset["noanim"] === "on" ||
    root.dataset["uiTier"] === "low" ||
    reducedMotion?.matches
  ) {
    return "essential";
  }
  return deviceTier() === "mid" ? "balanced" : "full";
}

function setQuality(next: FrameQuality) {
  if (next === quality) return;
  quality = next;
  if (typeof document !== "undefined") document.documentElement.dataset["uiMotion"] = next;
  qualityListeners.forEach((listener) => listener());
}

function loop(now: number) {
  raf = 0;
  if (!subscribers.size) return;
  if (document.visibilityState !== "visible") {
    previous = 0;
    return;
  }
  if (!startedAt) startedAt = now;
  const delta = previous ? Math.min(50, now - previous) : 1000 / refreshRate();
  previous = now;

  const expected = 1000 / Math.max(60, refreshRate());
  if (delta > expected * 1.85) {
    pressure += 1;
    recovery = 0;
  } else {
    recovery += 1;
    pressure = Math.max(0, pressure - 0.2);
  }

  const base = requestedQuality();
  if (base === "essential") setQuality("essential");
  else if (pressure >= 8) setQuality("balanced");
  else if (quality === "balanced" && recovery > Math.max(120, refreshRate() * 2)) setQuality(base);
  else if (quality !== "balanced") setQuality(base);

  decorativeFlip = !decorativeFlip;
  const frame: FrameInfo = {
    now,
    delta,
    elapsed: now - startedAt,
    quality,
    refreshRate: refreshRate(),
  };

  subscribers.forEach(({ callback, priority }) => {
    if (priority === "decorative" && quality === "essential") return;
    if (priority === "decorative" && quality === "balanced" && decorativeFlip) return;
    try {
      callback(frame);
    } catch {
      /* broken subscriber should not halt the scheduler */
    }
  });

  if (subscribers.size && !raf) raf = requestAnimationFrame(loop);
}

function start() {
  if (raf || typeof window === "undefined" || document.visibilityState !== "visible") return;
  previous = 0;
  startedAt = 0;
  setQuality(requestedQuality());
  raf = requestAnimationFrame(loop);
}

function syncVisibility() {
  if (document.visibilityState !== "visible") {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    previous = 0;
    startedAt = 0;
    return;
  }
  if (subscribers.size && !raf) {
    previous = 0;
    raf = requestAnimationFrame(loop);
  }
}

export function subscribeFrame(
  callback: (frame: FrameInfo) => void,
  priority: FramePriority = "essential",
): () => void {
  const subscriber = { callback, priority };
  if (!subscribers.size && typeof document !== "undefined") {
    document.addEventListener("visibilitychange", syncVisibility);
  }
  subscribers.add(subscriber);
  start();
  return () => {
    subscribers.delete(subscriber);
    if (!subscribers.size && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", syncVisibility);
    }
    if (!subscribers.size && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

export function frameQuality(): FrameQuality {
  return quality;
}

export function subscribeFrameQuality(listener: () => void): () => void {
  qualityListeners.add(listener);
  return () => qualityListeners.delete(listener);
}

export function useVisualFrame(
  callback: (frame: FrameInfo) => void,
  priority: FramePriority = "essential",
  enabled = true,
) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  useEffect(() => {
    if (!enabled) return;
    return subscribeFrame((frame) => callbackRef.current(frame), priority);
  }, [enabled, priority]);
}
