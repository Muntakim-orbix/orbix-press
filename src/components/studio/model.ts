// TODO(phase-0): narrow this legacy lookup when the component is refactored.
/** Helpers shared by the studio editor, its panels and its toolbar.
 * Layers keep CetakPro's CanvasElement shape (percent boxes, canvas px type),
 * so thumbnails, the 3D proof and orders read them unchanged. */
import type { CanvasElement, CanvasElementType, SideBackground } from "@/types/press";

/** Layers whose words are drawn by the shared text renderer (and can be edited in place). */
export const TEXT_TYPES: CanvasElementType[] = ["text", "badge", "shape", "contact-block"];
/** Layers whose type scales with a corner drag. */
export const SCALES_TYPE: CanvasElementType[] = ["text", "badge", "shape", "contact-block", "qr"];

export const FONT_OPTIONS = [
  { value: "sans-serif", label: "Inter (Sans)" },
  { value: "serif", label: "Cormorant (Serif)" },
  { value: "monospace", label: "Mono" },
];
export const WEIGHT_OPTIONS: { value: CanvasElement["fontWeight"]; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "normal", label: "Regular" },
  { value: "medium", label: "Medium" },
  { value: "semibold", label: "Semibold" },
  { value: "bold", label: "Bold" },
  { value: "extrabold", label: "Extra bold" },
];

export const PATTERNS: { value: SideBackground["pattern"]; label: string }[] = [
  { value: "none", label: "Solid clean background" },
  { value: "batik-corner", label: "Malaysian batik corner rings" },
  { value: "peranakan-tile", label: "Penang Peranakan tile border" },
  { value: "luxury-frame", label: "Royal double gold frame" },
  { value: "skyline-glow", label: "KLCC radial spotlight glow" },
  { value: "geometric-grid", label: "KLCC geometric dot grid" },
  { value: "diagonal-gold", label: "Executive diagonal ribbon" },
  { value: "corporate-wave", label: "Corporate footer bar" },
  { value: "festive-arch", label: "Festive border frame" },
];
export const CRESTS: { value: NonNullable<SideBackground["graphic"]>; label: string }[] = [
  { value: "none", label: "No vector emblem" },
  { value: "coffee-crest", label: "Specialty kopitiam coffee crest" },
  { value: "klcc-skyline", label: "KLCC Twin Towers skyline" },
  { value: "peranakan-floral", label: "Nyonya Peranakan floral medallion" },
  { value: "legal-scales", label: "Advocates & solicitors scales" },
  { value: "medical-cross", label: "Specialist medical cross emblem" },
  { value: "property-monogram", label: "Luxury property pavilion crest" },
  { value: "promo-burst", label: "Mega sale starburst seal" },
  { value: "ketupat-festive", label: "Woven ketupat Aidilfitri ornament" },
  { value: "tech-cube", label: "Isometric 3D FinTech cube" },
];
export const SWATCHES = [
  "#ffffff", "#f8fafc", "#fffbeb", "#fef2f2", "#eff6ff", "#ecfdf5",
  "#0f172a", "#1c1917", "#064e3b", "#1e3a8a", "#7f1d1d", "#4c1d95",
  "#f59e0b", "#facc15", "#10b981", "#2563eb", "#e11d48", "#d97706",
];

let counter = 0;
export const elementId = () => `el-${Date.now().toString(36)}${(counter++).toString(36)}`;

/** Dark ink on light pages, light ink on dark ones. */
export function readableInk(bg: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(bg.trim());
  if (!m) return "#0f172a";
  const n = parseInt(m[1]!, 16);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.4 ? "#0f172a" : "#ffffff";
}

export const isHex = (c?: string) => /^#[0-9a-f]{6}$/i.test(c || "");

/** A new layer centred on the page. `aspect` is page width / height. */
export function makeElement(
  type: CanvasElementType,
  sideId: string,
  ink: string,
  aspect: number,
  p: Partial<CanvasElement> = {}
): CanvasElement {
  const base: CanvasElement = {
    id: elementId(),
    sideId,
    type,
    x: 15,
    y: 38,
    width: 70,
    height: 14,
    content: "Add a heading",
    fontSize: 28,
    fontFamily: "sans-serif",
    fontWeight: "bold",
    color: ink,
    textAlign: "center",
  };
  const presets: Partial<Record<CanvasElementType, Partial<CanvasElement>>> = {
    badge: { width: 34, height: 12, content: "MALAYSIA BRAND", subContent: "ISO 9001 • HALAL MY", fontSize: 12, color: "#ffffff", backgroundColor: "#d97706", borderRadius: 8 },
    qr: { width: 18, height: (18 * aspect) / 0.72, content: "DuitNow QR", subContent: "Scan & Pay / Web", fontSize: 10, fontWeight: "bold", color: "#0f172a", backgroundColor: "#ffffff", borderRadius: 8 },
    shape: { width: 60, height: 12, content: "", fontSize: 12, backgroundColor: "#2563eb", borderRadius: 0 },
    divider: { width: 40, height: 0.6, content: "", color: ink },
    "contact-block": { x: 10, width: 70, height: 16, content: "+60 3-2148 9900  |  info@syarikat.com.my", subContent: "Level 15, Menara KLCC, Jalan Ampang, 50450 Kuala Lumpur", fontSize: 11, fontWeight: "semibold", textAlign: "left" },
    "calendar-grid": { x: 8, width: 84, height: 56, content: "", fontSize: 11, fontWeight: "semibold", accentColor: "#dc2626", calendarMonth: 0, calendarYear: 2027, calendarVariant: "month" },
    image: { width: 40, height: 40 * aspect * 0.75, content: "", fontSize: 11, fontWeight: "normal", imageFit: "cover" },
  };
  const el = { ...base, ...presets[type], ...p };
  // Centre on the page unless a position was given.
  if (p.x === undefined) el.x = round(50 - el.width / 2);
  if (p.y === undefined) el.y = round(Math.max(4, 50 - el.height / 2));
  return el;
}

export const round = (n: number) => Math.round(n * 100) / 100;

export function describe(el: CanvasElement) {
  if (el.type === "image") return el.imageSrc ? "Photo" : "Empty photo frame";
  if (el.type === "calendar-grid") return "Calendar grid";
  if (el.type === "divider") return "Line";
  if (el.type === "qr") return "QR code";
  const words = (el.content || el.subContent || "").split("\n")[0]!.trim();
  if (words) return words.slice(0, 32);
  return el.type === "shape" ? "Colour block" : "Text";
}

/** Shrink and re-encode an upload in the browser; EXIF (including location) is dropped. */
export async function prepareUpload(file: File) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`${file.name}: use JPEG, PNG or WebP`);
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const type = file.type === "image/png" ? "image/png" : "image/jpeg";
  return { src: canvas.toDataURL(type, 0.88), size: { w: canvas.width, h: canvas.height } };
}

/** Natural photo sizes, so new photos land at their own proportions. */
const naturalSizes = new Map<string, { w: number; h: number }>();
export const sizeOf = (src: string) => naturalSizes.get(src);
export function remember(src: string, size: { w: number; h: number }) {
  if (size.w && size.h) naturalSizes.set(src, size);
}
export const IMAGE_DRAG = "application/x-cetakpro-image";
