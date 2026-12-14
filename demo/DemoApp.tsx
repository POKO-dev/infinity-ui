import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bell,
  Bookmark,
  Check,
  ChevronRight,
  Clock,
  Compass,
  FolderHeart,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  Pencil,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  Trash2,
} from "lucide-react";
import {
  AnimatedBg,
  ConfirmProvider,
  EmptyState,
  FloatingDock,
  FrameMonitor,
  LoadingState,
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
  useScrollChrome,
  useScrollChromeLock,
  useSwipeDismiss,
} from "infinity-ui";

type NavTab = "discover" | "library" | "inbox" | "settings";

type Article = {
  id: string;
  title: string;
  summary: string;
  category: string;
  author: string;
  authorRole: string;
  readMins: number;
  date: string;
  progress: number;
  body: string[];
};

type InboxNotice = {
  id: string;
  title: string;
  detail: string;
  time: string;
};

const CATEGORIES = [
  { id: "all", label: "For You", count: 9 },
  { id: "featured", label: "Featured", count: 3, anim: "shimmer" as const, a: "#3b82f6", b: "#2563eb" },
  { id: "design", label: "Design", count: 3, anim: "aurora" as const, a: "#22c55e", b: "#0ea5e9" },
  { id: "systems", label: "Systems", count: 2 },
  { id: "architecture", label: "Architecture", count: 2 },
  { id: "audio", label: "Audio", count: 1 },
  { id: "photography", label: "Photography", count: 1 },
  { id: "engineering", label: "Engineering", count: 3 },
  { id: "archive", label: "Archive", count: 2 },
];

