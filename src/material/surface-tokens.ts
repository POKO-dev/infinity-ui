/**
 * Surface material tokens.
 *
 * Infinity UI uses CSS backdrop filtering plus luminance-calibrated translucency
 * and subtle top hairline contrast driven by custom properties on :root.
 */

export type SurfaceVariant = "bar" | "sheet" | "card" | "pill" | "lens";

export const SURFACE_VARIANTS: Record<SurfaceVariant, { radius: number }> = {
  bar: { radius: 20 },
  sheet: { radius: 28 },
  card: { radius: 20 },
  pill: { radius: 999 },
  lens: { radius: 999 },
};

export const SURFACE_CLARITY_KEY = "infinity:surface-clarity";
export const SURFACE_CLARITY_EVENT = "infinity:surface-clarity";

export function readSurfaceClarity(): number {
  if (typeof window === "undefined") return 1;
  try {
    const raw = window.localStorage.getItem(SURFACE_CLARITY_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) return Math.min(1, Math.max(0, parsed));
    }
  } catch {
    /* storage unavailable */
  }
  return 1;
}

export function applySurfaceClarity(value: number) {
  if (typeof document === "undefined") return;
  const clamped = Math.min(1, Math.max(0, value));
  const root = document.documentElement;
  root.style.setProperty("--inf-clarity", clamped.toFixed(3));
  root.style.setProperty("--inf-blur-scale", (0.72 + clamped * 0.28).toFixed(3));
  root.style.setProperty("--inf-edge-alpha", (0.06 + clamped * 0.08).toFixed(3));
}

export function setSurfaceClarity(value: number) {
  const clamped = Math.min(1, Math.max(0, value));
  try {
    window.localStorage.setItem(SURFACE_CLARITY_KEY, clamped.toFixed(3));
  } catch {
    /* storage unavailable */
  }
  applySurfaceClarity(clamped);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SURFACE_CLARITY_EVENT, { detail: clamped }));
  }
}
