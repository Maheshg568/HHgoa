// Canvas rendering for the HH Goa 2026 PFP frame and Builder ID card.
import { drawImageCover, mulberry32, roundRectPath } from "./imageUtils";

export const BRAND = {
  night: "#0d0620",
  grape: "#1b0b3a",
  purple: "#4a1d8a",
  magenta: "#c01f86",
  pink: "#ff4fa3",
  orange: "#ff7a3d",
  amber: "#ffb627",
  yellow: "#ffd23f",
  teal: "#0bb6c9",
  ocean: "#0a5f74",
  cyan: "#3dffd5",
  ink: "#160a2e",
  cream: "#fff6e6",
  white: "#ffffff",
} as const;

const FONT_DISPLAY = '"Space Grotesk", system-ui, sans-serif';
const FONT_SANS = '"Inter", system-ui, sans-serif';
const FONT_MONO = '"Space Mono", ui-monospace, monospace';

function sunset(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  _w: number,
  h: number,
): CanvasGradient {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, BRAND.night);
  g.addColorStop(0.24, BRAND.purple);
  g.addColorStop(0.48, BRAND.magenta);
  g.addColorStop(0.7, BRAND.orange);
  g.addColorStop(0.86, BRAND.amber);
  g.addColorStop(1, BRAND.yellow);
  return g;
}

function ring(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): CanvasGradient {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, BRAND.cyan);
  g.addColorStop(0.45, BRAND.pink);
  g.addColorStop(1, BRAND.amber);
  return g;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  roundRectPath(ctx, x, y, w, h, r);
}

/* ----------------------------- Decorations ------------------------------ */

function drawRetroSun(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
): void {
  ctx.save();
  const glow = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 1.8);
  glow.addColorStop(0, "rgba(255,210,63,0.55)");
  glow.addColorStop(1, "rgba(255,210,63,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2);
  ctx.fill();

  const disc = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  disc.addColorStop(0, "#ffe9a8");
  disc.addColorStop(0.5, BRAND.yellow);
  disc.addColorStop(1, BRAND.orange);
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "rgba(180,52,24,0.5)";
  const stripes: [number, number][] = [
    [0.58, 0.045],
    [0.67, 0.055],
    [0.76, 0.07],
    [0.85, 0.085],
    [0.93, 0.1],
  ];
  for (const [p, t] of stripes) {
    ctx.fillRect(cx - r, cy - r + 2 * r * p, 2 * r, 2 * r * t);
  }
  ctx.restore();
  ctx.restore();
}

function drawFrond(
  ctx: CanvasRenderingContext2D,
  ang: number,
  len: number,
  w: number,
): void {
  ctx.save();
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.28, -w, len * 0.72, w * 0.7, len, w * 0.15);
  ctx.bezierCurveTo(len * 0.7, -w * 0.5, len * 0.26, -w * 1.7, 0, 0);
  ctx.fill();
  ctx.restore();
}

function drawPalm(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.05;
  ctx.lineCap = "round";

  const topX = size * 0.02;
  const topY = -size * 0.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-size * 0.1, -size * 0.34, topX, topY);
  ctx.stroke();

  ctx.translate(topX, topY);
  const N = 9;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const ang = -Math.PI / 2 + (t - 0.5) * Math.PI * 1.18;
    drawFrond(ctx, ang, size * (0.34 + (i % 2 ? 0.07 : 0)), size * 0.06);
  }
  ctx.restore();
}

