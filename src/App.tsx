import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Background from "./components/Background";
import { randomTitle, ROLE_OPTIONS, STACK_SUGGESTIONS } from "./lib/titles";
import {
  canvasToBlob,
  clamp,
  downloadBlob,
  ensureFonts,
  fileToImage,
} from "./lib/imageUtils";
import { drawCard, drawPFP } from "./lib/render";
import { cn } from "./utils/cn";

type Format = "pfp" | "card";

const PFP_SIZE = 1200;
const CARD_W = 1080;
const CARD_H = 1350;

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export default function App() {
  const [format, setFormat] = useState<Format>("pfp");
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [imgName, setImgName] = useState("");
  const [scale, setScale] = useState(1);
  const [offX, setOffX] = useState(0);
  const [offY, setOffY] = useState(0);
  const [name, setName] = useState("");
  const [role, setRole] = useState("Builder");
  const [stack, setStack] = useState("");
  const [title, setTitle] = useState(() => randomTitle());
  const [id] = useState(() =>
    Math.random().toString(36).slice(2, 7).toUpperCase(),
  );
  const [fontsReady, setFontsReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [shared, setShared] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(
    null,
  );
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    ensureFonts().then(() => setFontsReady(true));
  }, []);

  // Render to canvas whenever inputs change.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (format === "pfp") {
      canvas.width = PFP_SIZE;
      canvas.height = PFP_SIZE;
      drawPFP(canvas, { img, scale, offX, offY });
    } else {
      canvas.width = CARD_W;
      canvas.height = CARD_H;
      drawCard(canvas, { img, scale, offX, offY, name, role, stack, title, id });
    }
  }, [format, img, scale, offX, offY, name, role, stack, title, id, fontsReady]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const onFile = useCallback(
    async (file: File) => {
      setError(null);
      const lower = file.name.toLowerCase();
      const looksImage =
        file.type.startsWith("image/") ||
        lower.endsWith(".heic") ||
        lower.endsWith(".heif") ||
        lower.endsWith(".jpg") ||
        lower.endsWith(".jpeg") ||
        lower.endsWith(".png") ||
        lower.endsWith(".webp");
      if (!looksImage) {
        setError("Please upload an image — JPG, PNG, WebP or HEIC.");
        return;
      }
      setLoading(true);
      try {
        const image = await fileToImage(file);
        setImg(image);
        setImgName(file.name);
        setScale(1);
        setOffX(0);
        setOffY(0);
        showToast("Photo loaded ✦ drag the preview to reposition");
      } catch {
        setError(
          "Couldn't read that image. Try a JPG or PNG (HEIC works best from an iPhone).",
        );
      } finally {
        setLoading(false);
      }
    },
    [showToast],
  );

  // Paste-to-upload
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          const f = items[i].getAsFile();
          if (f) {
            onFile(f);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [onFile]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!img) return;
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, ox: offX, oy: offY };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    const canvas = canvasRef.current;
    if (!d || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = (e.clientX - d.x) / rect.width;
    const dy = (e.clientY - d.y) / rect.height;
    setOffX(clamp(d.ox - dx * 1.8, -1, 1));
    setOffY(clamp(d.oy - dy * 1.8, -1, 1));
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };

  const caption = useMemo(() => {
    if (format === "pfp") {
      return "Sun's out, frames out 🌅 Locked in my HH Goa 2026 look. See you on the beach — #FrameInGoa";
    }
    const who = name.trim() || "This builder";
    const tech = stack.trim() || "something great";
    return `${who} just secured their Builder ID 🔓 Officially a "${title}" building with ${tech}. HH Goa 2026, let's go 🌴 #FrameInGoa`;
  }, [format, name, stack, title]);

  const handleDownload = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await canvasToBlob(canvas, "image/png");
      downloadBlob(blob, `hhgoa-2026-${format}.png`);
      showToast("Saved! Check your downloads 📥");
    } catch {
      showToast("Export failed — please try again.");
    }
  }, [format, showToast]);

  const handleShare = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const blob = await canvasToBlob(canvas, "image/png");
    const file = new File([blob], `hhgoa-2026-${format}.png`, {
      type: "image/png",
    });

    if (
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({ files: [file], text: caption, title: "HH Goa 2026" });
        setShared(true);
        return;
      } catch {
        /* fall through to intent */
      }
    }
    // Fallback: download image + open pre-filled tweet
    downloadBlob(blob, `hhgoa-2026-${format}.png`);
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    showToast("Tweet opened — attach your saved image & post 🚀");
  }, [caption, format, showToast]);

  const addStack = (s: string) => {
    setStack((prev) => {
      const parts = prev
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.some((p) => p.toLowerCase() === s.toLowerCase())) return prev;
      parts.push(s);
      return parts.join(", ");
    });
  };

  const resetPosition = () => {
    setScale(1);
    setOffX(0);
    setOffY(0);
  };

  return (
    <div className="relative min-h-screen w-full font-sans text-cream">
      <Background />

      {/* Header */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 pt-6 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[conic-gradient(from_140deg,#3dffd5,#ffd23f,#ff7a3d,#ff4fa3,#3dffd5)] shadow-lg shadow-pink/30">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-night font-display text-lg font-bold text-gradient">
              H
            </span>
          </div>
          <div className="leading-tight">
            <p className="font-display text-lg font-bold tracking-tight">
              HH GOA <span className="text-gradient">2026</span>
            </p>
            <p className="font-mono text-[11px] text-cream/55">frame generator</p>
          </div>
        </div>
        <span className="hidden rounded-full border border-cream/15 bg-white/5 px-3 py-1.5 font-mono text-xs text-cream/70 sm:inline">
          #FrameInGoa
        </span>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-5 pt-10 text-center sm:px-8 sm:pt-14">
        <p className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-cream/15 bg-white/5 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-cream/70">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan" /> upload · frame · share
        </p>
        <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
          Build your <span className="text-gradient">HH Goa 2026</span>
          <br className="hidden sm:block" /> frame in seconds
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-balance text-sm text-cream/65 sm:text-base">
          Drop a photo, get a share-ready branded graphic — a profile frame or a
          Builder ID card. Download it or fire it straight to X.
        </p>
      </section>

      {/* Tool */}
      <main className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8">
        <div className="glass rounded-3xl p-4 shadow-2xl shadow-black/40 sm:p-6">
          {/* Format switch */}
          <div className="mb-5 flex justify-center">
            <div className="inline-flex rounded-2xl border border-cream/12 bg-black/25 p-1">
              {(
                [
                  { id: "pfp", label: "PFP Frame", sub: "profile pic" },
                  { id: "card", label: "Builder ID", sub: "shareable card" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setFormat(opt.id)}
                  className={cn(
                    "relative rounded-xl px-4 py-2 text-left transition sm:px-6",
                    format === opt.id
                      ? "bg-[linear-gradient(120deg,#3dffd5,#ff4fa3)] text-ink shadow-lg shadow-pink/30"
                      : "text-cream/70 hover:text-cream",
                  )}
                >
                  <span className="block font-display text-sm font-bold sm:text-base">
                    {opt.label}
                  </span>
                  <span
                    className={cn(
                      "block font-mono text-[10px] uppercase tracking-wider",
                      format === opt.id ? "text-ink/70" : "text-cream/40",
                    )}
                  >
                    {opt.sub}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            {/* CONTROLS */}
            <div className="order-2 space-y-4 lg:order-1">
              {/* Upload / photo state */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.heic,.heif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onFile(f);
                  e.target.value = "";
                }}
              />

              {!img ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  className={cn(
                    "flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition",
                    dragging
                      ? "border-cyan bg-cyan/10"
                      : "border-cream/20 bg-white/5 hover:border-cream/40 hover:bg-white/[0.07]",
                  )}
                >
                  <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[linear-gradient(135deg,#3dffd5,#ff4fa3)] text-ink shadow-lg shadow-pink/30">
                    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <path d="M17 8l-5-5-5 5" />
                      <path d="M12 3v12" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-display text-base font-semibold">
                      {loading ? "Processing…" : "Upload your photo"}
                    </p>
                    <p className="mt-1 font-mono text-xs text-cream/55">
                      tap to browse · drag &amp; drop · paste from clipboard
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-cream/40">
                      JPG · PNG · WebP · HEIC
                    </p>
                  </div>
                </button>
              ) : (
                <div className="rounded-2xl border border-cream/12 bg-white/5 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-cyan/20 text-cyan">✓</span>
                    <p className="truncate font-mono text-xs text-cream/70">{imgName}</p>
                    <div className="ml-auto flex gap-2">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-lg border border-cream/15 px-2.5 py-1 font-mono text-[11px] text-cream/70 transition hover:bg-white/10"
                      >
                        Replace
                      </button>
                      <button
                        onClick={() => {
                          setImg(null);
                          setImgName("");
                          resetPosition();
                        }}
                        className="rounded-lg border border-cream/15 px-2.5 py-1 font-mono text-[11px] text-cream/70 transition hover:bg-white/10"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="font-mono text-[11px] uppercase tracking-wider text-cream/55">
                          Zoom
                        </label>
                        <button
                          onClick={resetPosition}
                          className="font-mono text-[11px] text-cyan hover:underline"
                        >
                          reset
                        </button>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.01}
                        value={scale}
                        onChange={(e) => setScale(Number(e.target.value))}
                        className="hh-range"
                      />
                    </div>
                    <p className="flex items-center gap-1.5 font-mono text-[11px] text-cream/45">
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l3 3 3-3M19 15l3-3-3-3M2 12h20M12 2v20" strokeLinecap="round" />
                      </svg>
                      Drag the preview to reposition your photo
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <p className="rounded-xl border border-pink/40 bg-pink/10 px-3 py-2 text-sm text-pink">
                  {error}
                </p>
              )}

              {/* Card-only fields */}
              {format === "card" && (
                <div className="space-y-4 rounded-2xl border border-cream/12 bg-white/5 p-4">
                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-cream/55">
                      Name
                    </label>
                    <input
                      value={name}
                      maxLength={24}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rhea Kapoor"
                      className="w-full rounded-xl border border-cream/15 bg-black/30 px-3 py-2.5 font-sans text-sm outline-none transition focus:border-cyan"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-cream/55">
                      Role
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {ROLE_OPTIONS.map((r) => (
                        <button
                          key={r}
                          onClick={() => setRole(r)}
                          className={cn(
                            "rounded-full border px-3 py-1.5 font-sans text-xs font-medium transition",
                            role === r
                              ? "border-cyan bg-cyan/20 text-cyan"
                              : "border-cream/15 text-cream/65 hover:bg-white/10",
                          )}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-cream/55">
                      Stack / what you build with
                    </label>
                    <input
                      value={stack}
                      maxLength={40}
                      onChange={(e) => setStack(e.target.value)}
                      placeholder="e.g. TypeScript, React, tRPC"
                      className="mb-2 w-full rounded-xl border border-cream/15 bg-black/30 px-3 py-2.5 font-mono text-sm outline-none transition focus:border-cyan"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {STACK_SUGGESTIONS.map((s) => (
                        <button
                          key={s}
                          onClick={() => addStack(s)}
                          className="rounded-md border border-cream/12 bg-white/5 px-2 py-1 font-mono text-[11px] text-cream/60 transition hover:border-cyan/50 hover:text-cyan"
                        >
                          + {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-cream/55">
                      Builder title
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 rounded-xl border border-cream/15 bg-black/30 px-3 py-2.5 font-display text-sm font-semibold text-gradient">
                        {title}
                      </div>
                      <button
                        onClick={() => setTitle((t) => randomTitle(t))}
                        title="Shuffle title"
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-cream/15 bg-white/5 transition hover:border-cyan/60 hover:text-cyan"
                      >
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M16 3h5v5" />
                          <path d="M4 20L21 3" />
                          <path d="M21 16v5h-5" />
                          <path d="M15 15l6 6" />
                          <path d="M4 4l5 5" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="space-y-2.5 pt-1">
                <button
                  onClick={handleShare}
                  disabled={!img}
                  className="btn-glow flex w-full items-center justify-center gap-2.5 rounded-xl bg-[linear-gradient(120deg,#3dffd5,#ffd23f_40%,#ff7a3d_60%,#ff4fa3)] py-3.5 font-display text-sm font-bold text-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <XLogo className="h-4 w-4" />
                  {shared ? "Shared! Share again?" : "Share to X"}
                </button>
                <div className="flex gap-2.5">
                  <button
                    onClick={handleDownload}
                    disabled={!img}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-cream/20 bg-white/5 py-3 font-display text-sm font-semibold transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <path d="M7 10l5 5 5-5" />
                      <path d="M12 15V3" />
                    </svg>
                    Download PNG
                  </button>
                  <CopyButton caption={caption} onToast={showToast} />
                </div>
                <p className="pt-0.5 text-center font-mono text-[11px] text-cream/40">
                  {navSupportsFileShare()
                    ? "On mobile, Share opens your apps with the image attached."
                    : "We'll save the image & open a pre-filled tweet for you."}
                </p>
              </div>
            </div>

            {/* PREVIEW */}
            <div className="order-1 lg:order-2 lg:sticky lg:top-6 lg:self-start">
              <div className="relative">
                <div className="absolute -inset-3 -z-10 rounded-[2rem] bg-[conic-gradient(from_120deg,rgba(61,255,213,0.25),rgba(255,79,163,0.25),rgba(255,210,63,0.25),rgba(61,255,213,0.25))] opacity-70 blur-xl" />
                <div
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                  className={cn(
                    "touch-none overflow-hidden rounded-2xl border border-cream/15 bg-black/30 shadow-2xl shadow-black/50",
                    img ? "cursor-grab active:cursor-grabbing" : "",
                  )}
                >
                  <canvas
                    ref={canvasRef}
                    className="block h-auto w-full"
                  />
                  {loading && (
                    <div className="absolute inset-0 grid place-items-center bg-night/60 backdrop-blur-sm">
                      <div className="h-10 w-10 animate-spin rounded-full border-2 border-cream/20 border-t-cyan" />
                    </div>
                  )}
                </div>
              </div>
              <p className="mt-3 text-center font-mono text-[11px] text-cream/40">
                {format === "pfp" ? "1200 × 1200 · perfect for your X PFP" : "1080 × 1350 · sized for the X timeline"}
              </p>
            </div>
          </div>
        </div>

        {/* How it works */}
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            {
              n: "01",
              t: "Upload",
              d: "Any photo, any aspect ratio. Portrait, landscape, off-center — we fit it.",
            },
            {
              n: "02",
              t: "Frame it",
              d: "Pick a PFP frame or Builder ID. Drag to position, zoom to taste.",
            },
            {
              n: "03",
              t: "Share to X",
              d: "Download a real PNG or post it with a pre-written #FrameInGoa caption.",
            },
          ].map((s) => (
            <div
              key={s.n}
              className="glass rounded-2xl p-4"
            >
              <p className="font-mono text-xs text-cyan">{s.n}</p>
              <p className="mt-1 font-display text-base font-bold">{s.t}</p>
              <p className="mt-1 text-sm text-cream/60">{s.d}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-cream/10 py-6 text-center">
        <p className="font-mono text-[11px] text-cream/40">
          Made for HH Goa 2026 · runs entirely in your browser · #FrameInGoa
        </p>
      </footer>

      {/* Toast */}
      {toast && (
        <div className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-4 animate-rise">
          <div className="glass rounded-full px-4 py-2.5 font-mono text-xs text-cream shadow-xl">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

function navSupportsFileShare(): boolean {
  return (
    typeof navigator.canShare === "function" &&
    typeof navigator.share === "function"
  );
}

function CopyButton({
  caption,
  onToast,
}: {
  caption: string;
  onToast: (m: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(caption);
          setCopied(true);
          onToast("Caption copied to clipboard 📋");
          setTimeout(() => setCopied(false), 2000);
        } catch {
          onToast("Couldn't copy — long-press to select.");
        }
      }}
      className="flex items-center justify-center gap-2 rounded-xl border border-cream/20 bg-white/5 px-4 py-3 font-display text-sm font-semibold transition hover:bg-white/10"
      title="Copy the tweet caption"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="9" y="9" width="13" height="13" rx="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </svg>
      {copied ? "Copied" : "Caption"}
    </button>
  );
}