const ARTICLES: Article[] = [
  {
    id: "120hz-motion",
    title: "Calibrating Motion for 120Hz Mobile Displays",
    summary: "Why shared cubic-bezier tokens and frame-budget schedulers beat fixed millisecond timers.",
    category: "design",
    author: "Mina Sato",
    authorRole: "Staff Motion Engineer",
    readMins: 6,
    date: "Today",
    progress: 72,
    body: [
      "Perceived responsiveness depends less on raw frame rate than on whether interactive gestures start within a single frame and settle without visual overshoot.",
      "By reading display refresh cadence once at boot and scaling transition durations cleanly between 60Hz, 90Hz, and 120Hz panels, surfaces stay crisp without feeling rushed.",
      "Separating compositor-only transforms from geometry state changes ensures scrolling chrome never triggers layout recalculations mid-gesture.",
    ],
  },
  {
    id: "zero-reflow-chrome",
    title: "Zero-Reflow Floating Chrome Architecture",
    summary: "Driving sticky header and dock compaction via scoped CSS progress variables.",
    category: "engineering",
    author: "David Chen",
    authorRole: "Frontend Systems",
    readMins: 5,
    date: "Yesterday",
    progress: 100,
    body: [
      "Animating height or margin directly against scroll offsets forces the browser to recalculate layout and re-rasterize backdrop blur on every single frame.",
      "Scoping continuous scroll progress onto bar containers while deferring box size transitions behind a hysteresis threshold keeps scrolling locked at display refresh.",
    ],
  },
  {
    id: "translucent-depth",
    title: "Readable Translucency Without Neon Glare",
    summary: "Balancing surface clarity, subtle hairlines, and luminance-matched solid fallbacks.",
    category: "featured",
    author: "Elena Ruiz",
    authorRole: "Principal UI Designer",
    readMins: 4,
    date: "2d ago",
    progress: 40,
    body: [
      "High-saturation glow rings quickly compete with underlying photography and dense text. Grounding elevated panes in muted surface mixes and hairline top highlights keeps legibility intact in both dark and light modes.",
      "When users disable transparency or turn on performance mode, surfaces switch to luminance-matched opaque mixes so overall brightness never jumps.",
    ],
  },
  {
    id: "optimistic-mutations",
    title: "Synchronous Locks for Optimistic Actions",
    summary: "Eliminating double submissions where React state updates lag behind rapid taps.",
    category: "systems",
    author: "Tariq Nabil",
    authorRole: "Runtime Lead",
    readMins: 7,
    date: "3d ago",
    progress: 15,
    body: [
      "Disabling a button via React state still leaves a brief window where two fast taps enter the click handler before the next commit renders.",
      "Pairing an immediate ref lock with a deterministic optimistic rollback makes single-flight guarantees predictable under spotty mobile networks.",
    ],
  },
  {
    id: "touch-handoff",
    title: "Designing 1:1 Sheet Dismissal and Scroll Handoff",
    summary: "Letting scrollable lists exhaust scrollTop cleanly before handing drags back to the sheet.",
    category: "featured",
    author: "Mina Sato",
    authorRole: "Staff Motion Engineer",
    readMins: 5,
    date: "5d ago",
    progress: 0,
    body: [
      "Bottom sheets fail most often when vertical list scrolling and downward dismissal compete for the same touch sequence.",
      "Walking ancestor overflow containers before engaging pointer tracking guarantees inner lists always scroll smoothly first, then release seamlessly at top offset zero.",
    ],
  },
  {
    id: "visibility-clocks",
    title: "Why One Visibility-Aware Clock Beats Ten Intervals",
    summary: "Eliminating timer drift across sibling counters and pausing work in background tabs.",
    category: "architecture",
    author: "Hannah Kim",
    authorRole: "Platform Architect",
    readMins: 4,
    date: "1w ago",
    progress: 90,
    body: [
      "Independent component intervals gradually drift out of sync, causing sibling timestamps on the same screen to flip at visibly different moments.",
      "Sharing a single listener-counted tick source aligned with document visibility keeps transitions cohesive while reducing background wakeups to zero.",
    ],
  },
  {
    id: "spatial-audio-cues",
    title: "Subtle Tactile and Audio Affordances on Mobile Web",
    summary: "Using brief vibration pulses sparingly for scrub ticks and destructive confirmation.",
    category: "audio",
    author: "Lucas Meyer",
    authorRole: "Interaction Designer",
    readMins: 3,
    date: "1w ago",
    progress: 0,
    body: [
      "When scrubbing across segmented tabs or bottom dock items with a thumb, short muted vibration pulses act like mechanical detents when visual labels are hidden under the finger.",
    ],
  },
  {
    id: "flat-contrast-photo",
    title: "Typographic Contrast Over Editorial Photography",
    summary: "Keeping overlays crisp over dynamic light and dark imagery without heavy black vignettes.",
    category: "photography",
    author: "Elena Ruiz",
    authorRole: "Principal UI Designer",
    readMins: 6,
    date: "2w ago",
    progress: 55,
    body: [
      "Localized frosted capsules preserve breathing room for full-bleed imagery while keeping action text readable across complex color ranges.",
    ],
  },
  {
    id: "stale-chunks",
    title: "Surviving Mid-Session Deploys in Single-Page Apps",
    summary: "Single-reload recovery guards when lazy route chunks rotate on the CDN.",
    category: "archive",
    author: "David Chen",
    authorRole: "Frontend Systems",
    readMins: 5,
    date: "3w ago",
    progress: 100,
    body: [
      "Users often keep tabs open overnight while new deployments rotate Vite chunk hashes. Retrying once for transient drops and gating a single reload per session prevents blank screens without risking loops.",
    ],
  },
];

const COLLECTIONS = [
  { id: "c1", title: "Surface Foundations", count: "12 notes", tag: "UI Core" },
  { id: "c2", title: "Mobile Gesture Spec", count: "8 notes", tag: "Touch" },
  { id: "c3", title: "Scroll Compaction", count: "5 notes", tag: "Motion" },
  { id: "c4", title: "Network Resilience", count: "9 notes", tag: "Runtime" },
  { id: "c5", title: "Theme Contrast Guide", count: "6 notes", tag: "Tokens" },
  { id: "c6", title: "Release Checklists", count: "4 notes", tag: "Shipping" },
];