function drawWaves(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  color: string,
  lines = 3,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = w * 0.004;
  for (let j = 0; j < lines; j++) {
    ctx.globalAlpha = 0.45 - j * 0.12;
    ctx.beginPath();
    const yy = y + j * w * 0.022;
    ctx.moveTo(x, yy);
    for (let i = 0; i <= 24; i++) {
      const xx = x + (i / 24) * w;
      ctx.lineTo(xx, yy + Math.sin(i * 0.85 + j * 1.3) * w * 0.007);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawStars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
): void {
  const rng = mulberry32(seed);
  ctx.save();
  ctx.fillStyle = "#fff6e6";
  for (let i = 0; i < 46; i++) {
    const sx = x + rng() * w;
    const sy = y + rng() * h;
    const sr = rng() * 1.6 + 0.4;
    ctx.globalAlpha = rng() * 0.6 + 0.2;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
): void {
  const rng = mulberry32(seed);
  let cx = x;
  ctx.save();
  while (cx < x + w) {
    const bw = 1 + Math.floor(rng() * 4);
    ctx.fillStyle = `rgba(255,246,230,${0.55 + rng() * 0.45})`;
    ctx.fillRect(cx, y, bw, h);
    cx += bw + 1 + Math.floor(rng() * 3);
  }
  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.42;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.24);
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = r * 0.03;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();
  drawStar(ctx, 0, r * 0.06, r * 0.3, color);
  ctx.fillStyle = color;
  ctx.font = `700 ${r * 0.3}px ${FONT_DISPLAY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("APPROVED", 0, -r * 0.46);
  ctx.font = `400 ${r * 0.2}px ${FONT_MONO}`;
  ctx.fillText("GOA · 2026", 0, r * 0.5);
  ctx.restore();
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  start: number,
  min: number,
  font: (s: number) => string,
): number {
  let s = start;
  ctx.font = font(s);
  while (ctx.measureText(text).width > maxW && s > min) {
    s -= 2;
    ctx.font = font(s);
  }
  return s;
}

/* ------------------------------ PFP Frame ------------------------------- */

export interface PFPParams {
  img: HTMLImageElement | null;
  scale: number;
  offX: number;
  offY: number;
}

export function drawPFP(canvas: HTMLCanvasElement, p: PFPParams): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const S = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, S, H);

  // Photo / placeholder
  if (p.img) {
    drawImageCover(ctx, p.img, 0, 0, S, H, {
      scale: p.scale,
      offX: p.offX,
      offY: p.offY,
    });
  } else {
    ctx.fillStyle = sunset(ctx, 0, 0, S, H);
    ctx.fillRect(0, 0, S, H);
    drawStars(ctx, 0, 0, S, S * 0.42, 7);
    drawRetroSun(ctx, S / 2, S * 0.34, S * 0.17);
    drawPalm(ctx, S * 0.16, S, S * 0.5, "rgba(13,6,32,0.85)");
    drawPalm(ctx, S * 0.9, S, S * 0.42, "rgba(13,6,32,0.8)");
  }

  // Legibility gradients
  let g = ctx.createLinearGradient(0, 0, 0, S * 0.4);
  g.addColorStop(0, "rgba(13,6,32,0.7)");
  g.addColorStop(1, "rgba(13,6,32,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S * 0.4);

  g = ctx.createLinearGradient(0, S * 0.55, 0, S);
  g.addColorStop(0, "rgba(13,6,32,0)");
  g.addColorStop(1, "rgba(13,6,32,0.85)");
  ctx.fillStyle = g;
  ctx.fillRect(0, S * 0.55, S, S * 0.45);

  // Frame ring + hairline
  const inset = S * 0.036;
  ctx.lineWidth = S * 0.012;
  ctx.strokeStyle = ring(ctx, inset, inset, S - inset * 2, S - inset * 2);
  roundRect(ctx, inset, inset, S - inset * 2, S - inset * 2, S * 0.05);
  ctx.stroke();

  const inner = inset + S * 0.014;
  ctx.lineWidth = S * 0.003;
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  roundRect(ctx, inner, inner, S - inner * 2, S - inner * 2, S * 0.042);
  ctx.stroke();

  // Corner ticks
  drawCornerTicks(ctx, inset, S);

  // Top overline
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${S * 0.028}px ${FONT_MONO}`;
  ctx.fillStyle = BRAND.cream;
  ctx.fillText("BUILDER PASS", S / 2, S * 0.072);
  ctx.font = `400 ${S * 0.022}px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(255,246,230,0.8)";
  ctx.fillText("15.3°N  74.1°E · GOA, INDIA", S / 2, S * 0.105);

  // Bottom bar
  drawPFPBar(ctx, S);
}

function drawCornerTicks(
  ctx: CanvasRenderingContext2D,
  inset: number,
  S: number,
): void {
  const len = S * 0.04;
  const off = inset + S * 0.022;
  ctx.save();
  ctx.strokeStyle = BRAND.cyan;
  ctx.lineWidth = S * 0.006;
  ctx.lineCap = "round";
  const corners: [number, number, number, number][] = [
    [off, off, 1, 1],
    [S - off, off, -1, 1],
    [off, S - off, 1, -1],
    [S - off, S - off, -1, -1],
  ];
  for (const [x, y, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + dx * len, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPFPBar(ctx: CanvasRenderingContext2D, S: number): void {
  const barH = S * 0.135;
  const barY = S - S * 0.13 - barH / 2;
  const barX = S * 0.06;
  const barW = S - barX * 2;
  const r = barH * 0.32;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = S * 0.03;
  ctx.shadowOffsetY = S * 0.006;
  ctx.fillStyle = "rgba(13,6,32,0.78)";
  roundRect(ctx, barX, barY, barW, barH, r);
  ctx.fill();
  ctx.restore();

  // gradient top edge
  ctx.lineWidth = S * 0.004;
  ctx.strokeStyle = ring(ctx, barX, barY, barW, barH);
  roundRect(ctx, barX, barY, barW, barH, r);
  ctx.stroke();

  const cy = barY + barH / 2;

  // sun glyph (clean disc)
  const sgx = barX + barH * 0.55;
  const sr = barH * 0.24;
  const sg = ctx.createRadialGradient(
    sgx - sr * 0.3,
    cy - sr * 0.3,
    sr * 0.1,
    sgx,
    cy,
    sr,
  );
  sg.addColorStop(0, "#ffe9a8");
  sg.addColorStop(1, BRAND.orange);
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sgx, cy, sr, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = S * 0.004;
  ctx.strokeStyle = "rgba(255,246,230,0.7)";
  ctx.stroke();

  // wordmark
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = BRAND.cream;
  const word = "HH GOA";
  ctx.font = `700 ${barH * 0.46}px ${FONT_DISPLAY}`;
  const ww = ctx.measureText(word).width;
  const wx = sgx + barH * 0.42;
  ctx.fillText(word, wx, cy);

  // 2026 chip
  const chipX = wx + ww + barH * 0.28;
  const chipW = barH * 0.78;
  ctx.font = `700 ${barH * 0.28}px ${FONT_MONO}`;
  ctx.fillStyle = ring(ctx, chipX, cy - barH * 0.2, chipW, barH * 0.4);
  roundRect(ctx, chipX, cy - barH * 0.2, chipW, barH * 0.4, barH * 0.1);
  ctx.fill();
  ctx.fillStyle = BRAND.ink;
  ctx.textAlign = "center";
  ctx.fillText("2026", chipX + chipW / 2, cy);

  // hashtag
  ctx.textAlign = "right";
  ctx.fillStyle = BRAND.cyan;
  ctx.font = `700 ${barH * 0.27}px ${FONT_MONO}`;
  ctx.fillText("#FrameInGoa", barX + barW - barH * 0.35, cy);
}

/* ----------------------------- Builder ID ------------------------------- */

export interface CardParams {
  img: HTMLImageElement | null;
  scale: number;
  offX: number;
  offY: number;
  name: string;
  role: string;
  stack: string;
  title: string;
  id: string;
}

export function drawCard(canvas: HTMLCanvasElement, p: CardParams): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  // Background
  ctx.fillStyle = sunset(ctx, 0, 0, W, H);
  ctx.fillRect(0, 0, W, H);
  drawStars(ctx, 0, 0, W, H * 0.34, 21);
  drawRetroSun(ctx, W / 2, H * 0.2, H * 0.13);
  // ocean band at bottom
  const og = ctx.createLinearGradient(0, H * 0.78, 0, H);
  og.addColorStop(0, "rgba(11,182,201,0)");
  og.addColorStop(1, BRAND.ocean);
  ctx.fillStyle = og;
  ctx.fillRect(0, H * 0.78, W, H * 0.22);
  drawWaves(ctx, 0, H * 0.82, W, "rgba(255,246,230,0.5)", 3);
  drawPalm(ctx, W * 0.04, H * 0.92, H * 0.26, "rgba(13,6,32,0.82)");
  drawPalm(ctx, W * 0.98, H * 0.95, H * 0.22, "rgba(13,6,32,0.7)");

  // depth overlay for text legibility in the lower half
  const leg = ctx.createLinearGradient(0, H * 0.5, 0, H);
  leg.addColorStop(0, "rgba(13,6,32,0)");
  leg.addColorStop(0.45, "rgba(13,6,32,0.2)");
  leg.addColorStop(1, "rgba(13,6,32,0.42)");
  ctx.fillStyle = leg;
  ctx.fillRect(0, H * 0.5, W, H * 0.5);

  // Frame ring
  const inset = W * 0.034;
  ctx.lineWidth = W * 0.012;
  ctx.strokeStyle = ring(ctx, inset, inset, W - inset * 2, H - inset * 2);
  roundRect(ctx, inset, inset, W - inset * 2, H - inset * 2, W * 0.05);
  ctx.stroke();
  const inner = inset + W * 0.014;
  ctx.lineWidth = W * 0.003;
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  roundRect(ctx, inner, inner, W - inner * 2, H - inner * 2, W * 0.042);
  ctx.stroke();

  // Lanyard slot
  const slotW = W * 0.16;
  const slotH = W * 0.028;
  const slotX = W / 2 - slotW / 2;
  const slotY = inset + W * 0.045;
  ctx.fillStyle = "rgba(13,6,32,0.55)";
  roundRect(ctx, slotX, slotY, slotW, slotH, slotH / 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.arc(W / 2, slotY + slotH / 2, slotH * 0.28, 0, Math.PI * 2);
  ctx.fill();

  // Header (shadow keeps it legible over the sun)
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(13,6,32,0.6)";
  ctx.shadowBlur = W * 0.012;
  ctx.fillStyle = BRAND.cyan;
  ctx.font = `700 ${W * 0.03}px ${FONT_MONO}`;
  ctx.fillText("BUILDER ID", W / 2, H * 0.1);

  const wsize = fitFont(
    ctx,
    "HH GOA 2026",
    W * 0.76,
    W * 0.12,
    34,
    (s) => `700 ${s}px ${FONT_DISPLAY}`,
  );
  ctx.font = `700 ${wsize}px ${FONT_DISPLAY}`;
  const p1 = "HH GOA";
  const p2 = "2026";
  const w1 = ctx.measureText(p1).width;
  const w2 = ctx.measureText(p2).width;
  const gap = wsize * 0.24;
  const total = w1 + gap + w2;
  const sx = W / 2 - total / 2;
  ctx.textAlign = "left";
  ctx.fillStyle = BRAND.cream;
  ctx.fillText(p1, sx, H * 0.16);
  ctx.fillStyle = BRAND.cyan;
  ctx.fillText(p2, sx + w1 + gap, H * 0.16);
  ctx.restore();

  // Photo window (squircle-ish rounded rect)
  const pw = W * 0.34;
  const ph = pw;
  const px = W / 2 - pw / 2;
  const py = H * 0.225;
  const pr = pw * 0.18;

  // photo glow
  ctx.save();
  ctx.shadowColor = "rgba(255,79,163,0.55)";
  ctx.shadowBlur = W * 0.06;
  ctx.fillStyle = BRAND.grape;
  roundRect(ctx, px, py, pw, ph, pr);
  ctx.fill();
  ctx.restore();

  if (p.img) {
    drawImageCover(ctx, p.img, px, py, pw, ph, {
      scale: p.scale,
      offX: p.offX,
      offY: p.offY,
      radius: pr,
    });
  } else {
    ctx.save();
    roundRect(ctx, px, py, pw, ph, pr);
    ctx.clip();
    ctx.fillStyle = sunset(ctx, px, py, pw, ph);
    ctx.fillRect(px, py, pw, ph);
    drawStars(ctx, px, py, pw, ph * 0.6, 33);
    drawRetroSun(ctx, px + pw / 2, py + ph * 0.42, pw * 0.2);
    ctx.fillStyle = "rgba(255,246,230,0.85)";
    ctx.font = `700 ${pw * 0.085}px ${FONT_DISPLAY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("YOUR PHOTO", px + pw / 2, py + ph * 0.78);
    ctx.restore();
  }

  // gradient ring around photo
  ctx.lineWidth = W * 0.014;
  ctx.strokeStyle = ring(ctx, px, py, pw, ph);
  roundRect(ctx, px - W * 0.007, py - W * 0.007, pw + W * 0.014, ph + W * 0.014, pr + W * 0.007);
  ctx.stroke();

  // photo corner tag
  const tagW = W * 0.2;
  const tagH = W * 0.052;
  ctx.fillStyle = BRAND.cyan;
  roundRect(ctx, px + pw - tagW - W * 0.02, py + ph - tagH - W * 0.02, tagW, tagH, tagH * 0.4);
  ctx.fill();
  ctx.fillStyle = BRAND.ink;
  ctx.font = `700 ${W * 0.026}px ${FONT_MONO}`;
  ctx.textAlign = "center";
  ctx.fillText("✦ BUILDER", px + pw - tagW / 2 - W * 0.02, py + ph - tagH / 2 - W * 0.02);

  // Name
  const nameText = (p.name || "YOUR NAME").toUpperCase();
  const nameY = H * 0.555;
  const nsize = fitFont(
    ctx,
    nameText,
    W * 0.82,
    W * 0.1,
    26,
    (s) => `700 ${s}px ${FONT_DISPLAY}`,
  );
  ctx.font = `700 ${nsize}px ${FONT_DISPLAY}`;
  ctx.fillStyle = BRAND.cream;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(nameText, W / 2, nameY);

  // Title pill
  const titleY = H * 0.635;
  ctx.font = `700 ${W * 0.052}px ${FONT_DISPLAY}`;
  const tw = ctx.measureText(p.title).width;
  const padX = W * 0.05;
  const pillW = tw + padX * 2 + W * 0.06;
  const pillH = W * 0.092;
  const pillX = W / 2 - pillW / 2;
  ctx.fillStyle = ring(ctx, pillX, titleY - pillH / 2, pillW, pillH);
  roundRect(ctx, pillX, titleY - pillH / 2, pillW, pillH, pillH / 2);
  ctx.fill();
  drawStar(ctx, pillX + padX + W * 0.012, titleY, W * 0.018, BRAND.ink);
  ctx.fillStyle = BRAND.ink;
  ctx.textAlign = "left";
  ctx.fillText(p.title, pillX + padX + W * 0.04, titleY);

  // Role + Stack block
  const blockY = H * 0.715;
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,246,230,0.62)";
  ctx.font = `700 ${W * 0.028}px ${FONT_MONO}`;
  ctx.fillText("ROLE", W / 2, blockY);
  ctx.fillStyle = BRAND.cream;
  const rsize = fitFont(
    ctx,
    p.role,
    W * 0.8,
    W * 0.05,
    20,
    (s) => `600 ${s}px ${FONT_SANS}`,
  );
  ctx.font = `600 ${rsize}px ${FONT_SANS}`;
  ctx.fillText(p.role, W / 2, blockY + W * 0.052);

  const stackY = H * 0.8;
  ctx.fillStyle = "rgba(255,246,230,0.62)";
  ctx.font = `700 ${W * 0.028}px ${FONT_MONO}`;
  ctx.fillText("BUILDING WITH", W / 2, stackY);
  ctx.fillStyle = BRAND.cyan;
  const stack = p.stack || "—";
  const ssize = fitFont(
    ctx,
    stack,
    W * 0.8,
    W * 0.05,
    18,
    (s) => `400 ${s}px ${FONT_MONO}`,
  );
  ctx.font = `400 ${ssize}px ${FONT_MONO}`;
  ctx.fillText(stack, W / 2, stackY + W * 0.052);

  // Bottom band
  const bandH = H * 0.088;
  const bandY = H - inset - W * 0.014 - bandH;
  const bandX = inset + W * 0.014;
  const bandW = W - bandX * 2;
  ctx.save();
  ctx.fillStyle = "rgba(13,6,32,0.6)";
  roundRect(ctx, bandX, bandY, bandW, bandH, W * 0.04);
  ctx.fill();
  ctx.lineWidth = W * 0.003;
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  roundRect(ctx, bandX, bandY, bandW, bandH, W * 0.04);
  ctx.stroke();
  ctx.restore();

  // barcode + id (left)
  const bcPad = bandW * 0.05;
  drawBarcode(ctx, bandX + bcPad, bandY + bandH * 0.22, bandW * 0.32, bandH * 0.3, 99);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(255,246,230,0.7)";
  ctx.font = `400 ${W * 0.03}px ${FONT_MONO}`;
  ctx.fillText(`ID · ${p.id}`, bandX + bcPad, bandY + bandH * 0.74);

  // hashtag (right)
  ctx.textAlign = "right";
  ctx.fillStyle = BRAND.cyan;
  ctx.font = `700 ${W * 0.034}px ${FONT_MONO}`;
  ctx.fillText("#FrameInGoa", bandX + bandW - bcPad, bandY + bandH * 0.34);
  ctx.fillStyle = "rgba(255,246,230,0.62)";
  ctx.font = `400 ${W * 0.026}px ${FONT_MONO}`;
  ctx.fillText("HH GOA · 2026", bandX + bandW - bcPad, bandY + bandH * 0.62);

  // approval stamp
  drawStamp(ctx, bandX + bandW * 0.5, bandY + bandH * 0.5, bandH * 0.36, "rgba(61,255,213,0.85)");
}
