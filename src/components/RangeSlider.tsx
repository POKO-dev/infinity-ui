import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "../utils";

export type RangeSliderProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  ariaLabel?: string;
  onCommit?: (value: number) => void;
  disabled?: boolean;
};

/** Continuous + commit slider built on Radix Slider with tactile thumb sizing. */
export function RangeSlider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  className,
  ariaLabel,
  onCommit,
  disabled = false,
}: RangeSliderProps) {
  const clamped = Math.min(max, Math.max(min, value));

  return (
    <SliderPrimitive.Root
      value={[clamped]}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onValueChange={([next]) => {
        if (next !== undefined) onChange(next);
      }}
      onValueCommit={([next]) => {
        if (next !== undefined) onCommit?.(next);
      }}
      aria-label={ariaLabel}
      className={cn(
        "relative flex h-11 w-full touch-none select-none items-center px-1",
        disabled && "opacity-45 pointer-events-none",
        className,
      )}
    >
      <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-foreground/15">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="block size-5 cursor-pointer rounded-full border border-[var(--inf-border-strong)] bg-background ring-2 ring-primary transition-transform hover:scale-110 active:scale-95 inf-focus" />
    </SliderPrimitive.Root>
  );
}
