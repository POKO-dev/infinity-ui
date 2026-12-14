import { useEffect, useState } from "react";
import { deviceTier, refreshRate } from "./device";

/**
 * Scroll-reactive floating chrome signal scoped to `[data-chrome-scope]` elements.
 *
 * Writes `--inf-chrome-t` (`0` expanded -> `1` compact) smoothly via exponential smoothing,
 * while toggling `data-chrome="full" | "compact"` on `<html>` with hysteresis so geometry changes
 * settle in a single CSS transition instead of triggering per-frame layout passes.
 */

const RANGE = 72;
const THRESHOLD = 20;
const STEP = 1 / 64;

function tauFor(): number {
  if (deviceTier() === "low") return 0.04;
  return refreshRate() >= 100 ? 0.045 : 0.055;
}

let users = 0;
let locks = 0;
let teardown: (() => void) | null = null;
let current = 0;
let target = 0;
let raf = 0;
let lastFrame = 0;
let lastApplied = -1;
const subscribers = new Set<(compact: boolean) => void>();
let compactState = false;
let pending = false;
let tau = 0.055;
let scopes: HTMLElement[] = [];

function refreshScopes() {
  const next = Array.from(document.querySelectorAll<HTMLElement>("[data-chrome-scope]"));
  if (next.length !== scopes.length) lastApplied = -1;
  scopes = next;
}

function clearScope(el: HTMLElement) {
  el.style.removeProperty("--inf-chrome-t");
}

function apply(v: number) {
  const q = v <= 0 ? 0 : v >= 1 ? 1 : Math.round(v / STEP) * STEP;
  if (q === lastApplied) return;
  lastApplied = q;

  const t = q.toFixed(4);
  for (let i = 0; i < scopes.length; i += 1) {
    scopes[i]!.style.setProperty("--inf-chrome-t", t);
  }

  const next = compactState ? q > 0.42 : q > 0.72;
  if (next !== compactState) {
    compactState = next;
    document.documentElement.dataset["chrome"] = next ? "compact" : "full";
    subscribers.forEach((fn) => fn(next));
  }
}

function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  delete document.documentElement.dataset["chromeAnim"];
}

function settle() {
  current = target;
  apply(current);
  stop();
}

let maxScroll = 0;
function measureMax() {
  maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

function readTarget(): number {
  const y = Math.min(maxScroll, Math.max(0, window.scrollY));
  const scrollable = maxScroll > THRESHOLD + 8;
  return locks > 0 || !scrollable ? 0 : Math.min(1, Math.max(0, (y - THRESHOLD) / RANGE));
}

function tick(now: number) {
  raf = 0;
  if (pending) {
    pending = false;
    target = readTarget();
  }
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;

  current += (target - current) * (1 - Math.exp(-dt / tau));
  if (Math.abs(target - current) < 0.001) {
    settle();
    return;
  }
  apply(current);
  raf = requestAnimationFrame(tick);
}

function schedule() {
  if (raf) return;
  lastFrame = performance.now();
  tau = tauFor();
  refreshScopes();
  document.documentElement.dataset["chromeAnim"] = "on";
  raf = requestAnimationFrame(tick);
}

function reduced(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function onScrollTick() {
  pending = true;
  if (raf) return;
  if (reduced()) {
    target = readTarget();
    refreshScopes();
    settle();
    pending = false;
    return;
  }
  schedule();
}

function recompute() {
  measureMax();
  target = readTarget();
  refreshScopes();
  if (current === target || reduced()) {
    settle();
    return;
  }
  schedule();
}

function resync() {
  stop();
  pending = false;
  measureMax();
  refreshScopes();
  current = readTarget();
  lastApplied = -1;
  apply(current);
  target = current;
}

function install(): () => void {
  current = 0;
  target = 0;
  lastApplied = -1;

  const onScroll = () => onScrollTick();
  const onResync = () => resync();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResync, { passive: true });
  window.addEventListener("orientationchange", onResync);
  window.addEventListener("pageshow", onResync);
  document.addEventListener("visibilitychange", onResync);

  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => {
      const before = maxScroll;
      measureMax();
      if (Math.abs(before - maxScroll) > 1 && !raf) onScrollTick();
    });
    ro.observe(document.documentElement);
  }
  resync();

  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResync);
    window.removeEventListener("orientationchange", onResync);
    window.removeEventListener("pageshow", onResync);
    document.removeEventListener("visibilitychange", onResync);
    ro?.disconnect();
    stop();
    current = 0;
    target = 0;
    pending = false;
    lastApplied = -1;
    compactState = false;
    scopes.forEach(clearScope);
    scopes = [];
    const root = document.documentElement;
    clearScope(root);
    delete root.dataset["chrome"];
    delete root.dataset["chromeAnim"];
  };
}

/** Subscribe a floating header/dock screen to the scroll compaction controller. Returns compact state. */
export function useScrollChrome(): boolean {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    users += 1;
    if (users === 1) teardown = install();
    subscribers.add(setCompact);
    setCompact(compactState);
    return () => {
      subscribers.delete(setCompact);
      users -= 1;
      if (users === 0 && teardown) {
        teardown();
        teardown = null;
      }
    };
  }, []);

  return compact;
}

/** Keep floating chrome expanded while true (e.g., when a sheet or drawer is open). */
export function useScrollChromeLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    locks += 1;
    if (typeof window !== "undefined") recompute();
    return () => {
      locks = Math.max(0, locks - 1);
      if (typeof window !== "undefined") recompute();
    };
  }, [locked]);
}
