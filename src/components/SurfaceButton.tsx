import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "../utils";

export type SurfaceButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children?: ReactNode;
  shape?: "pill" | "card";
  size?: "sm" | "md" | "lg";
  tone?: "surface" | "accent";
};

/** Tactile button using Infinity UI surface translucency or high-contrast accent fill. */
export const SurfaceButton = forwardRef<HTMLButtonElement, SurfaceButtonProps>(
  function SurfaceButton(
    { children, className, shape = "pill", size = "md", tone = "surface", type = "button", ...rest },
    ref,
  ) {
    const sizeClasses =
      size === "sm"
        ? "h-9 px-3.5 text-[13px]"
        : size === "lg"
          ? "h-12 px-6 text-[15px]"
          : "h-11 px-5 text-sm";

    return (
      <button
        ref={ref}
        type={type}
        {...rest}
        className={cn(
          "relative isolate inline-flex cursor-pointer items-center justify-center gap-2 overflow-hidden font-semibold tracking-tight",
          "inf-press inf-focus",
          "disabled:pointer-events-none disabled:opacity-45",
          shape === "pill" ? "rounded-full" : "rounded-[16px]",
          tone === "accent"
            ? "bg-primary text-primary-foreground"
            : "inf-surface text-foreground",
          sizeClasses,
          className,
        )}
      >
        <span className="relative z-[1] inline-flex items-center gap-2">{children}</span>
      </button>
    );
  },
);
