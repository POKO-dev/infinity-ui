import { useEffect, useState } from "react";
import {
  Activity,
  Bell,
  Check,
  Clock,
  Layers,
  Maximize2,
  Palette,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Sparkles,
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

const ACCENTS = [
  { id: "violet", label: "Violet", primary: "#8b6cff", bg: "#140928" },
  { id: "sky", label: "Azure", primary: "#38bdf8", bg: "#091829" },
  { id: "emerald", label: "Jade", primary: "#10b981", bg: "#081f1a" },
  { id: "amber", label: "Amber", primary: "#f59e0b", bg: "#1f1507" },
] as const;

const RAIL_ITEMS = [
  { id: "surfaces", title: "Surfaces", meta: "Calibrated blur + edge contrast", metric: "22px" },
  { id: "motion", title: "Motion Curves", meta: "60 / 90 / 120 Hz adaptive", metric: "280ms" },
  { id: "sheets", title: "Swipe Sheets", meta: "1:1 gesture & scroll handoff", metric: "100dvh" },
  { id: "rails", title: "Elastic Rails", meta: "Damped overscroll resistance", metric: "56px" },
  { id: "states", title: "Async States", meta: "Loading, empty & retry views", metric: "Zero CLS" },
];

export function DemoApp() {
  const [section, setSection] = useState("overview");
  const [accentId, setAccentId] = useState<(typeof ACCENTS)[number]["id"]>("violet");
  const [clarity, setClarity] = useState(100);
  const [noBlur, setNoBlur] = useState(false);
  const [perfMode, setPerfMode] = useState(false);

  const [progressTarget, setProgressTarget] = useState(68);
  const smoothProgress = useAnimatedNumber(progressTarget);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetImmersive, setSheetImmersive] = useState(false);
  const [sheetStep, setSheetStep] = useState<"main" | "details">("main");

  const [statePreview, setStatePreview] = useState<"ready" | "loading" | "empty" | "error">("ready");
  const [confirmNote, setConfirmNote] = useState("No dialog opened yet.");
  const [showToastCard, setShowToastCard] = useState(true);

  // Live Runtime preview state (mirrors infinity-engine clock + action lock + health backoff)
  const [secondsLeft, setSecondsLeft] = useState(145);
  const [actionPending, setActionPending] = useState(false);
  const [actionCount, setActionCount] = useState(0);
  const [serviceDown, setServiceDown] = useState(false);

  const headerFit = useChromeFit({ actionsWidth: 210 });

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
      setShowToastCard(false);
    },
    { directions: ["left", "right"] },
  );

  function selectAccent(id: (typeof ACCENTS)[number]["id"]) {
    setAccentId(id);
    const chosen = ACCENTS.find((a) => a.id === id) ?? ACCENTS[0];
    applyTheme({ primary: chosen.primary, accent: chosen.primary, background: chosen.bg });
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
      title: "Archive workspace?",
      description: "Members will keep read-only access until restored.",
      confirmText: "Archive",
      destructive: true,
    });
    setConfirmNote(ok ? "Confirmed: workspace archived." : "Cancelled archive dialog.");
  }

  async function triggerPrompt() {
    const name = await uiPrompt({
      title: "Rename collection",
      inputLabel: "Collection title",
      placeholder: "Design Tokens",
      defaultValue: "Release Q4",
      required: true,
    });
    setConfirmNote(name ? `Renamed to "${name}".` : "Prompt dismissed.");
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
    <div className="min-h-dvh pb-16">
      <ConfirmProvider />
      <FrameMonitor enabled defaultOpen={false} />

      {/* Top Sticky Floating Capsule Bar */}
      <header className="sticky top-0 z-30 mx-auto max-w-4xl px-4 pt-3">
        <Surface variant="bar" className="px-3.5 py-2">
          <div ref={headerFit.ref} className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Layers className="size-4" />
              </div>
              {headerFit.showPrimaryLabel ? (
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold tracking-tight">Infinity UI</div>
                  {headerFit.showSecondaryChip ? (
                    <div className="truncate text-[11px] text-muted-foreground">
                      Surfaces, motion & gestures
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <SurfaceButton
                size="sm"
                tone={noBlur ? "accent" : "surface"}
                onClick={toggleNoBlur}
              >
                {noBlur ? "Blur Off" : "Blur On"}
              </SurfaceButton>
              <SurfaceButton
                size="sm"
                tone={perfMode ? "accent" : "surface"}
                onClick={togglePerf}
              >
                {perfMode ? "Perf On" : "Perf Off"}
              </SurfaceButton>
              <SurfaceButton size="sm" onClick={toggleFrameMonitor} aria-label="Toggle FPS monitor">
                <Activity className="size-3.5" />
                <span className="hidden sm:inline">FPS</span>
              </SurfaceButton>
            </div>
          </div>
        </Surface>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 pt-6">
        {/* Hero + SegmentedRail with active-only animations */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold tracking-tight">Component & Material Preview</h1>
              <p className="text-xs text-muted-foreground">
                Try switching segments, dragging the clarity slider, or swiping cards and sheets.
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => selectAccent(a.id)}
                  aria-label={`${a.label} theme`}
                  className="flex size-7 cursor-pointer items-center justify-center rounded-full border border-[var(--inf-border-strong)] transition-transform hover:scale-110 inf-focus"
                  style={{ backgroundColor: a.primary }}
                >
                  {accentId === a.id ? <Check className="size-3.5 text-black" /> : null}
                </button>
              ))}
            </div>
          </div>

          <SegmentedRail
            value={section}
            onChange={setSection}
            ariaLabel="Demo sections"
            items={[
              {
                id: "overview",
                label: "Overview",
                count: 5,
              },
              {
                id: "shimmer",
                label: "Featured",
                count: 3,
                accent: "#4f46e5",
                bg: (
                  <AnimatedBg
                    colorA="#4f46e5"
                    colorB="#3b82f6"
                    animation="shimmer"
                    speed={5}
                    opacity={0.95}
                  />
                ),
              },
              {
                id: "aurora",
                label: "Aurora",
                accent: "#ec4899",
                bg: (
                  <AnimatedBg
                    colorA="#ec4899"
                    colorB="#8b5cf6"
                    animation="aurora"
                    speed={10}
                    opacity={0.95}
                  />
                ),
              },
              {
                id: "shift",
                label: "Spectrum",
                accent: "#10b981",
                bg: (
                  <AnimatedBg
                    colorA="#10b981"
                    colorB="#06b6d4"
                    animation="shift"
                    speed={8}
                    opacity={0.95}
                  />
                ),
              },
              {
                id: "engine",
                label: "Runtime",
                dot: serviceDown,
              },
            ]}
          />
        </section>

        {/* Active segment announcement banner */}
        {section !== "overview" && section !== "engine" ? (
          <Surface variant="card" className="p-3.5 inf-enter">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm">
                <Sparkles className="size-4 text-primary shrink-0" />
                <span>
                  Selected segment pill plays its{" "}
                  <strong className="font-semibold text-foreground">{section}</strong> animation
                  while inactive tabs remain neutral.
                </span>
              </div>
              <SurfaceButton size="sm" onClick={() => setSection("overview")}>
                Reset
              </SurfaceButton>
            </div>
          </Surface>
        ) : null}

        {section === "engine" ? (
          <Surface variant="card" className="p-5 space-y-5 inf-enter">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">Infinity Engine Patterns</h2>
                <p className="text-xs text-muted-foreground">
                  Shared clock countdowns, ref-locked actions, and service health notices.
                </p>
              </div>
              <SurfaceButton
                size="sm"
                tone={serviceDown ? "accent" : "surface"}
                onClick={() => setServiceDown((v) => !v)}
              >
                <ShieldAlert className="size-3.5" />
                {serviceDown ? "Recover Service" : "Simulate Outage"}
              </SurfaceButton>
            </div>

            {serviceDown ? (
              <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                Webhook worker is reconnecting… (backoff retry active)
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--inf-border)] bg-foreground/[0.04] p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="size-3.5 text-primary" />
                  Shared Visibility-Aware Clock
                </div>
                <div className="font-mono text-2xl font-bold tabular-nums">
                  {mins}m {String(secs).padStart(2, "0")}s
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Window closes cleanly without per-widget interval drift.
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--inf-border)] bg-foreground/[0.04] p-4 space-y-3">
                <div className="text-xs text-muted-foreground">
                  Ref-Locked Mutation ({actionCount} completed)
                </div>
                <SurfaceButton
                  tone="accent"
                  disabled={actionPending}
                  onClick={runGuardedAction}
                  className="w-full"
                >
                  {actionPending ? "Syncing (locked)…" : "Run Guarded Sync"}
                </SurfaceButton>
              </div>
            </div>
          </Surface>
        ) : (
          <>
            {/* Surface Controls & Progress Grid */}
            <MotionGroup className="grid gap-4 sm:grid-cols-2">
              <MotionItem index={0}>
                <Surface variant="card" className="h-full p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <Sliders className="size-4 text-primary" />
                      Material Clarity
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
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Animated numeric readout</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {Math.round(smoothProgress)}%
                      </span>
                    </div>
                    <ProgressBar value={smoothProgress} label="Completion" />
                    <div className="flex gap-2 pt-1">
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
                  </div>
                </Surface>
              </MotionItem>

              <MotionItem index={1}>
                <Surface variant="card" className="h-full p-5 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Palette className="size-4 text-primary" />
                    Sheets & Dialogs
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Sheets support 1:1 downward pull dismissal, scrollable content handoff, sticky
                    footers, and contextual back navigation.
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
                  <div className="rounded-xl bg-foreground/[0.06] px-3 py-2 text-[11px] text-muted-foreground">
                    {confirmNote}
                  </div>
                </Surface>
              </MotionItem>
            </MotionGroup>

            {/* Swipe-to-dismiss notice */}
            {showToastCard ? (
              <div {...swipeCard.bind} className="cursor-grab active:cursor-grabbing">
                <Surface variant="card" className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                        <Bell className="size-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold">Swipe left or right to dismiss</div>
                        <div className="text-xs text-muted-foreground">
                          Axis-locked pointer gesture updating transforms directly without re-renders.
                        </div>
                      </div>
                    </div>
                  </div>
                </Surface>
              </div>
            ) : (
              <div className="flex justify-center">
                <SurfaceButton size="sm" onClick={() => setShowToastCard(true)}>
                  Restore Swipe Card
                </SurfaceButton>
              </div>
            )}

            {/* Elastic ScrollRail */}
            <section className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Elastic Scroll Rail
              </div>
              <ScrollRail>
                {RAIL_ITEMS.map((card) => (
                  <Surface key={card.id} variant="card" className="w-56 shrink-0 p-4 space-y-2">
                    <div className="text-[11px] font-mono text-primary">{card.metric}</div>
                    <div className="text-sm font-semibold">{card.title}</div>
                    <div className="text-xs text-muted-foreground">{card.meta}</div>
                  </Surface>
                ))}
              </ScrollRail>
            </section>

            {/* Standard Async States */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Async Surface States
                </div>
                <div className="flex gap-1.5">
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
                loadingVariant="rows"
                emptyProps={{
                  title: "No deployments yet",
                  hint: "Publish a build to inspect logs and rollout metrics here.",
                  action: (
                    <SurfaceButton size="sm" onClick={() => setStatePreview("ready")}>
                      <RefreshCw className="size-3.5" />
                      Load sample
                    </SurfaceButton>
                  ),
                }}
              >
                <Surface variant="card" className="p-4 text-sm text-muted-foreground">
                  Content loaded cleanly inside a frosted surface container. Switch the state buttons
                  above to inspect skeleton loading, empty state, and retryable error views.
                </Surface>
              </AsyncState>
            </section>
          </>
        )}
      </main>

      {/* Interactive Swipeable Sheet */}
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
              Drag downward from the handle or anywhere outside scrollable regions to dismiss this
              sheet smoothly. When scrolled down inside a long list, pulling down scrolls the list
              first before handing off to the sheet dismiss gesture.
            </p>
            <div className="space-y-2">
              {Array.from({ length: 8 }, (_, idx) => (
                <Surface key={idx} variant="card" className="p-3 text-xs text-foreground">
                  Surface layer item #{idx + 1} — capped inside dynamic viewport height (<code>100dvh</code>).
                </Surface>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              This nested view resets scroll position via <code className="text-foreground">scrollResetKey</code>{" "}
              and uses the header back arrow to return without closing the sheet.
            </p>
            <Surface variant="card" className="p-4 space-y-2 text-xs">
              <div className="font-semibold text-foreground">Active Environment</div>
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
