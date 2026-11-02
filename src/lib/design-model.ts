/** Layered artwork shared by the editor, the server validator and the 3D proof.
 * Coordinates are in page units: every page is 1000 units wide and
 * 1000 / ratio units tall, so layouts scale to any display or print size.
 * No Node imports: the browser and server both use this file. */
import { photo } from "@/data/imageLibrary";

export const fonts = {
  sans: { label: "Sans", stack: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif` },
  display: { label: "Display", stack: `"Avenir Next", Avenir, Futura, "Century Gothic", "Trebuchet MS", sans-serif` },
  condensed: { label: "Condensed", stack: `"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", sans-serif-condensed, sans-serif` },
  rounded: { label: "Rounded", stack: `ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Varela Round", sans-serif` },
  serif: { label: "Serif", stack: `Georgia, "Times New Roman", serif` },
  didone: { label: "Didone", stack: `Didot, "Bodoni 72", "Bodoni MT", "Playfair Display", Georgia, serif` },
  mono: { label: "Mono", stack: `ui-monospace, "SF Mono", Menlo, Consolas, monospace` },
  script: { label: "Script", stack: `"Snell Roundhand", "Segoe Script", "Brush Script MT", cursive` },
} as const;
export type FontId = keyof typeof fonts;
export const fontIds = Object.keys(fonts) as FontId[];

export const shapeKinds = ["rect", "ellipse", "triangle", "star", "hexagon", "line", "arrow", "heart"] as const;
export type ShapeKind = (typeof shapeKinds)[number];

type Base = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
  hidden?: boolean;
};
export type TextLayer = Base & {
  type: "text";
  text: string;
  font: FontId;
  size: number;
  weight: 300 | 400 | 500 | 600 | 700 | 800;
  italic: boolean;
  align: "left" | "center" | "right";
  color: string;
  lineHeight: number;
  letterSpacing: number;
  uppercase: boolean;
};
export type ShapeLayer = Base & {
  type: "shape";
  shape: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  radius: number;
};
export type ImageLayer = Base & {
  type: "image";
  /** Empty for a frame that is waiting for a photo. */
  src: string;
  fit: "cover" | "contain";
  /** Crop focus, 0–100 on each axis. */
  focusX: number;
  focusY: number;
  radius: number;
  flipX: boolean;
  mask: "rect" | "circle";
};
export type CalendarLayer = Base & {
  type: "calendar";
  month: number;
  year: number;
  font: FontId;
  color: string;
  accent: string;
};
export type Layer = TextLayer | ShapeLayer | ImageLayer | CalendarLayer;
export type Page = { id: string; background: string; layers: Layer[] };

export type PageSpec = { id: string; label: string };
export type ProductSpec = {
  id: string;
  label: string;
  ratio: number;
  size: string;
  pages: PageSpec[];
  /** Fold positions as fractions of the page width. */
  folds: number[];
  panels?: Record<string, string[]>;
};
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const calendarYear = () => new Date().getFullYear() + 1;
export const productSpecs: Record<string, ProductSpec> = {
  card: { id: "card", label: "Business cards", ratio: 1.75, size: "90 × 54 mm", pages: [{ id: "front", label: "Front" }, { id: "back", label: "Back" }], folds: [] },
  brochure: {
    id: "brochure",
    label: "Tri-fold brochure",
    ratio: 1.414,
    size: "A4 · 297 × 210 mm, folds to 99 × 210 mm",
    pages: [{ id: "outside", label: "Outside" }, { id: "inside", label: "Inside" }],
    folds: [1 / 3, 2 / 3],
    panels: { outside: ["Inside flap", "Back cover", "Front cover"], inside: ["Inside left", "Inside middle", "Inside right"] },
  },
  calendar: {
    id: "calendar",
    label: "Desk calendar",
    ratio: 1.2,
    size: "240 × 200 mm",
    pages: [{ id: "cover", label: "Cover" }, ...months.map((m, i) => ({ id: `m${i}`, label: m.slice(0, 3) })), { id: "back", label: "Back" }],
    folds: [],
  },
  banner: { id: "banner", label: "Roll-up banner", ratio: 0.55, size: "850 × 1545 mm", pages: [{ id: "front", label: "Front" }], folds: [] },
};
export const pageHeight = (product: string) => 1000 / (productSpecs[product]?.ratio ?? 1.75);

