# Surfaces and Tokens

## Surface Hierarchy

Instead of scattering ad-hoc blur and border utilities across every card and popup, Infinity UI defines three distinct surface layers under `--inf-*`:

- **`.inf-surface`** (`variant="card"`): Base translucent card layer (`--inf-blur-card`, subtle border, soft grounding shadow).
- **`.inf-surface-bar`** (`variant="bar"` / `"pill"`): Floating bars, navigation capsules, and controls (`--inf-blur-bar`).
- **`.inf-surface-sheet`** (`variant="sheet"`): Modals, bottom sheets, confirm dialogs, and overlays (`--inf-blur-sheet`).

Every surface keeps `backface-visibility: visible` and avoids arbitrary `contain: layout` wrappers that break `backdrop-filter` inheritance on mobile GPUs.

## Surface Clarity Dial

```ts
import { setSurfaceClarity, readSurfaceClarity } from "infinity-ui";

setSurfaceClarity(0.85);
```

Adjusting clarity scales `--inf-clarity`, `--inf-blur-scale`, and `--inf-edge-alpha` uniformly across all mounted surfaces.

## Low-Overhead Modes

Two global attributes control expensive visuals cleanly without shifting brightness:

- `setBlurDisabled(true)` sets `data-noblur="on"` on `<html>`, replacing `backdrop-filter` with luminance-matched opaque color mixes.
- `setPerformanceMode(true)` sets `data-perf-mode="on"` on `<html>`, disabling blur and infinite decorative animations while keeping fast interactive transitions active.

Browser `@media (prefers-reduced-transparency: reduce)` and `@media (prefers-reduced-motion: reduce)` preferences are respected automatically.
