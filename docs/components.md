# Components Reference

## `Surface` & `SurfaceButton`

`Surface` accepts `variant` (`"card" | "bar" | "sheet" | "pill" | "lens"`), `as` (element tag), and optional `radius`.

`SurfaceButton` renders a press-scaled button (`scale(0.972)` on `:active`) with `shape` (`"pill" | "card"`), `size` (`"sm" | "md" | "lg"`), and `tone` (`"surface" | "accent"`).

## `Sheet`

Bottom/modal drawer built on `@radix-ui/react-dialog` with drag-to-dismiss, safe-area padding, sticky header/footer slots, `scrollResetKey`, and `immersive` full-viewport mode.

```tsx
<Sheet
  open={open}
  onOpenChange={setOpen}
  title="Project settings"
  immersive={isFullScreen}
  onBack={step > 0 ? () => setStep(0) : undefined}
  scrollResetKey={String(step)}
  footer={<SurfaceButton tone="accent" className="w-full" onClick={save}>Save</SurfaceButton>}
>
  {step === 0 ? <MainForm /> : <AdvancedView />}
</Sheet>
```

## `SegmentedRail` & `AnimatedBg`

`SegmentedRail` measures button bounds via `ResizeObserver` to slide `.inf-seg-lens` behind the active pill, supports long-press horizontal scrub selection on touch devices, and renders `item.bg` only on the active segment:

```tsx
<SegmentedRail
  value={active}
  onChange={setActive}
  items={[
    { id: "all", label: "All", count: 12 },
    {
      id: "featured",
      label: "Featured",
      accent: "#3b82f6",
      bg: <AnimatedBg colorA="#3b82f6" colorB="#6366f1" animation="shimmer" speed={6} />,
    },
  ]}
/>
```

## `FloatingDock`

Floating bottom capsule navigation with sliding indicator puck, touch scrubbing across tabs, scroll-reactive compaction (`useScrollChrome`), and an optional detached circular action button:

```tsx
const compact = useScrollChrome();

<FloatingDock
  value={tab}
  onChange={setTab}
  items={[
    { id: "discover", label: "Discover", icon: Compass },
    { id: "library", label: "Library", icon: Bookmark },
    { id: "inbox", label: "Inbox", icon: Bell, badge: 3 },
  ]}
  moreIcon={Menu}
  moreLabel="Quick settings"
  onMoreClick={() => setMenuOpen(true)}
/>
```

## `ConfirmProvider` / `uiConfirm` / `uiPrompt`

Mount `<ConfirmProvider />` once near the root, then call `await uiConfirm({ title, description, destructive: true })` or `await uiPrompt(...)` imperatively anywhere.

## `LoadingState`, `EmptyState`, `ErrorState`, `AsyncState`

Standard skeleton placeholders, empty states, and retryable error views sharing `Surface` styling.
