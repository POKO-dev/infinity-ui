import { useEffect, useRef, useState } from "react";
import { useVisualFrame } from "./frame";
import { DURATION, motionLevel } from "./tokens";

/** Critically-damped spring interpolation driven by the visibility-aware frame scheduler. */
export function useAnimatedNumber(
  value: number,
  duration: number = DURATION.slow,
): number {
  const displayed = useRef(value);
  const velocity = useRef(0);
  const target = useRef(value);
  const lastTime = useRef(0);
  const [output, setOutput] = useState(value);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    target.current = value;
    if (motionLevel() !== "full") {
      displayed.current = value;
      velocity.current = 0;
      setOutput(value);
      setAnimating(false);
    } else if (
      Math.abs(displayed.current - value) > 0.001 ||
      Math.abs(velocity.current) > 0.001
    ) {
      lastTime.current = performance.now();
      setAnimating(true);
    }
  }, [value]);

  useVisualFrame(
    ({ now }) => {
      if (motionLevel() !== "full") {
        displayed.current = target.current;
        velocity.current = 0;
        setOutput(target.current);
        setAnimating(false);
        return;
      }

      const dt = Math.min(0.064, Math.max(0.001, (now - lastTime.current) / 1000));
      lastTime.current = now;
      const durationSec = Math.max(0.15, duration / 1000);
      const omega = 6.2 / durationSec;
      const damping = 0.94;
      const displacement = displayed.current - target.current;
      const acceleration =
        -omega * omega * displacement - 2 * damping * omega * velocity.current;

      velocity.current += acceleration * dt;
      displayed.current += velocity.current * dt;

      if (
        Math.abs(target.current - displayed.current) < 0.005 &&
        Math.abs(velocity.current) < 0.01
      ) {
        displayed.current = target.current;
        velocity.current = 0;
        setOutput(target.current);
        setAnimating(false);
      } else {
        setOutput(displayed.current);
      }
    },
    "essential",
    animating,
  );

  return output;
}