const INITIAL_INBOX: InboxNotice[] = [
  { id: "n1", title: "v1.0.0 Build Verified", detail: "Typecheck and ESM declarations emitted with 0 warnings.", time: "2m" },
  { id: "n2", title: "Design Tokens Updated", detail: "Neutral surface mixes calibrated for light and dark schemes.", time: "18m" },
  { id: "n3", title: "Mina Sato replied", detail: "Updated sheet velocity threshold to feel balanced at 120Hz.", time: "1h" },
  { id: "n4", title: "Sync Worker Healthy", detail: "Recovered cleanly after 1 backoff cycle.", time: "3h" },
  { id: "n5", title: "Weekly Digest Ready", detail: "9 articles indexed across Design and Engineering.", time: "1d" },
];

const ACCENTS = [
  { id: "blue", label: "Blue", hex: "#3b82f6" },
  { id: "neutral", label: "Neutral", darkHex: "#e4e4e7", lightHex: "#18181b" },
  { id: "green", label: "Green", hex: "#22c55e" },
  { id: "amber", label: "Amber", hex: "#f59e0b" },
  { id: "red", label: "Red", hex: "#ef4444" },
] as const;

function accentHexFor(id: (typeof ACCENTS)[number]["id"], theme: "dark" | "light"): string {
  const item = ACCENTS.find((a) => a.id === id) ?? ACCENTS[0];
  if ("hex" in item) return item.hex;
  return theme === "light" ? item.lightHex : item.darkHex;
}

function SwipeInboxRow({
  notice,
  onDismiss,
}: {
  notice: InboxNotice;
  onDismiss: (id: string) => void;
}) {
  const swipe = useSwipeDismiss(() => onDismiss(notice.id), {
    directions: ["left", "right"],
    touchAction: "pan-y",
    resetAfterDismiss: false,
  });

  return (
    <div {...swipe.bind} className="cursor-grab active:cursor-grabbing">
      <Surface variant="card" className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-sm font-semibold text-foreground">{notice.title}</div>
            <div className="text-xs leading-relaxed text-muted-foreground">{notice.detail}</div>
          </div>
          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{notice.time}</span>
        </div>
      </Surface>
    </div>
  );
}

