import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ImgHTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "../utils";
import { motionLevel } from "./tokens";
import { useElementVisible } from "./visibility";

export { useAnimatedNumber } from "./animated-number";
export { useElementVisible } from "./visibility";

type MotionGroupContextValue = {
  visible: boolean;
  interactive: boolean;
};

const MotionGroupContext = createContext<MotionGroupContextValue>({
  visible: true,
  interactive: true,
});

export function MotionGroup({
  children,
  className,
  as: Tag = "div",
  interactive = true,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "ul";
  /** Enables a subtle pointer spotlight on fine-pointer devices. */
  interactive?: boolean;
} & HTMLAttributes<HTMLElement>) {
  const { ref, visible } = useElementVisible<HTMLElement>("80px");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <MotionGroupContext.Provider value={{ visible: mounted && visible, interactive }}>
      <Tag
        ref={ref as any}
        className={cn("inf-motion-group", mounted && visible && "is-in-view", className)}
        {...rest}
      >
        {children}
      </Tag>
    </MotionGroupContext.Provider>
  );
}

export function MotionItem({
  children,
  index = 0,
  className,
  as: Tag = "div",
  style,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  ...rest
}: {
  children: ReactNode;
  index?: number;
  className?: string;
  as?: "div" | "li" | "span";
} & HTMLAttributes<HTMLElement>) {
  const { visible, interactive } = useContext(MotionGroupContext);
  const itemRef = useRef<HTMLElement | null>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const reduced = typeof window !== "undefined" && motionLevel() !== "full";

  const handlePointerEnter = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      onPointerEnter?.(event);
      if (!interactive || reduced || event.pointerType === "touch") return;
      rectRef.current = event.currentTarget.getBoundingClientRect();
      event.currentTarget.dataset.spotlight = "on";
    },
    [interactive, onPointerEnter, reduced],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      onPointerMove?.(event);
      const rect = rectRef.current;
      if (!rect || !interactive || reduced) return;
      const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
      event.currentTarget.style.setProperty("--inf-spot-x", `${Math.round(x)}px`);
      event.currentTarget.style.setProperty("--inf-spot-y", `${Math.round(y)}px`);
      event.currentTarget.style.setProperty("--inf-spot-opacity", "1");
    },
    [interactive, onPointerMove, reduced],
  );

  const handlePointerLeave = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      onPointerLeave?.(event);
      rectRef.current = null;
      event.currentTarget.style.setProperty("--inf-spot-opacity", "0");
      delete event.currentTarget.dataset.spotlight;
    },
    [onPointerLeave],
  );

  return (
    <Tag
      ref={itemRef as any}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn("inf-motion-item", (visible || reduced) && "is-in-view", className)}
      style={
        {
          "--inf-stagger-index": Math.min(index, 10),
          ...style,
        } as CSSProperties
      }
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function MotionImage({
  className,
  onLoad,
  style,
  ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(Boolean(ref.current?.complete && ref.current.naturalWidth));
  }, [props.src]);

  return (
    <img
      ref={ref}
      {...props}
      style={style}
      className={cn("inf-image-reveal", ready && "is-ready", className)}
      onLoad={(event) => {
        setReady(true);
        onLoad?.(event);
      }}
    />
  );
}
