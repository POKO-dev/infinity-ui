# Motion and Gestures

## Calibrated Timing (`motion/tokens`)

All animations and transitions draw from shared duration and easing tokens:

- `DURATION`: `instant` (`90ms`), `fast` (`180ms`), `base` (`280ms`), `slow` (`360ms`), `travel` (`380ms`), `celebrate` (`540ms`)
- `EASE`: `standard`, `exit`, `spring`, `physical`

High-refresh displays (`90Hz` / `120Hz`) tighten CSS transition durations automatically via `data-ui-hz`.

## Shared Visual Frame Clock (`motion/frame`)

Rather than spawning separate `requestAnimationFrame` loops per widget, decorative visuals subscribe via `useVisualFrame(cb, priority, enabled)`. The scheduler pauses in background tabs and skips `"decorative"` subscribers first when frame pressure climbs.

## Staggered Entrances (`MotionGroup` / `MotionItem`)

```tsx
import { MotionGroup, MotionItem } from "infinity-ui";

<MotionGroup className="grid grid-cols-2 gap-3">
  {items.map((item, i) => (
    <MotionItem key={item.id} index={i}>
      <Surface className="p-4">{item.title}</Surface>
    </MotionItem>
  ))}
</MotionGroup>
```

Staggered items animate transform and opacity only so nested translucent surfaces retain blur continuity during arrival. On fine-pointer devices, `MotionItem` also tracks pointer coordinates cleanly via CSS variables without React re-renders.

## Touch Gestures

- **`useSheetGesture`**: Powers `Sheet`. Tracks downward drags 1:1 through `--inf-sheet-offset`, hands off cleanly to inner `overflow-y: auto` scrollers when `scrollTop > 0`, and dismisses on velocity or distance threshold.
- **`useSwipeDismiss`**: 4-way axis-locked flick dismissal for toast cards, banners, or swipeable rows.
- **`useElasticScroll` / `installElasticRails`**: Applies damped overscroll resistance at horizontal or vertical rail bounds. Elements inside `[data-native-scroll]` bypass rubber-banding so dense feeds keep native browser scroll inertia.
- **`useChromeFit`**: Uses a single `ResizeObserver` to compute header density (`roomy`, `tight`, `compact`) when viewport width shrinks, hiding low-priority labels before text truncates mid-word.
- **`useScrollChrome` / `useScrollChromeLock`**: Drives floating header/dock scroll compaction via scoped `--inf-chrome-t` CSS progress and `data-chrome="compact" | "full"` with hysteresis, eliminating per-frame document relayouts.
