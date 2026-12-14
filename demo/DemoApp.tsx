import { useEffect, useState } from "react";
import {
  Activity,
  Bell,
  Check,
  Clock,
  Home,
  Layers,
  LayoutGrid,
  Maximize2,
  Menu,
  Moon,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Sparkles,
  Sun,
  Terminal,
  Trash2,
} from "lucide-react";
import {
  AnimatedBg,
  AsyncState,
  ConfirmProvider,
  FrameMonitor,
  MotionGroup,
  MotionItem,
  ProgressBar,
  RangeSlider,
  ScrollRail,
  SegmentedRail,
  Sheet,
  Surface,
  SurfaceButton,
  applyTheme,
  installUiRuntime,
  setBlurDisabled,
  setPerformanceMode,
  setSurfaceClarity,
  toggleFrameMonitor,
  uiConfirm,
  uiPrompt,
  useAnimatedNumber,
  useChromeFit,
  useSwipeDismiss,
} from "infinity-ui";

type DockTab = "home" | "feed" | "controls" | "runtime";

const ACCENTS = [
  { id: "blue", label: "Blue", hex: "#3b82f6" },
  { id: "neutral", label: "Neutral", darkHex: "#e4e4e7", lightHex: "#18181b" },
  { id: "green", label: "Green", hex: "#22c55e" },
  { id: "amber", label: "Amber", hex: "#f59e0b" },
  { id: "red", label: "Red", hex: "#ef4444" },
] as const;

const CARDS = [
  { id: "surfaces", title: "Surfaces", meta: "Calibrated blur & hairlines", metric: "22px" },
  { id: "motion", title: "Motion", meta: "60 / 90 / 120 Hz timing", metric: "280ms" },
  { id: "sheets", title: "Sheets", meta: "1:1 drag & scroll handoff", metric: "100dvh" },
  { id: "rails", title: "Elastic Rails", meta: "Damped edge resistance", metric: "56px" },
  { id: "states", title: "Async States", meta: "Skeleton, empty & retry", metric: "Zero CLS" },
];

function accentHexFor(id: (typeof ACCENTS)[number]["id"], theme: "dark" | "light"): string {
  const item = ACCENTS.find((a) => a.id === id) ?? ACCENTS[0];
  if ("hex" in item) return item.hex;
  return theme === "light" ? item.lightHex : item.darkHex;
}

