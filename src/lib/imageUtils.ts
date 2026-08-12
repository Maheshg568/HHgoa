// Image loading, cropping and small canvas helpers.

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Seeded PRNG so generated textures (stars, barcode) are stable per render. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = src;
  });
}

function isHeic(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  return (
    name.endsWith(".heic") ||
    name.endsWith(".heif") ||
    type.includes("heic") ||
    type.includes("heif")
  );
}

/**
 * Convert an uploaded File into a decoded HTMLImageElement.
 * Tries the browser's native decoder first (this already handles HEIC on iOS
 * Safari + all jpg/png/webp everywhere). If that fails for a HEIC file, it
 * falls back to the heic2any library for cross-browser HEIC support.
 */
export async function fileToImage(file: File): Promise<HTMLImageElement> {
  const nativeUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(nativeUrl);
    // Some browsers happily "load" a 0x0 image for unsupported types.
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      URL.revokeObjectURL(nativeUrl);
      return img;
    }
    throw new Error("Empty decode");
  } catch {
    URL.revokeObjectURL(nativeUrl);
  }

  if (isHeic(file)) {
    const heic2any = (await import("heic2any")).default;
    const converted = (await heic2any({
      blob: file,
      toType: "image/jpeg",
      quality: 0.92,
    })) as Blob;
    const convUrl = URL.createObjectURL(converted);
    try {
      const img = await loadImage(convUrl);
      return img;
    } finally {
      URL.revokeObjectURL(convUrl);
    }
  }

  throw new Error("Unsupported image format");
}

export interface CoverOptions {
  scale?: number;
  offX?: number;
  offY?: number;
  radius?: number;
}

/**
 * Draw an image into a rectangle using object-fit: cover semantics, with
 * optional zoom (scale >= 1) and pan (offX/offY in -1..1). Handles portrait,
 * landscape and off-center crops without distorting the subject.
 */
export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: CoverOptions = {},
): void {
  const scale = Math.max(1, opts.scale ?? 1);
  const offX = clamp(opts.offX ?? 0, -1, 1);
  const offY = clamp(opts.offY ?? 0, -1, 1);

  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const ir = iw / ih;
  const br = w / h;

  let baseSW: number;
  let baseSH: number;
  if (ir > br) {
    baseSH = ih;
    baseSW = baseSH * br;
  } else {
    baseSW = iw;
    baseSH = baseSW / br;
  }

  const sw = baseSW / scale;
  const sh = baseSH / scale;
  const halfSW = sw / 2;
  const halfSH = sh / 2;

  let cx = iw / 2 + offX * (iw / 2 - halfSW);
  let cy = ih / 2 + offY * (ih / 2 - halfSH);
  cx = clamp(cx, halfSW, iw - halfSW);
  cy = clamp(cy, halfSH, ih - halfSH);

  ctx.save();
  if (opts.radius && opts.radius > 0) {
    roundRectPath(ctx, x, y, w, h, opts.radius);
    ctx.clip();
  }
  ctx.drawImage(img, cx - halfSW, cy - halfSH, sw, sh, x, y, w, h);
  ctx.restore();
}

/** Cross-browser rounded-rectangle path helper. */
export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** Ensure web fonts are ready before drawing text onto a canvas. */
export async function ensureFonts(): Promise<void> {
  const fontset = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (!fontset) return;
  const specs = [
    '700 48px "Space Grotesk"',
    '400 48px "Space Grotesk"',
    '500 48px "Inter"',
    '700 48px "Inter"',
    '700 48px "Space Mono"',
    '400 48px "Space Mono"',
  ];
  try {
    await Promise.all(specs.map((s) => fontset.load(s)));
    await fontset.ready;
  } catch {
    /* ignore — fall back to system fonts */
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type = "image/png",
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas export failed"));
      },
      type,
      quality,
    );
  });
}
