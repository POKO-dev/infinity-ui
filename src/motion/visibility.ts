import { useCallback, useEffect, useRef, useState } from "react";

/** Observe element viewport visibility without owning a global scroll listener. */
export function useElementVisible<T extends Element>(margin = "120px") {
  const [node, setNode] = useState<T | null>(null);
  const [visible, setVisible] = useState(true);
  const [ratio, setRatio] = useState(1);
  const ref = useRef<T | null>(null);

  const callbackRef = useCallback((el: T | null) => {
    ref.current = el;
    setNode(el);
  }, []);

  useEffect(() => {
    const el = node ?? ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setVisible(entry.isIntersecting);
        setRatio(entry.intersectionRatio);
      },
      {
        rootMargin: margin,
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [node, margin]);

  const compatibleRef = Object.assign(callbackRef, { current: ref.current });
  return { ref: compatibleRef as unknown as React.MutableRefObject<T | null>, visible, ratio };
}