export function DemoApp() {
  const [navTab, setNavTab] = useState<NavTab>("discover");
  const [category, setCategory] = useState("all");
  const [workspaceName, setWorkspaceName] = useState("Editorial");

  const [themeMode, setThemeMode] = useState<"dark" | "light">("dark");
  const [accentId, setAccentId] = useState<(typeof ACCENTS)[number]["id"]>("blue");
  const [clarity, setClarity] = useState(100);
  const [noBlur, setNoBlur] = useState(false);
  const [perfMode, setPerfMode] = useState(false);

  const [bookmarks, setBookmarks] = useState<string[]>(["120hz-motion", "translucent-depth"]);
  const [notices, setNotices] = useState<InboxNotice[]>(INITIAL_INBOX);
  const [libraryLoading, setLibraryLoading] = useState(false);

  const [activeArticle, setActiveArticle] = useState<Article | null>(null);
  const [sheetView, setSheetView] = useState<"article" | "author">("article");
  const [sheetImmersive, setSheetImmersive] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useScrollChrome();
  useScrollChromeLock(Boolean(activeArticle) || menuOpen);

  useEffect(() => {
    installUiRuntime();
  }, []);

  const filteredArticles = useMemo(() => {
    if (category === "all") return ARTICLES;
    if (category === "featured") return ARTICLES.filter((a) => a.category === "featured" || a.progress >= 70).slice(0, 3);
    if (category === "engineering") return ARTICLES.filter((a) => a.category === "engineering" || a.category === "systems" || a.category === "architecture");
    if (category === "design") return ARTICLES.filter((a) => a.category === "design" || a.category === "featured" || a.category === "photography");
    const exact = ARTICLES.filter((a) => a.category === category);
    return exact.length > 0 ? exact : ARTICLES.slice(0, 2);
  }, [category]);

  const savedArticles = useMemo(
    () => ARTICLES.filter((a) => bookmarks.includes(a.id)),
    [bookmarks],
  );

  const smoothProgress = useAnimatedNumber(activeArticle?.progress ?? 0);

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

  function toggleBookmark(id: string) {
    setBookmarks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function openArticle(article: Article) {
    setActiveArticle(article);
    setSheetView("article");
    setSheetImmersive(false);
  }

  async function clearInbox() {
    const ok = await uiConfirm({
      title: "Clear all notifications?",
      description: "This removes all unread items from your inbox.",
      confirmText: "Clear",
      destructive: true,
    });
    if (ok) setNotices([]);
  }

  async function renameWorkspace() {
    const next = await uiPrompt({
      title: "Workspace name",
      inputLabel: "Display label",
      defaultValue: workspaceName,
      placeholder: "Editorial",
      required: true,
    });
    if (next) setWorkspaceName(next.trim());
  }

  function simulateLibraryRefresh() {
    setLibraryLoading(true);
    window.setTimeout(() => setLibraryLoading(false), 700);
  }

  return (
    <div className="min-h-dvh pb-28">
      <ConfirmProvider />
      <FrameMonitor enabled defaultOpen={false} />

      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-20 mx-auto flex max-w-lg items-center justify-between gap-3 px-4 pt-3 pb-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 min-w-0">
          <div className="inf-surface-bar flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-primary">
            {workspaceName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-tight">{workspaceName}</div>
            <div className="text-[11px] text-muted-foreground">Reading & Notes</div>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light or dark mode"
            className="inf-surface-bar inf-press inf-focus flex h-[38px] cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-foreground"
          >
            {themeMode === "dark" ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            <span>{themeMode === "dark" ? "Light" : "Dark"}</span>
          </button>
          <button
            type="button"
            onClick={() => setNavTab("inbox")}
            aria-label="Inbox notifications"
            className="inf-surface-bar inf-press inf-focus relative flex size-[38px] cursor-pointer items-center justify-center rounded-full text-foreground"
          >
            <Bell className="size-4" />
            {notices.length > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground tabular-nums">
                {notices.length}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-lg space-y-5 px-4 pt-2">
        {navTab === "discover" && (
          <>
            {/* Horizontally scrolling 9-category SegmentedRail */}
            <SegmentedRail
              value={category}
              onChange={setCategory}
              ariaLabel="Feed categories"
              items={CATEGORIES.map((c) => ({
                id: c.id,
                label: c.label,
                count: c.count,
                accent: c.a ?? null,
                bg: c.anim ? (
                  <AnimatedBg
                    colorA={c.a}
                    colorB={c.b}
                    animation={c.anim}
                    speed={c.anim === "shimmer" ? 5 : 11}
                    opacity={0.92}
                  />
                ) : undefined,
              }))}
            />

            {/* Horizontally scrolling Collections rail with edge resistance + dots */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Collections
                </h2>
                <span className="text-[11px] text-muted-foreground">Scroll sideways</span>
              </div>
              <ScrollRail>
                {COLLECTIONS.map((col) => (
                  <Surface
                    key={col.id}
                    variant="card"
                    className="w-52 shrink-0 p-4 space-y-2 cursor-pointer inf-press"
                    onClick={() => setCategory("all")}
                  >
                    <div className="text-[11px] font-medium text-primary">{col.tag}</div>
                    <div className="text-sm font-semibold leading-snug">{col.title}</div>
                    <div className="text-xs text-muted-foreground">{col.count}</div>
                  </Surface>
                ))}
              </ScrollRail>
            </section>

            {/* Long editorial feed so scrolling activates FloatingDock compaction */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Latest Notes ({filteredArticles.length})
                </h2>
              </div>

              <MotionGroup className="space-y-2.5">
                {filteredArticles.map((article, index) => {
                  const saved = bookmarks.includes(article.id);
                  return (
                    <MotionItem key={article.id} index={index}>
                      <Surface
                        variant="card"
                        className="p-4 space-y-2.5 cursor-pointer inf-press"
                        onClick={() => openArticle(article)}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span className="font-medium capitalize text-primary">
                            {article.category}
                          </span>
                          <span>
                            {article.date} · {article.readMins}m read
                          </span>
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-[15px] font-semibold leading-snug text-foreground">
                            {article.title}
                          </h3>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {article.summary}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-xs text-muted-foreground">{article.author}</span>
                          <button
                            type="button"
                            aria-label={saved ? "Remove bookmark" : "Bookmark article"}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBookmark(article.id);
                            }}
                            className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors inf-focus ${
                              saved
                                ? "bg-primary/15 text-primary"
                                : "text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
                            }`}
                          >
                            <Bookmark className="size-4" fill={saved ? "currentColor" : "none"} />
                          </button>
                        </div>
                      </Surface>
                    </MotionItem>
                  );
                })}
              </MotionGroup>
            </section>
          </>
        )}

        {navTab === "library" && (
          <div className="space-y-4 inf-enter">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-lg font-bold tracking-tight">Saved Library</h1>
                <p className="text-xs text-muted-foreground">
                  {savedArticles.length} bookmarked notes
                </p>
              </div>
              <SurfaceButton size="sm" onClick={simulateLibraryRefresh}>
                <RefreshCw className="size-3.5" />
                Sync
              </SurfaceButton>
            </div>

            {libraryLoading ? (
              <LoadingState variant="rows" count={3} label="Refreshing saved library" />
            ) : savedArticles.length === 0 ? (
              <EmptyState
                icon={FolderHeart}
                title="No saved notes yet"
                hint="Tap the bookmark icon on any article in Discover to keep it here."
                action={
                  <SurfaceButton size="sm" tone="accent" onClick={() => setNavTab("discover")}>
                    Browse Discover
                  </SurfaceButton>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {savedArticles.map((article) => (
                  <Surface
                    key={article.id}
                    variant="card"
                    className="p-4 space-y-2 cursor-pointer inf-press"
                    onClick={() => openArticle(article)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-sm font-semibold text-foreground">
                          {article.title}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {article.author} · {article.readMins}m read
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove bookmark"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleBookmark(article.id);
                        }}
                        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-primary hover:bg-foreground/10"
                      >
                        <Bookmark className="size-4" fill="currentColor" />
                      </button>
                    </div>
                    {article.progress > 0 ? (
                      <ProgressBar value={article.progress} height="thin" label="Read progress" />
                    ) : null}
                  </Surface>
                ))}
              </div>
            )}
          </div>
        )}

        {navTab === "inbox" && (
          <div className="space-y-4 inf-enter">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-lg font-bold tracking-tight">Inbox</h1>
                <p className="text-xs text-muted-foreground">
                  Swipe sideways on any update to dismiss it.
                </p>
              </div>
              {notices.length > 0 ? (
                <SurfaceButton size="sm" onClick={clearInbox}>
                  <Trash2 className="size-3.5" />
                  Clear all
                </SurfaceButton>
              ) : null}
            </div>

            {notices.length === 0 ? (
              <EmptyState
                icon={Bell}
                title="You're caught up"
                hint="New workspace activity and sync notices will appear here."
                action={
                  <SurfaceButton size="sm" onClick={() => setNotices(INITIAL_INBOX)}>
                    Restore sample updates
                  </SurfaceButton>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {notices.map((n) => (
                  <SwipeInboxRow
                    key={n.id}
                    notice={n}
                    onDismiss={(id) => setNotices((prev) => prev.filter((item) => item.id !== id))}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {navTab === "settings" && (
          <div className="space-y-4 inf-enter">
            <div>
              <h1 className="text-lg font-bold tracking-tight">Appearance & Runtime</h1>
              <p className="text-xs text-muted-foreground">
                Live Material, Contrast, and Frame controls.
              </p>
            </div>

            <Surface variant="card" className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Workspace Name</span>
                <SurfaceButton size="sm" onClick={renameWorkspace}>
                  <Pencil className="size-3.5" />
                  {workspaceName}
                </SurfaceButton>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Theme Mode</span>
                <div className="flex gap-1.5">
                  <SurfaceButton
                    size="sm"
                    tone={themeMode === "dark" ? "accent" : "surface"}
                    onClick={() => {
                      setThemeMode("dark");
                      applyAppearance("dark", accentId);
                    }}
                  >
                    Dark
                  </SurfaceButton>
                  <SurfaceButton
                    size="sm"
                    tone={themeMode === "light" ? "accent" : "surface"}
                    onClick={() => {
                      setThemeMode("light");
                      applyAppearance("light", accentId);
                    }}
                  >
                    Light
                  </SurfaceButton>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-sm font-semibold">Accent Color</div>
                <div className="flex flex-wrap gap-2">
                  {ACCENTS.map((a) => {
                    const hex = accentHexFor(a.id, themeMode);
                    const active = accentId === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => selectAccent(a.id)}
                        className={`inf-surface inf-press inf-focus flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
                          active ? "ring-2 ring-primary" : ""
                        }`}
                      >
                        <span
                          className="flex size-3.5 items-center justify-center rounded-full"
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
              </div>
            </Surface>

            <Surface variant="card" className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Surface Clarity</span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {clarity}%
                </span>
              </div>
              <RangeSlider
                ariaLabel="Surface clarity"
                value={clarity}
                min={15}
                max={100}
                onChange={(v) => {
                  setClarity(v);
                  setSurfaceClarity(v / 100);
                }}
              />

              <div className="flex flex-wrap gap-2 pt-1">
                <SurfaceButton
                  size="sm"
                  tone={noBlur ? "accent" : "surface"}
                  onClick={() => {
                    const next = !noBlur;
                    setNoBlur(next);
                    setBlurDisabled(next);
                  }}
                >
                  {noBlur ? "Blur Off" : "Blur On"}
                </SurfaceButton>
                <SurfaceButton
                  size="sm"
                  tone={perfMode ? "accent" : "surface"}
                  onClick={() => {
                    const next = !perfMode;
                    setPerfMode(next);
                    setPerformanceMode(next);
                  }}
                >
                  {perfMode ? "Performance Mode: On" : "Performance Mode: Off"}
                </SurfaceButton>
                <SurfaceButton size="sm" onClick={toggleFrameMonitor}>
                  <Activity className="size-3.5" />
                  FPS Overlay
                </SurfaceButton>
              </div>
            </Surface>
          </div>
        )}
      </main>

      {/* Authentic Scroll-Compacting FloatingDock + Detached Menu Pill */}
      <FloatingDock
        value={navTab}
        onChange={setNavTab}
        items={[
          { id: "discover", label: "Discover", icon: Compass },
          { id: "library", label: "Library", icon: Bookmark, badge: bookmarks.length },
          { id: "inbox", label: "Inbox", icon: Bell, badge: notices.length },
          { id: "settings", label: "Settings", icon: SlidersHorizontal },
        ]}
        moreIcon={Menu}
        moreLabel="Quick options"
        onMoreClick={() => setMenuOpen(true)}
      />

      {/* Quick Appearance Sheet (opened from Detached Menu Pill) */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen} title="Quick Appearance" size="sm">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <SurfaceButton
              size="sm"
              tone={themeMode === "dark" ? "accent" : "surface"}
              onClick={() => {
                setThemeMode("dark");
                applyAppearance("dark", accentId);
              }}
            >
              Dark
            </SurfaceButton>
            <SurfaceButton
              size="sm"
              tone={themeMode === "light" ? "accent" : "surface"}
              onClick={() => {
                setThemeMode("light");
                applyAppearance("light", accentId);
              }}
            >
              Light
            </SurfaceButton>
            <SurfaceButton
              size="sm"
              tone={noBlur ? "accent" : "surface"}
              onClick={() => {
                const next = !noBlur;
                setNoBlur(next);
                setBlurDisabled(next);
              }}
            >
              {noBlur ? "Blur Off" : "Blur On"}
            </SurfaceButton>
            <SurfaceButton
              size="sm"
              tone={perfMode ? "accent" : "surface"}
              onClick={() => {
                const next = !perfMode;
                setPerfMode(next);
                setPerformanceMode(next);
              }}
            >
              {perfMode ? "Perf On" : "Perf Off"}
            </SurfaceButton>
            <SurfaceButton size="sm" onClick={toggleFrameMonitor}>
              <Activity className="size-3.5" />
              FPS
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
                  <span className="size-3 rounded-full" style={{ backgroundColor: hex }} />
                  <span>{a.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Sheet>

      {/* Article Reader Sheet with Author Subview + Immersive Toggle */}
      <Sheet
        open={Boolean(activeArticle)}
        onOpenChange={(open) => {
          if (!open) setActiveArticle(null);
        }}
        immersive={sheetImmersive}
        title={
          activeArticle
            ? sheetView === "article"
              ? activeArticle.category.toUpperCase()
              : activeArticle.author
            : "Reader"
        }
        onBack={sheetView === "author" ? () => setSheetView("article") : undefined}
        scrollResetKey={`${activeArticle?.id}:${sheetView}`}
        footer={
          activeArticle ? (
            <div className="flex items-center gap-2">
              <SurfaceButton
                tone={bookmarks.includes(activeArticle.id) ? "accent" : "surface"}
                size="sm"
                className="flex-1"
                onClick={() => toggleBookmark(activeArticle.id)}
              >
                <Bookmark
                  className="size-4"
                  fill={bookmarks.includes(activeArticle.id) ? "currentColor" : "none"}
                />
                {bookmarks.includes(activeArticle.id) ? "Saved" : "Save"}
              </SurfaceButton>
              <SurfaceButton
                size="sm"
                onClick={() => setSheetImmersive((v) => !v)}
                aria-label={sheetImmersive ? "Exit full screen" : "Full screen reader"}
              >
                {sheetImmersive ? (
                  <Minimize2 className="size-4" />
                ) : (
                  <Maximize2 className="size-4" />
                )}
                {sheetImmersive ? "Compact" : "Full View"}
              </SurfaceButton>
            </div>
          ) : null
        }
      >
        {activeArticle ? (
          sheetView === "article" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <h2 className="text-lg font-bold leading-snug text-foreground">
                  {activeArticle.title}
                </h2>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" /> {activeArticle.readMins}m read
                  </span>
                  <span>{activeArticle.date}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>Reading progress</span>
                  <span className="font-mono tabular-nums">{Math.round(smoothProgress)}%</span>
                </div>
                <ProgressBar value={smoothProgress} height="thin" />
              </div>

              <button
                type="button"
                onClick={() => setSheetView("author")}
                className="inf-surface inf-press inf-focus flex w-full cursor-pointer items-center justify-between rounded-2xl p-3 text-left"
              >
                <div>
                  <div className="text-sm font-semibold text-foreground">{activeArticle.author}</div>
                  <div className="text-xs text-muted-foreground">{activeArticle.authorRole}</div>
                </div>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>

              <div className="space-y-3 text-sm leading-relaxed text-foreground/90">
                {activeArticle.body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <Surface variant="card" className="p-4 space-y-1">
                <div className="text-base font-bold text-foreground">{activeArticle.author}</div>
                <div className="text-xs text-muted-foreground">{activeArticle.authorRole}</div>
              </Surface>
              <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                More from {activeArticle.author}
              </div>
              <div className="space-y-2">
                {ARTICLES.filter((a) => a.author === activeArticle.author).map((a) => (
                  <Surface
                    key={a.id}
                    variant="card"
                    className="p-3.5 cursor-pointer inf-press"
                    onClick={() => {
                      setActiveArticle(a);
                      setSheetView("article");
                    }}
                  >
                    <div className="text-sm font-semibold text-foreground">{a.title}</div>
                    <div className="text-xs text-muted-foreground">{a.readMins}m read</div>
                  </Surface>
                ))}
              </div>
            </div>
          )
        ) : null}
      </Sheet>
    </div>
  );
}
