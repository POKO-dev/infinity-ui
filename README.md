# Infinity UI

Translucent surfaces, calibrated motion primitives, and touch-first gestures for React and Tailwind CSS applications. Built for SaaS dashboards, content apps, mobile PWAs, and interactive web tools.

## Install

```bash
npm install infinity-ui
```

Import the stylesheet once in your app entry:

```ts
import "infinity-ui/styles.css";
```

## Surface & Component Overview

| Primitive | Role |
| --- | --- |
| `Surface` | Polymorphic translucent container (`card`, `bar`, `pill`, `sheet`, `lens`) |
| `SurfaceButton` | Tactile button in `surface` or `accent` tone, `pill` or `card` geometry |
| `Sheet` | Swipe-to-dismiss modal sheet with native scroll handoff, back button, and `immersive` mode |
| `SegmentedRail` | Sliding-lens tabs with long-press touch scrubbing and active-only background effects |
| `FloatingDock` | Scroll-compacting pill bottom navigation bar with finger scrubbing and optional action pill |
| `ScrollRail` | Horizontal rail with elastic boundary resistance and scroll dots |
| `RangeSlider` | Continuous + committed range slider built on Radix Slider |
| `AnimatedBg` | Composited gradient/sheen background layers (`shift`, `aurora`, `pulse`, `shimmer`) |
| `ProgressBar` | GPU-scaled progress track |
| `ConfirmProvider` / `uiConfirm` / `uiPrompt` | Promise-based confirm and prompt dialogs |
| `LoadingState` / `EmptyState` / `ErrorState` / `AsyncState` | Consistent async surface placeholders |
| `FrameMonitor` | Optional FPS, dropped-frame, and layout-shift inspector |

## Quick Example

```tsx
import { useEffect, useState } from "react";
import {
  Surface,
  SurfaceButton,
  SegmentedRail,
  Sheet,
  installUiRuntime,
} from "infinity-ui";
import "infinity-ui/styles.css";

export function WorkspaceHeader() {
  const [tab, setTab] = useState("overview");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    installUiRuntime();
  }, []);

  return (
    <Surface variant="card" className="p-4 space-y-4">
      <SegmentedRail
        value={tab}
        onChange={setTab}
        items={[
          { id: "overview", label: "Overview" },
          { id: "activity", label: "Activity", count: 4 },
          { id: "billing", label: "Billing" },
        ]}
      />

      <SurfaceButton tone="accent" onClick={() => setOpen(true)}>
        Open inspector
      </SurfaceButton>

      <Sheet open={open} onOpenChange={setOpen} title="Details">
        <p>Swipe down anywhere outside the scrolled content to dismiss.</p>
      </Sheet>
    </Surface>
  );
}
```

## Run the Interactive Demo

```bash
npm install
npm run demo
```

## Documentation

- [Getting Started](./docs/getting-started.md)
- [Surfaces and Tokens](./docs/surfaces-and-tokens.md)
- [Motion and Gestures](./docs/motion-and-gestures.md)
- [Components Reference](./docs/components.md)

## License

MIT
