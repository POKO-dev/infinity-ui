import type { CSSProperties, ElementType, ReactNode } from "react";
import { SURFACE_VARIANTS, type SurfaceVariant } from "../material/surface-tokens";
import { cn } from "../utils";

const VARIANT_CLASSES: Record<SurfaceVariant, string> = {
  bar: "inf-surface-bar rounded-[20px]",
  sheet: "inf-surface-sheet rounded-t-[28px]",
  card: "inf-surface rounded-[20px]",
  pill: "inf-surface-bar rounded-full",
  lens: "inf-surface rounded-full",
};

export type SurfaceProps = {
  variant?: SurfaceVariant;
  as?: ElementType;
  radius?: number;
  className?: string;
  children?: ReactNode;
} & Record<string, unknown>;

/**
 * Primary translucent container primitive with calibrated backdrop blur,
 * border hairline, and consistent luminance across cards, bars, pills, and sheets.
 */
export function Surface({
  variant = "card",
  as,
  radius,
  className,
  children,
  ...rest
}: SurfaceProps) {
  const Tag = (as ?? "div") as ElementType;
  const resolvedRadius = radius ?? SURFACE_VARIANTS[variant].radius;
  const style = rest["style"] as CSSProperties | undefined;

  return (
    <Tag
      className={cn("inf-surface-root relative isolate overflow-hidden", VARIANT_CLASSES[variant], className)}
      {...rest}
      style={{
        borderRadius: resolvedRadius >= 999 ? 9999 : resolvedRadius,
        ...style,
      }}
    >
      {children}
    </Tag>
  );
}