export function DemoApp() {
  const [dockTab, setDockTab] = useState<DockTab>("home");
  const [segment, setSegment] = useState("all");
  const [themeMode, setThemeMode] = useState<"dark" | "light">("dark");
  const [accentId, setAccentId] = useState<(typeof ACCENTS)[number]["id"]>("blue");

  const [clarity, setClarity] = useState(100);
  const [noBlur, setNoBlur] = useState(false);
  const [perfMode, setPerfMode] = useState(false);

  const [progressTarget, setProgressTarget] = useState(64);
  const smoothProgress = useAnimatedNumber(progressTarget);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetImmersive, setSheetImmersive] = useState(false);
  const [sheetStep, setSheetStep] = useState<"main" | "details">("main");
  const [menuOpen, setMenuOpen] = useState(false);

  const [statePreview, setStatePreview] = useState<"ready" | "loading" | "empty" | "error">("ready");
  const [confirmNote, setConfirmNote] = useState("Ready");
  const [showSwipeCard, setShowSwipeCard] = useState(true);

  const [secondsLeft, setSecondsLeft] = useState(145);
  const [actionPending, setActionPending] = useState(false);
  const [actionCount, setActionCount] = useState(0);
  const [serviceDown, setServiceDown] = useState(false);

  const headerFit = useChromeFit({ actionsWidth: 136, labelMinWidth: 72, secondaryChipWidth: 80 });

  useEffect(() => {
    installUiRuntime();
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 180));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const swipeCard = useSwipeDismiss(
    () => {
      setShowSwipeCard(false);
    },
    { directions: ["left", "right"] },
  );

  function applyAppearance(nextTheme: "dark" | "light", nextAccent: (typeof ACCENTS)[number]["id"]) {
    document.documentElement.dataset["theme"] = nextTheme;
    const primary = accentHexFor(nextAccent, nextTheme);
    if (nextTheme === "light") {
      applyTheme({
        primary,
        accent: primary,
        background: "#f4f5f7",
        surface1: "#ffffff",
        foreground: "#111318",
        mutedForeground: "#6b7280",
      });
    } else {
      applyTheme({
        primary,
        accent: primary,
        background: "#0e0f12",
        surface1: "#181a20",
        foreground: "#f4f4f6",
        mutedForeground: "#9ca3af",
      });
    }
  }

  function toggleTheme() {
    const next = themeMode === "dark" ? "light" : "dark";
    setThemeMode(next);
    applyAppearance(next, accentId);
  }

  function selectAccent(id: (typeof ACCENTS)[number]["id"]) {
    setAccentId(id);
    applyAppearance(themeMode, id);
  }

  function handleClarity(v: number) {
    setClarity(v);
    setSurfaceClarity(v / 100);
  }

  function toggleNoBlur() {
    const next = !noBlur;
    setNoBlur(next);
    setBlurDisabled(next);
  }

  function togglePerf() {
    const next = !perfMode;
    setPerfMode(next);
    setPerformanceMode(next);
  }

  async function triggerConfirm() {
    const ok = await uiConfirm({
      title: "Delete workspace item?",
      description: "This action removes the selected record permanently.",
      confirmText: "Delete",
      destructive: true,
    });
    setConfirmNote(ok ? "Confirmed delete" : "Cancelled");
  }

  async function triggerPrompt() {
    const name = await uiPrompt({
      title: "Rename project",
      inputLabel: "Name",
      placeholder: "Workspace Q4",
      defaultValue: "Core UI",
      required: true,
    });
    setConfirmNote(name ? `Renamed to "${name}"` : "Dismissed");
  }

  async function runGuardedAction() {
    if (actionPending) return;
    setActionPending(true);
    await new Promise((r) => setTimeout(r, 900));
    setActionCount((c) => c + 1);
    setActionPending(false);
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="min-h-dvh pb-28">
      <ConfirmProvider />
      <FrameMonitor enabled defaultOpen={false} />

      {/* Top Floating Capsule Row */}
      <header className="sticky top-0 z-30 mx-auto max-w-lg px-4 pt-3 pb-2">
        <div ref={headerFit.ref} className="flex items-center justify-between gap-2">
          <Surface variant="pill" className="h-[42px] px-3 flex items-center gap-2 min-w-0">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Layers className="size-3.5" />
            </span>
            {headerFit.showPrimaryLabel ? (
              <span className="truncate text-[13px] font-semibold tracking-tight">Infinity UI</span>
            ) : null}
            {headerFit.showSecondaryChip ? (
              <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                v1.0
              </span>
            ) : null}
          </Surface>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="inf-surface-bar inf-press inf-focus flex h-[42px] cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-foreground"
            >
              {themeMode === "dark" ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
              <span>{themeMode === "dark" ? "Light" : "Dark"}</span>
            </button>
            <button
              type="button"
              onClick={toggleFrameMonitor}
              aria-label="Toggle FPS monitor"
              className="inf-surface-bar inf-press inf-focus flex size-[42px] cursor-pointer items-center justify-center rounded-full text-foreground"
            >
              <Activity className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg space-y-5 px-4 pt-2">
        {dockTab === "home" && (
          <>
            {/* Segment Bar — animations strictly on active pill */}
            <SegmentedRail
              value={segment}
              onChange={setSegment}
              ariaLabel="Section segments"
              items={[
                { id: "all", label: "All", count: 5 },
                {
                  id: "featured",
                  label: "Featured",
                  count: 3,
                  accent: "#3b82f6",
                  bg: (
                    <AnimatedBg
                      colorA="#3b82f6"
                      colorB="#2563eb"
                      animation="shimmer"
                      speed={5}
                      opacity={0.9}
                    />
                  ),
                },
                {
                  id: "aurora",
                  label: "Aurora",
                  accent: "#22c55e",
                  bg: (
                    <AnimatedBg
                      colorA="#22c55e"
                      colorB="#0ea5e9"
                      animation="aurora"
                      speed={10}
                      opacity={0.88}
                    />
                  ),
                },
                {
                  id: "shift",
                  label: "Shift",
                  accent: "#f59e0b",
                  bg: (
                    <AnimatedBg
                      colorA="#f59e0b"
                      colorB="#ef4444"
                      animation="shift"
                      speed={8}
                      opacity={0.9}
                    />
                  ),
                },
              ]}
            />

            {segment !== "all" ? (
              <Surface variant="card" className="p-3.5 inf-enter">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Sparkles className="size-4 shrink-0 text-primary" />
                    <span className="truncate text-foreground">
                      Active segment: <strong>{segment}</strong>
                    </span>
                  </div>
                  <SurfaceButton size="sm" onClick={() => setSegment("all")}>
                    Reset
                  </SurfaceButton>
                </div>
              </Surface>
            ) : null}

            {/* Primary Card Grid */}
            <MotionGroup className="grid grid-cols-1 gap-3">
              <MotionItem index={0}>
                <Surface variant="card" className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Sheet & Dialog Primitives</span>
                    <span className="rounded-full bg-foreground/10 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {confirmNote}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Drag down to dismiss sheets, navigate subviews cleanly with preserved scroll
                    state, or open confirm/prompt dialogs.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <SurfaceButton
                      tone="accent"
                      size="sm"
                      onClick={() => {
                        setSheetImmersive(false);
                        setSheetStep("main");
                        setSheetOpen(true);
                      }}
                    >
                      Open Sheet
                    </SurfaceButton>
                    <SurfaceButton
                      size="sm"
                      onClick={() => {
                        setSheetImmersive(true);
                        setSheetStep("main");
                        setSheetOpen(true);
                      }}
                    >
                      <Maximize2 className="size-3.5" />
                      Immersive
                    </SurfaceButton>
                    <SurfaceButton size="sm" onClick={triggerConfirm}>
                      <Trash2 className="size-3.5" />
                      Confirm
                    </SurfaceButton>
                    <SurfaceButton size="sm" onClick={triggerPrompt}>
                      Prompt
                    </SurfaceButton>
                  </div>
                </Surface>
              </MotionItem>

              <MotionItem index={1}>
                <Surface variant="card" className="p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-sm text-foreground">Progress & Motion</span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">
                      {Math.round(smoothProgress)}%
                    </span>
                  </div>
                  <ProgressBar value={smoothProgress} label="Completion progress" />
                  <div className="flex gap-2">
                    <SurfaceButton
                      size="sm"
                      onClick={() => setProgressTarget((p) => Math.max(5, p - 25))}
                    >
                      -25%
                    </SurfaceButton>
                    <SurfaceButton
                      size="sm"
                      onClick={() => setProgressTarget((p) => Math.min(100, p + 25))}
                    >
                      +25%
                    </SurfaceButton>
                  </div>
                </Surface>
              </MotionItem>
            </MotionGroup>

            {/* Swipeable Notification Card */}
            {showSwipeCard ? (
              <div {...swipeCard.bind} className="cursor-grab active:cursor-grabbing">
                <Surface variant="card" className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                      <Bell className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">Swipe left or right to dismiss</div>
                      <div className="truncate text-xs text-muted-foreground">
                        Pointer gesture updating transforms without React re-renders.
                      </div>
                    </div>
                  </div>
                </Surface>
              </div>
            ) : (
              <div className="flex justify-center">
                <SurfaceButton size="sm" onClick={() => setShowSwipeCard(true)}>
                  Restore swipe card
                </SurfaceButton>
              </div>
            )}
          </>
        )}

        {dockTab === "feed" && (
          <div className="space-y-5 inf-enter">
            <section className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Elastic Horizontal Rail
              </div>
              <ScrollRail>
                {CARDS.map((card) => (
                  <Surface key={card.id} variant="card" className="w-52 shrink-0 p-4 space-y-1.5">
                    <div className="text-[11px] font-mono text-primary">{card.metric}</div>
                    <div className="text-sm font-semibold">{card.title}</div>
                    <div className="text-xs text-muted-foreground">{card.meta}</div>
                  </Surface>
                ))}
              </ScrollRail>
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Async States
                </span>
                <div className="flex gap-1">
                  {(["ready", "loading", "empty", "error"] as const).map((mode) => (
                    <SurfaceButton
                      key={mode}
                      size="sm"
                      tone={statePreview === mode ? "accent" : "surface"}
                      onClick={() => setStatePreview(mode)}
                    >
                      {mode}
                    </SurfaceButton>
                  ))}
                </div>
              </div>

              <AsyncState
                loading={statePreview === "loading"}
                error={statePreview === "error" ? new Error("Timeout") : undefined}
                empty={statePreview === "empty"}
                onRetry={() => setStatePreview("ready")}
                emptyProps={{
                  title: "Nothing here yet",
                  hint: "Create or sync an item to populate this view.",
                  action: (
                    <SurfaceButton size="sm" onClick={() => setStatePreview("ready")}>
                      <RefreshCw className="size-3.5" />
                      Reload
                    </SurfaceButton>
                  ),
                }}
              >
                <Surface variant="card" className="p-4 text-sm text-muted-foreground">
                  Loaded state inside an Infinity UI Surface card. Toggle the buttons above to test
                  skeleton rows, empty views, and retry actions.
                </Surface>
              </AsyncState>
            </section>
          </div>
        )}

        {dockTab === "controls" && (
          <div className="space-y-4 inf-enter">
            <Surface variant="card" className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Sliders className="size-4 text-primary" />
                  Surface Clarity
                </div>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {clarity}%
                </span>
              </div>
              <RangeSlider
                ariaLabel="Surface clarity"
                value={clarity}
                min={15}
                max={100}
                onChange={handleClarity}
              />

              <div className="flex flex-wrap gap-2 pt-1">
                <SurfaceButton
                  size="sm"
                  tone={noBlur ? "accent" : "surface"}
                  onClick={toggleNoBlur}
                >
                  {noBlur ? "Blur: Off" : "Blur: On"}
                </SurfaceButton>
                <SurfaceButton
                  size="sm"
                  tone={perfMode ? "accent" : "surface"}
                  onClick={togglePerf}
                >
                  {perfMode ? "Performance Mode: On" : "Performance Mode: Off"}
                </SurfaceButton>
              </div>
            </Surface>

            <Surface variant="card" className="p-4 space-y-3">
              <div className="text-sm font-semibold">Standard Accent Colors</div>
              <div className="flex flex-wrap gap-2.5">
                {ACCENTS.map((a) => {
                  const hex = accentHexFor(a.id, themeMode);
                  const active = accentId === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => selectAccent(a.id)}
                      className="inf-surface inf-press inf-focus flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium"
                    >
                      <span
                        className="flex size-4 items-center justify-center rounded-full"
                        style={{ backgroundColor: hex }}
                      >
                        {active ? (
                          <Check
                            className="size-2.5"
                            style={{ color: hex === "#e4e4e7" ? "#111318" : "#ffffff" }}
                          />
                        ) : null}
                      </span>
                      <span>{a.label}</span>
                    </button>
                  );
                })}
              </div>
            </Surface>
          </div>
        )}

        {dockTab === "runtime" && (
          <Surface variant="card" className="p-4 space-y-4 inf-enter">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">Infinity Engine Primitives</h2>
                <p className="text-xs text-muted-foreground">
                  Shared clock countdown, guarded mutation lock, and health backoff.
                </p>
              </div>
              <SurfaceButton
                size="sm"
                tone={serviceDown ? "accent" : "surface"}
                onClick={() => setServiceDown((v) => !v)}
              >
                <ShieldAlert className="size-3.5" />
                {serviceDown ? "Recover" : "Degrade"}
              </SurfaceButton>
            </div>

            {serviceDown ? (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
                Sync API is reconnecting (exponential backoff active)…
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--inf-border)] bg-foreground/[0.03] p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="size-3.5 text-primary" />
                  Shared Visibility Clock
                </div>
                <div className="font-mono text-2xl font-bold tabular-nums">
                  {mins}m {String(secs).padStart(2, "0")}s
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--inf-border)] bg-foreground/[0.03] p-3.5 space-y-2.5">
                <div className="text-xs text-muted-foreground">
                  Ref Lock ({actionCount} completed)
                </div>
                <SurfaceButton
                  tone="accent"
                  size="sm"
                  disabled={actionPending}
                  onClick={runGuardedAction}
                  className="w-full"
                >
                  {actionPending ? "Locked while running…" : "Run Action"}
                </SurfaceButton>
              </div>
            </div>
          </Surface>
        )}
      </main>

      {/* Signature Bottom Floating Capsule Bar + Detached Circular Menu Pill */}
      <nav
        aria-label="Primary navigation"
        className="inf-dock-row fixed inset-x-0 bottom-3 z-40 flex items-center justify-center gap-2.5 pointer-events-none"
      >
        <div className="inf-dock inf-surface-bar pointer-events-auto flex items-center gap-1">
          {(
            [
              { id: "home", label: "Home", icon: Home },
              { id: "feed", label: "Feed", icon: LayoutGrid },
              { id: "controls", label: "Controls", icon: Sliders },
              { id: "runtime", label: "Runtime", icon: Terminal },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = dockTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setDockTab(item.id)}
                className={`inf-press inf-focus relative flex h-full cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="size-4 shrink-0" />
                <span className="hidden xs:inline sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-label="Quick settings menu"
          onClick={() => setMenuOpen(true)}
          className="inf-dock-more inf-surface-bar inf-press inf-focus pointer-events-auto flex shrink-0 cursor-pointer items-center justify-center text-foreground"
        >
          <Menu className="size-5" />
        </button>
      </nav>

      {/* Quick Settings Menu Sheet */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen} title="Appearance & Performance" size="sm">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <SurfaceButton size="sm" tone={themeMode === "dark" ? "accent" : "surface"} onClick={() => { setThemeMode("dark"); applyAppearance("dark", accentId); }}>
              Dark
            </SurfaceButton>
            <SurfaceButton size="sm" tone={themeMode === "light" ? "accent" : "surface"} onClick={() => { setThemeMode("light"); applyAppearance("light", accentId); }}>
              Light
            </SurfaceButton>
            <SurfaceButton size="sm" tone={noBlur ? "accent" : "surface"} onClick={toggleNoBlur}>
              {noBlur ? "Blur Off" : "Blur On"}
            </SurfaceButton>
            <SurfaceButton size="sm" tone={perfMode ? "accent" : "surface"} onClick={togglePerf}>
              {perfMode ? "Perf On" : "Perf Off"}
            </SurfaceButton>
          </div>
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((a) => {
              const hex = accentHexFor(a.id, themeMode);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => selectAccent(a.id)}
                  className={`inf-surface inf-press inf-focus flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
                    accentId === a.id ? "ring-2 ring-primary" : ""
                  }`}
                >
                  <span className="size-3.5 rounded-full" style={{ backgroundColor: hex }} />
                  <span>{a.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Sheet>

      {/* Swipeable Inspector Sheet */}
      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        immersive={sheetImmersive}
        title={sheetStep === "main" ? "Inspector Sheet" : "Nested Configuration"}
        onBack={sheetStep === "details" ? () => setSheetStep("main") : undefined}
        scrollResetKey={sheetStep}
        footer={
          <div className="flex gap-2">
            {sheetStep === "main" ? (
              <SurfaceButton
                tone="accent"
                className="flex-1"
                onClick={() => setSheetStep("details")}
              >
                Open Nested View
              </SurfaceButton>
            ) : (
              <SurfaceButton tone="accent" className="flex-1" onClick={() => setSheetOpen(false)}>
                Done
              </SurfaceButton>
            )}
          </div>
        }
      >
        {sheetStep === "main" ? (
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              Drag downward from the handle or non-interactive areas to dismiss. Pulling down while
              scrolled inside this list scrolls content to the top first before dismissing.
            </p>
            <div className="space-y-2">
              {Array.from({ length: 8 }, (_, idx) => (
                <Surface key={idx} variant="card" className="p-3 text-xs text-foreground">
                  Layer item #{idx + 1} — bounded to dynamic viewport height (<code>100dvh</code>).
                </Surface>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              This nested view resets scroll offset via{" "}
              <code className="text-foreground">scrollResetKey</code> and navigates back cleanly
              via the top-left arrow without closing the sheet.
            </p>
            <Surface variant="card" className="p-4 space-y-1.5 text-xs">
              <div className="font-semibold text-foreground">Active State</div>
              <div>Theme: {themeMode}</div>
              <div>Clarity: {clarity}%</div>
              <div>Blur enabled: {noBlur ? "No" : "Yes"}</div>
              <div>Performance mode: {perfMode ? "On" : "Off"}</div>
            </Surface>
          </div>
        )}
      </Sheet>
    </div>
  );
}
