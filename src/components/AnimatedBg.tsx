import React from "react";

export type AnimatedBgMode = "none" | "shift" | "aurora" | "pulse" | "shimmer";

export type AnimatedBgProps = {
  colorA?: string | null;
  colorB?: string | null;
  animation?: AnimatedBgMode | (string & {}) | null;
  /** Seconds per cycle (clamped 2..60). */
  speed?: number | null;
  className?: string;
  opacity?: number;
  rounded?: boolean;
};

/**
 * GPU-composited animated gradient/sheen background layer.
 * Mount inside a `relative overflow-hidden` parent and keep content in a sibling `relative z-[1]`.
 */
export function AnimatedBg({
  colorA,
  colorB,
  animation = "shift",
  speed = 12,
  className = "",
  opacity = 0.5,
  rounded = true,
}: AnimatedBgProps) {
  const a = colorA || null;
  if (!a || !animation || animation === "none") return null;
  const b = colorB || a;
  const dur = Math.max(2, Math.min(60, speed ?? 12));

  let layerStyle: React.CSSProperties = {};
  if (animation === "shift") {
    layerStyle = {
      backgroundImage: `linear-gradient(135deg, ${a}, ${b}, ${a})`,
      backgroundSize: "300% 300%",
    };
  } else if (animation === "aurora") {
    layerStyle = {
      backgroundImage: `radial-gradient(50% 60% at 30% 30%, color-mix(in oklab, ${a} 82%, transparent), transparent 65%), radial-gradient(50% 60% at 70% 70%, color-mix(in oklab, ${b} 82%, transparent), transparent 65%)`,
    };
  } else if (animation === "pulse") {
    layerStyle = {
      backgroundImage: `radial-gradient(circle at 50% 50%, ${a}, ${b} 72%, transparent 100%)`,
    };
  } else {
    layerStyle = {
      backgroundImage: `linear-gradient(135deg, ${a}, ${b})`,
    };
  }

  return (
    <div
      className={`anim-bg anim-bg-${animation} ${rounded ? "rounded-[inherit]" : ""} ${className}`}
      style={{ opacity, ["--anim-dur" as string]: `${dur}s` }}
      aria-hidden
    >
      <div className="anim-bg-layer" style={layerStyle} />
    </div>
  );
}
