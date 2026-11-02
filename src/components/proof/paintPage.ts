/** Paints a design page onto a canvas for the 3D proof, following the same
 * layout rules as the HTML editor (top-aligned wrapped text, shared shape paths). */
import { fonts, type Layer, type Page } from "@/lib/design-model";
import { monthCells, shapePath } from "@/components/editor/geometry";

/** Loads images once and tells listeners when one arrives, so faces can repaint. */
export class ImageCache {
  private images = new Map<string, HTMLImageElement>();
  private listeners = new Set<() => void>();
  get(src: string) {
    let img = this.images.get(src);
    if (!img) {
      img = new Image();
      img.decoding = "async";
      img.onload = () => this.listeners.forEach((l) => l());
      img.src = src;
      this.images.set(src, img);
    }
    return img.complete && img.naturalWidth ? img : null;
  }
  onLoad(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

type Ctx = CanvasRenderingContext2D;
function font(l: { font: keyof typeof fonts }, size: number, weight: number, italic = false) {
  return `${italic ? "italic " : ""}${weight} ${size}px ${fonts[l.font].stack}`;
}
/** Word-wraps like CSS `pre-wrap; overflow-wrap: break-word`. */
function wrap(ctx: Ctx, text: string, width: number) {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/(\s+)/)) {
      const next = line + word;
      if (line && ctx.measureText(next).width > width && word.trim()) {
        out.push(line.trimEnd());
        line = word.trimStart();
      } else line = next;
      // Break single words wider than the box.
      while (ctx.measureText(line).width > width && line.length > 1) {
        let cut = line.length - 1;
        while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > width) cut--;
        out.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    out.push(line);
  }
  return out;
}

function drawLayer(ctx: Ctx, l: Layer, k: number, images: ImageCache) {
  const w = l.w * k, h = l.h * k;
  ctx.save();
  ctx.globalAlpha *= l.opacity;
  ctx.translate((l.x + l.w / 2) * k, (l.y + l.h / 2) * k);
  if (l.rotation) ctx.rotate((l.rotation * Math.PI) / 180);
  ctx.translate(-w / 2, -h / 2);
  if (l.type === "text") {
    const size = l.size * k;
    ctx.font = font(l, size, l.weight, l.italic);
    ctx.fillStyle = l.color;
    ctx.textBaseline = "middle";
    ctx.textAlign = l.align;
    if ("letterSpacing" in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${l.letterSpacing * size}px`;
    const x = l.align === "left" ? 0 : l.align === "right" ? w : w / 2;
    wrap(ctx, l.uppercase ? l.text.toUpperCase() : l.text, w + 0.5).forEach((line, i) => ctx.fillText(line, x, (i + 0.5) * size * l.lineHeight));
  } else if (l.type === "shape") {
    const path = new Path2D(shapePath(l.shape, w, h, l.radius * k));
    ctx.fillStyle = l.fill;
    ctx.fill(path);
    if (l.strokeWidth) {
      ctx.strokeStyle = l.stroke;
      ctx.lineWidth = l.strokeWidth * k;
      ctx.stroke(path);
    }
  } else if (l.type === "image") {
    ctx.beginPath();
    if (l.mask === "circle") ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    else ctx.roundRect(0, 0, w, h, Math.min(l.radius * k, w / 2, h / 2));
    ctx.clip();
    const img = l.src ? images.get(l.src) : null;
    if (!img) {
      ctx.fillStyle = "#e5e5ea";
      ctx.fillRect(0, 0, w, h);
    } else {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const s = l.fit === "cover" ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
      const dw = iw * s, dh = ih * s;
      const dx = (w - dw) * (l.focusX / 100), dy = (h - dh) * (l.focusY / 100);
      if (l.flipX) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(img, l.flipX ? w - dx - dw : dx, dy, dw, dh);
    }
  } else {
    const g = monthCells(l.year, l.month, w, h);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    g.header.forEach((c) => {
      ctx.font = font(l, g.ch * 0.36, 700);
      ctx.fillStyle = c.sunday ? l.accent : l.color;
      ctx.globalAlpha = l.opacity * (c.sunday ? 1 : 0.55);
      ctx.fillText(c.label, c.x, c.y);
    });
    ctx.globalAlpha = l.opacity;
    g.days.forEach((d) => {
      if (d.holiday) {
        ctx.fillStyle = l.accent;
        ctx.globalAlpha = l.opacity * 0.14;
        ctx.beginPath();
        ctx.arc(d.x, d.y, g.ch * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = l.opacity;
      }
      ctx.font = font(l, g.ch * 0.42, d.holiday ? 800 : 600);
      ctx.fillStyle = !d.inMonth ? "#c7c7cc" : d.holiday || d.weekday === 6 ? l.accent : l.color;
      ctx.fillText(String(d.day), d.x, d.y);
    });
  }
  ctx.restore();
}

/** Paints `page` across a w × h canvas region starting at (x, y). */
export function paintPage(ctx: Ctx, page: Page, images: ImageCache, x = 0, y = 0, w = ctx.canvas.width, h = ctx.canvas.height) {
  const k = w / 1000;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(x, y);
  ctx.fillStyle = page.background;
  ctx.fillRect(0, 0, w, h);
  for (const l of page.layers) if (!l.hidden) drawLayer(ctx, l, k, images);
  ctx.restore();
}

export function watermark(ctx: Ctx, w: number, h: number) {
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "#86868b";
  ctx.font = `600 ${Math.max(12, Math.round(Math.min(w, h) * 0.02))}px -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("THE PRESS · PROOF ONLY", w / 2, h - Math.min(w, h) * 0.035);
  ctx.restore();
}
