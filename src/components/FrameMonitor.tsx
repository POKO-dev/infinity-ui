import { useEffect, useRef, useState } from "react";

export const FRAME_MONITOR_EVENT = "infinity:frame-monitor-toggle";

export function toggleFrameMonitor() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(FRAME_MONITOR_EVENT));
  }
}

type Sample = {
  fps: number;
  drops: number;
  longTasks: number;
  worstTask: number;
  cls: number;
};

function useSampler(active: boolean): Sample {
  const [sample, setSample] = useState<Sample>({
    fps: 60,
    drops: 0,
    longTasks: 0,
    worstTask: 0,
    cls: 0,
  });
  const state = useRef({ drops: 0, longTasks: 0, worst: 0, cls: 0 });

  useEffect(() => {
    if (!active) return;
    const s = state.current;
    s.drops = 0;
    s.longTasks = 0;
    s.worst = 0;
    s.cls = 0;

    const observers: PerformanceObserver[] = [];
    const observe = (type: string, cb: (entries: PerformanceEntryList) => void) => {
      try {
        const po = new PerformanceObserver((list) => cb(list.getEntries()));
        po.observe({ type, buffered: false } as PerformanceObserverInit);
        observers.push(po);
      } catch {
        /* unsupported observer type */
      }
    };

    observe("longtask", (entries) => {
      for (const e of entries) {
        s.longTasks += 1;
        s.worst = Math.max(s.worst, Math.round(e.duration));
      }
    });

    observe("layout-shift", (entries) => {
      for (const e of entries as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
        if (!e.hadRecentInput && typeof e.value === "number") s.cls += e.value;
      }
    });

    let frames = 0;
    let dropped = 0;
    let last = performance.now();
    let windowStart = last;
    let raf = requestAnimationFrame(function loop(now: number) {
      const dt = now - last;
      last = now;
      frames += 1;
      if (dt > 24) dropped += 1;

      if (now - windowStart >= 500) {
        const fps = Math.round((frames * 1000) / (now - windowStart));
        s.drops += dropped;
        setSample({
          fps,
          drops: s.drops,
          longTasks: s.longTasks,
          worstTask: s.worst,
          cls: Number(s.cls.toFixed(4)),
        });
        frames = 0;
        dropped = 0;
        windowStart = now;
      }
      raf = requestAnimationFrame(loop);
    });

    return () => {
      cancelAnimationFrame(raf);
      observers.forEach((o) => o.disconnect());
    };
  }, [active]);

  return sample;
}

function MetricRow({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
      <span
        className={`font-mono text-[12px] tabular-nums ${warn ? "text-destructive" : "text-foreground"}`}
      >
        {value}
      </span>
    </div>
  );
}

/** Optional live FPS, dropped-frame, long-task, and CLS inspector (`Cmd/Ctrl + Shift + B` or event toggle). */
export function FrameMonitor({ enabled = true, defaultOpen = false }: { enabled?: boolean; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (!enabled) return;
    const onToggle = () => setOpen((v) => !v);
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener(FRAME_MONITOR_EVENT, onToggle);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(FRAME_MONITOR_EVENT, onToggle);
      window.removeEventListener("keydown", onKey);
    };
  }, [enabled]);

  const sample = useSampler(enabled && open);
  if (!enabled || !open) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 w-[210px] rounded-2xl inf-surface-sheet p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
          Frame Monitor
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="cursor-pointer px-1 text-xs text-muted-foreground hover:text-foreground"
          aria-label="Close frame monitor"
        >
          ×
        </button>
      </div>
      <div className="space-y-1.5">
        <MetricRow label="fps" value={String(sample.fps)} warn={sample.fps < 50} />
        <MetricRow label="drops" value={String(sample.drops)} warn={sample.drops > 8} />
        <MetricRow
          label="long tasks"
          value={`${sample.longTasks} · ${sample.worstTask}ms`}
          warn={sample.worstTask > 80}
        />
        <MetricRow label="shift" value={sample.cls.toFixed(4)} warn={sample.cls > 0.02} />
      </div>
    </div>
  );
}
