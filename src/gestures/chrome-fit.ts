import { useEffect, useMemo, useRef, useState } from "react";

export type HeaderDensity = "roomy" | "tight" | "compact";

export type HeaderFitOptions = {
  /** Reserved horizontal width (px) for action buttons alongside the primary block. */
  actionsWidth: number;
  /** Minimum width (px) required to display the full primary label. */
  labelMinWidth?: number;
  /** Minimum width (px) required for an optional secondary chip. */
  secondaryChipWidth?: number;
  /** Core width (px) reserved for avatar/icon + primary indicator that never collapses. */
  coreWidth?: number;
};

export type HeaderFit = {
  ref: React.RefObject<HTMLDivElement | null>;
  width: number;
  density: HeaderDensity;
  primaryWidth: number;
  showPrimaryLabel: boolean;
  showSecondaryChip: boolean;
};

/**
 * ResizeObserver-driven responsive header density calculator.
 * Measures available container width once per resize instead of per scroll frame.
 */
export function useChromeFit({
  actionsWidth,
  labelMinWidth = 96,
  secondaryChipWidth = 92,
  coreWidth = 84,
}: HeaderFitOptions): HeaderFit {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width ?? 0;
      setWidth((prev) => (Math.abs(prev - next) < 2 ? prev : next));
    });
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  return useMemo(() => {
    const primaryWidth = width > 0 ? Math.max(0, width - actionsWidth) : 0;
    const avail = width === 0 ? Number.POSITIVE_INFINITY : primaryWidth;

    const showSecondaryChip = avail >= coreWidth + labelMinWidth + secondaryChipWidth;
    const showPrimaryLabel = avail >= coreWidth + labelMinWidth;

    const density: HeaderDensity = !showPrimaryLabel
      ? "compact"
      : showSecondaryChip
        ? "roomy"
        : "tight";

    return {
      ref,
      width,
      density,
      primaryWidth,
      showPrimaryLabel,
      showSecondaryChip,
    };
  }, [width, actionsWidth, coreWidth, labelMinWidth, secondaryChipWidth]);
}
