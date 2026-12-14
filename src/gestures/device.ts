export type DeviceTier = "high" | "mid" | "low";

let tier: DeviceTier = "high";
let hz = 60;
let measured = false;

export function deviceTier(): DeviceTier {
  return tier;
}

export function refreshRate(): number {
  return hz;
}

function bucket(rate: number): 60 | 90 | 120 {
  if (rate >= 100) return 120;
  if (rate >= 80) return 90;
  return 60;
}

function hardwareTier(): DeviceTier {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    hardwareConcurrency?: number;
  };
  const mem = nav.deviceMemory ?? 4;
  const cores = nav.hardwareConcurrency ?? 4;
  if (mem <= 2 || cores <= 2) return "low";
  if (mem <= 4 || cores <= 4) return "mid";
  return "high";
}

function measure(root: HTMLElement) {
  let frames = 0;
  let start = 0;
  const step = (now: number) => {
    if (!start) start = now;
    frames += 1;
    if (frames < 12) {
      requestAnimationFrame(step);
      return;
    }
    const elapsed = now - start;
    const rate = elapsed > 0 ? ((frames - 1) * 1000) / elapsed : 60;
    hz = bucket(rate);
    const idleStruggle = rate < 50;
    tier = idleStruggle ? "low" : hardwareTier();
    root.dataset["uiHz"] = String(hz);
    root.dataset["uiTier"] = tier;
  };
  requestAnimationFrame(step);
}

/** Sample display refresh rate once at startup and write `data-ui-hz` / `data-ui-tier` on `<html>`. */
export function installDeviceTier(): void {
  if (measured || typeof document === "undefined") return;
  measured = true;
  const root = document.documentElement;
  root.dataset["uiHz"] = "60";
  root.dataset["uiTier"] = hardwareTier();
  measure(root);
}

export function isTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(pointer: coarse)")?.matches ?? "ontouchstart" in window;
}

export function setBlurDisabled(disabled: boolean): void {
  if (typeof document === "undefined") return;
  if (disabled) document.documentElement.dataset["noblur"] = "on";
  else delete document.documentElement.dataset["noblur"];
}

export function readBlurDisabled(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset["noblur"] === "on";
}

export function setPerformanceMode(enabled: boolean): void {
  if (typeof document === "undefined") return;
  if (enabled) document.documentElement.dataset["perfMode"] = "on";
  else delete document.documentElement.dataset["perfMode"];
}

export function readPerformanceMode(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset["perfMode"] === "on";
}