export const limits = { layers: 80, text: 2000, units: 6000 };

let counter = 0;
export const layerId = () => `l${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const base = (x: number, y: number, w: number, h: number): Base => ({ id: layerId(), x, y, w, h, rotation: 0, opacity: 1 });
export function textLayer(x: number, y: number, w: number, h: number, text: string, p: Partial<TextLayer> = {}): TextLayer {
  return { ...base(x, y, w, h), type: "text", text, font: "sans", size: 48, weight: 600, italic: false, align: "center", color: "#1d1d1f", lineHeight: 1.12, letterSpacing: 0, uppercase: false, ...p };
}
export function shapeLayer(x: number, y: number, w: number, h: number, shape: ShapeKind, p: Partial<ShapeLayer> = {}): ShapeLayer {
  return { ...base(x, y, w, h), type: "shape", shape, fill: "#0071e3", stroke: "#000000", strokeWidth: 0, radius: 0, ...p };
}
export function imageLayer(x: number, y: number, w: number, h: number, src: string, p: Partial<ImageLayer> = {}): ImageLayer {
  return { ...base(x, y, w, h), type: "image", src, fit: "cover", focusX: 50, focusY: 50, radius: 0, flipX: false, mask: "rect", ...p };
}
export function calendarLayer(x: number, y: number, w: number, h: number, month: number, p: Partial<CalendarLayer> = {}): CalendarLayer {
  return { ...base(x, y, w, h), type: "calendar", month, year: calendarYear(), font: "sans", color: "#1d1d1f", accent: "#c0392b", ...p };
}

/** Words for a new design; legacy designs supply their own. */
export type Copy = { title: string; subtitle: string; backTitle: string; backSubtitle: string; background: string; color: string };
export const defaultCopy: Copy = {
  title: "YOUR NEXT\nGREAT IDEA.",
  subtitle: "Make it tangible.",
  backTitle: "Made for you.",
  backSubtitle: "hello@yourbrand.com · +60 12 345 6789",
  background: "#183e35",
  color: "#e6d3ad",
};
const monthPhotos = ["sea-of-clouds", "golden-flowers", "forest-path", "wildflowers", "lake-mountains", "beach-sunset", "waterfall", "tropical-resort", "ocean-wave", "night-sky", "kl-skyline", "plant-minimal"];

export const templateStyles = [
  { id: "photo", label: "Photo story" },
  { id: "bold", label: "Bold type" },
  { id: "minimal", label: "Quiet minimal" },
] as const;
export type TemplateStyle = (typeof templateStyles)[number]["id"];

/** Starter layouts for every page of a product, in one of three styles. */
export function template(product: string, style: TemplateStyle = "photo", c: Copy = defaultCopy): Page[] {
  const h = pageHeight(product);
  const ink = c.color, bg = c.background;
  const paper = style === "minimal" ? "#f7f4ee" : bg;
  const onPaper = style === "minimal" ? "#1d1d1f" : ink;
  const accent = style === "minimal" ? bg : ink;
  if (product === "card") {
    const front: Page = {
      id: "front",
      background: paper,
      layers:
        style === "photo"
          ? [
              imageLayer(0, 0, 420, h, photo("coffee-beans")),
              textLayer(470, h * 0.22, 480, 190, c.title, { size: 64, weight: 700, align: "left", color: onPaper }),
              textLayer(470, h * 0.62, 480, 60, c.subtitle, { size: 30, weight: 400, align: "left", color: onPaper }),
              shapeLayer(470, h * 0.56, 80, 6, "rect", { fill: accent }),
            ]
          : style === "bold"
            ? [
                shapeLayer(-120, -140, 420, 420, "ellipse", { fill: accent, opacity: 0.16 }),
                textLayer(80, h * 0.24, 840, 200, c.title, { size: 92, weight: 800, color: onPaper, font: "display", lineHeight: 1 }),
                textLayer(80, h * 0.66, 840, 50, c.subtitle, { size: 30, weight: 500, color: onPaper, uppercase: true, letterSpacing: 0.18 }),
              ]
            : [
                textLayer(80, h * 0.3, 840, 160, c.title, { size: 66, weight: 400, color: onPaper, font: "didone" }),
                shapeLayer(460, h * 0.66, 80, 3, "rect", { fill: accent }),
                textLayer(80, h * 0.72, 840, 50, c.subtitle, { size: 26, weight: 400, color: onPaper, letterSpacing: 0.08 }),
              ],
    };
    const back: Page = {
      id: "back",
      background: style === "minimal" ? bg : "#f7f4ee",
      layers: [
        textLayer(80, h * 0.3, 840, 90, c.backTitle, { size: 54, weight: 700, color: style === "minimal" ? ink : "#1d1d1f", align: "left" }),
        textLayer(80, h * 0.52, 840, 120, c.backSubtitle, { size: 28, weight: 400, color: style === "minimal" ? ink : "#3a3a3c", align: "left", lineHeight: 1.5 }),
        shapeLayer(80, h * 0.24, 60, 6, "rect", { fill: style === "minimal" ? ink : bg }),
      ],
    };
    return [front, back];
  }
  if (product === "brochure") {
    const p = 1000 / 3;
    const outside: Page = {
      id: "outside",
      background: paper,
      layers: [
        // Inside flap
        textLayer(30, h * 0.12, p - 60, 120, c.subtitle, { size: 34, weight: 700, color: onPaper }),
        textLayer(30, h * 0.34, p - 60, 260, "Tell readers what they will find inside: services, opening hours or a short story about you.", { size: 18, weight: 400, color: onPaper, lineHeight: 1.5 }),
        // Back cover
        textLayer(p + 30, h * 0.6, p - 60, 60, c.backTitle, { size: 32, weight: 700, color: onPaper }),
        textLayer(p + 30, h * 0.7, p - 60, 90, c.backSubtitle, { size: 17, weight: 400, color: onPaper, lineHeight: 1.5 }),
        shapeLayer(p + p / 2 - 40, h * 0.42, 80, 80, style === "bold" ? "star" : "ellipse", { fill: accent, opacity: 0.85 }),
        // Front cover
        ...(style === "photo"
          ? [imageLayer(p * 2, 0, p, h * 0.58, photo("cafe-interior")), textLayer(p * 2 + 30, h * 0.64, p - 60, 140, c.title, { size: 40, weight: 800, color: onPaper })]
          : [textLayer(p * 2 + 30, h * 0.3, p - 60, 220, c.title, { size: 48, weight: 800, color: onPaper, font: style === "minimal" ? "didone" : "display" })]),
        textLayer(p * 2 + 30, h * 0.86, p - 60, 40, c.subtitle, { size: 18, weight: 500, color: onPaper, uppercase: true, letterSpacing: 0.12 }),
      ],
    };
    const inside: Page = {
      id: "inside",
      background: style === "minimal" ? "#ffffff" : paper,
      layers: [
        imageLayer(0, 0, p, h * 0.5, photo(style === "bold" ? "team-meeting" : "latte-art")),
        textLayer(30, h * 0.56, p - 60, 70, "Our story", { size: 30, weight: 700, color: onPaper, align: "left" }),
        textLayer(30, h * 0.66, p - 60, 200, "A short paragraph about who you are, what you make and why people choose you.", { size: 17, weight: 400, color: onPaper, align: "left", lineHeight: 1.55 }),
        textLayer(p + 30, h * 0.1, p - 60, 160, c.title, { size: 36, weight: 800, color: onPaper }),
        imageLayer(p + 50, h * 0.36, p - 100, p - 100, photo("food-flatlay"), { mask: "circle" }),
        textLayer(p * 2 + 30, h * 0.1, p - 60, 60, "What we offer", { size: 28, weight: 700, color: onPaper, align: "left" }),
        textLayer(p * 2 + 30, h * 0.22, p - 60, 300, "✳  First highlight\n✳  Second highlight\n✳  Third highlight\n✳  Fourth highlight", { size: 19, weight: 500, color: onPaper, align: "left", lineHeight: 1.9 }),
        shapeLayer(p * 2 + 30, h * 0.72, p - 60, 120, "rect", { fill: accent, opacity: 0.14, radius: 18 }),
        textLayer(p * 2 + 50, h * 0.75, p - 100, 90, c.backSubtitle, { size: 16, weight: 500, color: onPaper, lineHeight: 1.5 }),
      ],
    };
    return [outside, inside];
  }
  if (product === "calendar") {
    const year = calendarYear();
    const cover: Page = {
      id: "cover",
      background: paper,
      layers: [
        ...(style === "photo" ? [imageLayer(0, 0, 1000, h, photo("sea-of-clouds")), shapeLayer(0, h * 0.55, 1000, h * 0.45, "rect", { fill: bg, opacity: 0.82 })] : []),
        textLayer(60, h * 0.6, 880, 160, c.title, { size: 70, weight: 800, color: style === "photo" ? ink : onPaper }),
        textLayer(60, h * 0.86, 880, 60, String(year), { size: 40, weight: 300, color: style === "photo" ? ink : onPaper, letterSpacing: 0.4 }),
      ],
    };
    const monthPages: Page[] = months.map((_, m) => ({
      id: `m${m}`,
      background: "#fbfaf7",
      layers: [
        style === "minimal"
          ? shapeLayer(0, 0, 1000, h * 0.5, "rect", { fill: bg })
          : imageLayer(0, 0, 1000, h * 0.52, photo(monthPhotos[m])),
        textLayer(50, h * 0.55, 600, 60, months[m].toUpperCase(), { size: 40, weight: 800, color: style === "minimal" ? bg : "#1d1d1f", align: "left", letterSpacing: 0.06 }),
        textLayer(650, h * 0.555, 300, 50, String(year), { size: 28, weight: 400, color: "#86868b", align: "right" }),
        calendarLayer(50, h * 0.64, 900, h * 0.33, m, { accent: style === "minimal" ? bg : "#c0392b" }),
        ...(style === "minimal" ? [textLayer(60, h * 0.18, 880, 120, c.title, { size: 54, weight: 700, color: ink })] : []),
      ],
    }));
    const back: Page = {
      id: "back",
      background: bg,
      layers: [
        textLayer(80, h * 0.36, 840, 100, c.backTitle, { size: 60, weight: 700, color: ink }),
        textLayer(80, h * 0.56, 840, 80, c.backSubtitle, { size: 28, weight: 400, color: ink }),
      ],
    };
    return [cover, ...monthPages, back];
  }
  // Roll-up banner
  return [
    {
      id: "front",
      background: paper,
      layers: [
        ...(style === "photo" ? [imageLayer(0, 0, 1000, h * 0.46, photo("cafe-interior"))] : [shapeLayer(-200, -200, 900, 900, "ellipse", { fill: accent, opacity: 0.12 })]),
        textLayer(60, h * 0.5, 880, 320, c.title, { size: 120, weight: 800, color: onPaper, font: style === "minimal" ? "didone" : "display", lineHeight: 1 }),
        textLayer(60, h * 0.7, 880, 70, c.subtitle, { size: 46, weight: 400, color: onPaper }),
        shapeLayer(0, h * 0.84, 1000, h * 0.16, "rect", { fill: accent, opacity: style === "minimal" ? 1 : 0.16 }),
        textLayer(60, h * 0.87, 880, 70, c.backTitle, { size: 44, weight: 700, color: style === "minimal" ? "#ffffff" : onPaper }),
        textLayer(60, h * 0.93, 880, 50, c.backSubtitle, { size: 26, weight: 400, color: style === "minimal" ? "#ffffff" : onPaper }),
      ],
    },
  ];
}

export type LayeredArtwork = { id: string; ownerId: string; name: string; product: string; pages: Page[]; updatedAt: string };
/** Designs saved before the layered editor stored only words and two colours. */
export function fromLegacy(a: Partial<Copy> & { id: string; ownerId: string; name: string; product: string; updatedAt: string }): LayeredArtwork {
  const copy: Copy = {
    title: a.title ?? defaultCopy.title,
    subtitle: a.subtitle ?? defaultCopy.subtitle,
    backTitle: a.backTitle ?? defaultCopy.backTitle,
    backSubtitle: a.backSubtitle ?? defaultCopy.backSubtitle,
    background: a.background ?? defaultCopy.background,
    color: a.color ?? defaultCopy.color,
  };
  return { id: a.id, ownerId: a.ownerId, name: a.name, product: a.product, updatedAt: a.updatedAt, pages: template(a.product, "bold", copy) };
}
