import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowLeft } from "lucide-react";
import { useSheetGesture } from "../gestures/sheet-gesture";
import { usePanelSnapshot } from "../motion/panel";
import { cn } from "../utils";

export type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  size?: "sm" | "md" | "lg" | "full";
  /** Full-viewport presentation mode with scroll-reactive top hairline and subtle backdrop scale. */
  immersive?: boolean;
  onBack?: () => void;
  backLabel?: string;
  scrollResetKey?: string;
};

/**
 * Swipe-to-dismiss modal surface capped to the dynamic viewport (`100dvh`),
 * with native scroll handoff, sticky footer, and contextual back navigation.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  header,
  footer,
  children,
  className,
  bodyClassName,
  size = "md",
  immersive = false,
  onBack,
  backLabel = "Back",
  scrollResetKey,
}: SheetProps) {
  const { surfaceRef, overlayRef } = useSheetGesture(open, () => onOpenChange(false));
  const bodyRef = React.useRef<HTMLDivElement | null>(null);
  const [scrolled, setScrolled] = React.useState(false);
  const content = usePanelSnapshot({ title, header, footer, children }, open);

  React.useEffect(() => {
    if (open && bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [open, scrollResetKey]);

  React.useEffect(() => {
    if (!open) {
      setScrolled(false);
      return;
    }
    if (!immersive || typeof document === "undefined") return;
    document.body.dataset["immersiveSheet"] = "open";
    return () => {
      delete document.body.dataset["immersiveSheet"];
    };
  }, [immersive, open]);

  const maxH = immersive
    ? "100dvh"
    : size === "full"
      ? "92dvh"
      : size === "lg"
        ? "88dvh"
        : size === "sm"
          ? "58dvh"
          : "78dvh";

  const backButtonClass =
    "size-8 shrink-0 inline-flex items-center justify-center rounded-full bg-foreground/[0.08] text-foreground hover:bg-foreground/[0.14] transition-colors inf-press inf-focus cursor-pointer";

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          ref={overlayRef}
          className="inf-sheet-overlay fixed inset-0 z-50 bg-black/55 backdrop-blur-md"
        />
        <DialogPrimitive.Content
          ref={surfaceRef}
          data-infinity-sheet=""
          aria-describedby={undefined}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 mx-auto flex w-full flex-col",
            "inf-surface-sheet overflow-hidden border-t border-[var(--inf-border-strong)]",
            immersive
              ? `max-w-none rounded-none h-[100dvh] inf-sheet-immersive ${scrolled ? "is-scrolled" : ""}`
              : "max-w-lg rounded-t-[28px]",
            "inf-sheet-motion",
            className,
          )}
          style={{ maxHeight: maxH }}
        >
          <DialogPrimitive.Title className="sr-only">{content.title}</DialogPrimitive.Title>

          <div
            className={cn(
              "relative shrink-0",
              immersive ? "pt-[max(0.5rem,env(safe-area-inset-top))]" : "pt-2.5",
            )}
          >
            <div aria-hidden className="touch-none pb-1.5">
              <div className="inf-sheet-handle mx-auto h-1.5 w-11 rounded-full bg-foreground/22" />
            </div>

            {content.header ? (
              <div className="flex items-start gap-2.5 px-4 pb-2 pt-1">
                {onBack ? (
                  <button
                    type="button"
                    aria-label={backLabel}
                    onClick={onBack}
                    className={cn(backButtonClass, "mt-0.5")}
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                ) : (
                  <DialogPrimitive.Close asChild>
                    <button type="button" aria-label={backLabel} className={cn(backButtonClass, "mt-0.5")}>
                      <ArrowLeft className="size-4" />
                    </button>
                  </DialogPrimitive.Close>
                )}
                <div className="min-w-0 flex-1">{content.header}</div>
              </div>
            ) : (
              <div className="flex items-center justify-between px-4 pb-2 pt-0.5">
                {onBack ? (
                  <button type="button" aria-label={backLabel} onClick={onBack} className={backButtonClass}>
                    <ArrowLeft className="size-4" />
                  </button>
                ) : (
                  <DialogPrimitive.Close asChild>
                    <button type="button" aria-label={backLabel} className={backButtonClass}>
                      <ArrowLeft className="size-4" />
                    </button>
                  </DialogPrimitive.Close>
                )}
                {content.title ? (
                  <span className="truncate text-sm font-semibold tracking-tight text-foreground">
                    {content.title}
                  </span>
                ) : null}
                <div className="size-8 shrink-0" />
              </div>
            )}
          </div>

          <div
            ref={bodyRef}
            onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 10)}
            className={cn(
              "relative min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y px-4 pb-5",
              bodyClassName,
            )}
          >
            {content.children}
          </div>

          {content.footer ? (
            <div className="relative shrink-0 border-t border-[var(--inf-border)] px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
              {content.footer}
            </div>
          ) : (
            <div className="h-[env(safe-area-inset-bottom)]" />
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
