# Getting Started

## Setup

1. Install the package and its peer dependencies:

```bash
npm install infinity-ui react react-dom
```

2. Import the stylesheet once in your root entry file:

```ts
import "infinity-ui/styles.css";
```

3. Call `installUiRuntime()` once on mount (or at module load in client-only bundles) so the document receives:
   - `data-ui-hz` (`"60"`, `"90"`, or `"120"`) and `data-ui-tier` (`"high"`, `"mid"`, `"low"`)
   - `data-ui-idle="on"` whenever `document.visibilityState === "hidden"` to pause decorative animations
   - Delegated horizontal/vertical elastic overscroll on `.inf-rail` and `[data-elastic]` elements
   - Restored `--inf-clarity`, `--inf-blur-scale`, and `--inf-edge-alpha` CSS tokens

## Theme CSS Variables

Infinity UI reads standard background/foreground/primary variables if you define them (such as Tailwind theme variables), and provides sensible defaults otherwise:

```css
:root {
  --background: #120c22;
  --surface-1: #1f163b;
  --foreground: #f4f2ff;
  --primary: #8b6cff;
  --primary-foreground: #0e0a19;
  --accent: #8b6cff;
  --destructive: #ef4444;
  --muted-foreground: #a59ec6;
}
```

You can also update theme accents dynamically at runtime with `applyTheme({ primary, accent, background })` and subscribe with `useThemeTokens()`.
