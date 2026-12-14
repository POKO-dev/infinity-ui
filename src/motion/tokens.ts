import { useEffect, useState } from "react";

export const DURATION = {
  instant: 90,
  fast: 180,
  base: 280,
  slow: 360,
  celebrate: 540,
  travel: 380,
  stagger: 20,
} as const;

export type MotionRole = keyof typeof DURATION;

export const EASE = {
  standard: "cubic-bezier(0.22, 1, 0.36, 1)",
  exit: "cubic-bezier(0.4, 0, 1, 1)",
  spring: "cubic-bezier(0.32, 1.18, 0.56, 1)",
  physical: "cubic-bezier(0.16, 1, 0.3, 1)",
} as const;

export type EaseRole = keyof typeof EASE;

export function transition(
  properties: string | string[],
  role: MotionRole = "base",
  ease: EaseRole = "standard",
): { transition: string } {
  const props = Array.isArray(properties) ? properties : [properties];
  return {
    transition: props
      .map((p) => `${p} ${DURATION[role]}ms ${EASE[ease]}`)
      .join(", "),
  };
}

export function ms(role: MotionRole): number {
  return DURATION[role];
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

export function hapticTick(kind: "light" | "medium" | "heavy" = "light"): void {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  try {
    navigator.vibrate(kind === "heavy" ? 16 : kind === "medium" ? 10 : 5);
  } catch {
    /* ignore vibration restrictions */
  }
}

export function motionLevel(): "full" | "reduced" | "none" {
  if (typeof document === "undefined") return "full";
  const root = document.documentElement;
  if (root.dataset["noanim"] === "on" || prefersReducedMotion()) return "none";
  if (root.dataset["perfMode"] === "on" || root.dataset["uiTier"] === "low") return "reduced";
  return "full";
}

export function safeMs(role: MotionRole): number {
  return motionLevel() === "none" ? 0 : DURATION[role];
}

export const UI_CLASS = {
  press: "inf-press",
  focus: "inf-focus",
  enter: "inf-enter",
  enterSoft: "inf-enter-soft",
  screen: "inf-screen-enter",
  hero: "inf-hero-enter",
  navigate: "inf-tab-pop",
  disabled: "inf-disabled",
} as const;

export const TAPPABLE = `${UI_CLASS.press} ${UI_CLASS.focus}`;
