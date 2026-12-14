import { useEffect, type RefObject } from "react";

const SELECTOR = ".inf-rail, [data-elastic]";
const MAX_BAND = 56;
const FALLOFF = 220;

function findScroller(start: Element | null): HTMLElement | null {
  let el: Element | null = start;
  let hops = 0;
  while (el && hops < 12) {
    if (el instanceof HTMLElement) {
      if (el.dataset["elastic"] === "off") return null;
      if (el.matches(SELECTOR) && el.scrollWidth > el.clientWidth + 1) return el;
      if (el.scrollWidth > el.clientWidth + 1) {
        const ox = getComputedStyle(el).overflowX;
        if (ox === "auto" || ox === "scroll") return el;
      }
    }
    el = el.parentElement;
    hops += 1;
  }
  return null;
}

function findVScroller(start: Element | null): HTMLElement | null {
  let el: Element | null = start;
  let hops = 0;
  while (el && hops < 14) {
    if (el instanceof HTMLElement) {
      if (el.dataset["elastic"] === "off") return null;
      if (el.scrollHeight > el.clientHeight + 2) {
        const oy = getComputedStyle(el).overflowY;
        if (oy === "auto" || oy === "scroll") return el;
      }
    }
    el = el.parentElement;
    hops += 1;
  }
  return null;
}

type LiveDrag = {
  el: HTMLElement | null;
  track: HTMLElement | null;
  x0: number;
  y0: number;
  band: number;
  axisLocked: "x" | "y" | null;
  vel: HTMLElement | null;
  vband: number;
};

let live: LiveDrag | null = null;
let installed = false;

function damp(delta: number): number {
  return Math.sign(delta) * (1 - Math.exp(-Math.abs(delta) / FALLOFF)) * MAX_BAND;
}

function setBand(drag: LiveDrag, px: number) {
  drag.band = px;
  if (!drag.track) return;
  drag.track.style.transition = "";
  drag.track.style.transform = px ? `translate3d(${px.toFixed(1)}px,0,0)` : "";
}

function setVBand(drag: LiveDrag, px: number) {
  drag.vband = px;
  if (!drag.vel) return;
  drag.vel.style.transition = "";
  drag.vel.style.transform = px ? `translate3d(0,${px.toFixed(1)}px,0)` : "";
}

function releaseVertical(drag: LiveDrag) {
  const el = drag.vel;
  if (!el) return;
  if (drag.vband) {
    el.style.transition = "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)";
    el.style.transform = "translate3d(0,0,0)";
    window.setTimeout(() => {
      el.style.transition = "";
      el.style.transform = "";
    }, 440);
  } else {
    el.style.transform = "";
  }
  drag.vband = 0;
}

function release() {
  const drag = live;
  live = null;
  if (drag) releaseVertical(drag);
  if (!drag?.track) return;
  if (drag.band) {
    drag.track.style.transition = "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)";
    drag.track.style.transform = "translate3d(0,0,0)";
    const track = drag.track;
    window.setTimeout(() => {
      track.style.transition = "";
      track.style.transform = "";
    }, 440);
  } else {
    drag.track.style.transform = "";
  }
}

function onStart(e: TouchEvent) {
  release();
  if (e.touches.length !== 1) return;
  const target = e.target as Element | null;
  if (target?.closest("[data-native-scroll]")) return;
  const el = findScroller(target);
  const vel = findVScroller(target);
  if (!el && !vel) return;
  const touch = e.touches[0];
  if (!touch) return;
  live = {
    el,
    track: el ? ((el.firstElementChild as HTMLElement | null) ?? null) : null,
    x0: touch.clientX,
    y0: touch.clientY,
    band: 0,
    axisLocked: null,
    vel,
    vband: 0,
  };
}

function onMove(e: TouchEvent) {
  const drag = live;
  if (!drag) return;
  const touch = e.touches[0];
  if (!touch) return;
  const dx = touch.clientX - drag.x0;
  const dy = touch.clientY - drag.y0;

  if (!drag.axisLocked) {
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
    drag.axisLocked = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
  }

  if (drag.axisLocked === "y") {
    if (drag.el?.closest("[data-native-scroll]") || drag.vel?.querySelector("[data-native-scroll]")) {
      release();
      return;
    }
    const v = drag.vel;
    if (!v) {
      release();
      return;
    }
    const vmax = v.scrollHeight - v.clientHeight;
    const atTop = v.scrollTop <= 0.5 && dy > 0;
    const atBottom = v.scrollTop >= vmax - 0.5 && dy < 0;
    if (atTop || atBottom) {
      if (e.cancelable) e.preventDefault();
      setVBand(drag, damp(dy));
    } else if (drag.vband) {
      setVBand(drag, 0);
    }
    return;
  }

  if (!drag.el) return;
  const max = drag.el.scrollWidth - drag.el.clientWidth;
  const atStart = drag.el.scrollLeft <= 0.5 && dx > 0;
  const atEnd = drag.el.scrollLeft >= max - 0.5 && dx < 0;
  if (atStart || atEnd) {
    if (e.cancelable) e.preventDefault();
    setBand(drag, damp(dx));
  } else if (drag.band) {
    setBand(drag, 0);
  }
}

/**
 * Enable rubber-band overscroll resistance at container boundaries via delegated touch listeners.
 */
export function installElasticRails(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;
  const reduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;
  document.addEventListener("touchstart", onStart, { passive: true });
  document.addEventListener("touchmove", onMove, { passive: false });
  document.addEventListener("touchend", release, { passive: true });
  document.addEventListener("touchcancel", release, { passive: true });
}

/** Opt a specific horizontal scroller ref into elastic overscroll. */
export function useElasticScroll(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset["elastic"] = "on";
    installElasticRails();
    return () => {
      delete el.dataset["elastic"];
    };
  }, [ref]);
}

/** Scroll the primary visible container (open sheet or document) from overlay vertical drags. */
export function scrollVisibleSurfaceBy(dy: number, source?: HTMLElement | null): void {
  if (!dy || typeof document === "undefined" || typeof window === "undefined") return;
  let best: HTMLElement | null = null;
  let bestScore = 0;
  const candidates = document.querySelectorAll<HTMLElement>(
    "[data-page-scroller], .overflow-y-auto, .overflow-y-scroll, .overflow-auto",
  );
  for (const candidate of candidates) {
    if (source && candidate.contains(source)) continue;
    if (candidate.offsetParent === null || candidate.scrollHeight <= candidate.clientHeight + 2) continue;
    const rect = candidate.getBoundingClientRect();
    if (rect.height < 80 || rect.bottom < 0 || rect.top > window.innerHeight) continue;
    const area = rect.width * Math.min(rect.height, window.innerHeight);
    const score = candidate.closest("[data-infinity-sheet], [role='dialog']") ? area * 10 : area;
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  if (best) {
    const before = best.scrollTop;
    best.scrollTop = before + dy;
    if (best.scrollTop !== before) return;
  }
  const doc = document.scrollingElement as HTMLElement | null;
  if (doc) {
    const before = doc.scrollTop;
    doc.scrollTop = before + dy;
    if (doc.scrollTop !== before) return;
  }
  window.scrollBy(0, dy);
}
