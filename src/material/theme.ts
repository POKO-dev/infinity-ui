import { useEffect, useState } from "react";

export const THEME_EVENT = "infinity:theme";

export type RgbTuple = [number, number, number];

export type ThemeTokens = {
  primary: string;
  accent: string;
  glow: string;
  background: string;
  foreground: string;
  onPrimary: string;
  onAccent: string;
};

const FALLBACK: ThemeTokens = {
  primary: "#3b82f6",
  accent: "#3b82f6",
  glow: "#3b82f6",
  background: "#0e0f12",
  foreground: "#f4f4f6",
  onPrimary: "#ffffff",
  onAccent: "#ffffff",
};

export function parseHexRgb(hex: string, fallback: RgbTuple = [59, 130, 246]): RgbTuple {
  let raw = String(hex ?? "").replace("#", "").trim();
  if (raw.length === 3) raw = raw.split("").map((c) => c + c).join("");
  if (raw.length !== 6 || /[^0-9a-fA-F]/.test(raw)) return fallback;
  return [
    parseInt(raw.slice(0, 2), 16),
    parseInt(raw.slice(2, 4), 16),
    parseInt(raw.slice(4, 6), 16),
  ];
}

export function rgbToHex([r, g, b]: RgbTuple): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

export function relativeLuminance(hexOrRgb: string | RgbTuple): number {
  const [r8, g8, b8] = typeof hexOrRgb === "string" ? parseHexRgb(hexOrRgb) : hexOrRgb;
  const [r, g, b] = [r8 / 255, g8 / 255, b8 / 255].map((v) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrastRatio(colorA: string | RgbTuple, colorB: string | RgbTuple): number {
  const lumA = relativeLuminance(colorA);
  const lumB = relativeLuminance(colorB);
  const brightest = Math.max(lumA, lumB);
  const darkest = Math.min(lumA, lumB);
  return (brightest + 0.05) / (darkest + 0.05);
}

/** Pick dark or light ink targeting high WCAG readability against a hex fill. */
export function readableOn(bgHex: string, lightInk = "#ffffff", darkInk = "#111318"): string {
  if (!bgHex || !bgHex.startsWith("#")) return lightInk;
  const lum = relativeLuminance(bgHex);
  return lum > 0.42 ? darkInk : lightInk;
}

function readVar(name: string): string {
  if (typeof document === "undefined") return "";
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function readThemeTokens(): ThemeTokens {
  const primary = readVar("--primary") || FALLBACK.primary;
  const accent = readVar("--accent") || primary;
  const glow = readVar("--inf-glow") || accent;
  const background = readVar("--background") || FALLBACK.background;
  const foreground = readVar("--foreground") || FALLBACK.foreground;
  return {
    primary,
    accent,
    glow,
    background,
    foreground,
    onPrimary: readVar("--primary-foreground") || readableOn(primary),
    onAccent: readVar("--accent-foreground") || readableOn(accent),
  };
}

/** Apply CSS custom property overrides onto `:root` and notify `useThemeTokens()` listeners. */
export function applyTheme(
  tokens: Partial<
    Pick<ThemeTokens, "primary" | "accent" | "glow" | "background" | "foreground"> & {
      surface1?: string;
      mutedForeground?: string;
    }
  >,
) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (tokens.primary) {
    root.style.setProperty("--primary", tokens.primary);
    root.style.setProperty("--primary-foreground", readableOn(tokens.primary));
  }
  if (tokens.accent) {
    root.style.setProperty("--accent", tokens.accent);
    root.style.setProperty("--accent-foreground", readableOn(tokens.accent));
  }
  if (tokens.glow) root.style.setProperty("--inf-glow", tokens.glow);
  if (tokens.background) root.style.setProperty("--background", tokens.background);
  if (tokens.foreground) root.style.setProperty("--foreground", tokens.foreground);
  if (tokens.surface1) root.style.setProperty("--surface-1", tokens.surface1);
  if (tokens.mutedForeground) root.style.setProperty("--muted-foreground", tokens.mutedForeground);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(THEME_EVENT));
}

export function useThemeTokens(): ThemeTokens {
  const [tokens, setTokens] = useState<ThemeTokens>(FALLBACK);

  useEffect(() => {
    const sync = () => setTokens(readThemeTokens());
    sync();
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  return tokens;
}
