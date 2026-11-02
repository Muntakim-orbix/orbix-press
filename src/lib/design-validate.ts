import { randomBytes } from "node:crypto";
import { IMAGE_LIBRARY } from "@/data/imageLibrary";
import {
  fontIds,
  fromLegacy,
  limits,
  productSpecs,
  shapeKinds,
  type Layer,
  type Page,
} from "@/lib/design-model";
import { db, textValue, type Artwork, type User } from "@/lib/workspace";

const library = new Set(IMAGE_LIBRARY.map((i) => i.src));
const staff = new Set(["designer", "admin", "production"]);

function fail(what: string): never {
  throw new Error("Invalid design: " + what);
}
function num(v: unknown, min: number, max: number, what: string) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) fail(what);
  return Math.round(v * 100) / 100;
}
function color(v: unknown, what: string) {
  if (typeof v !== "string" || !/^#[0-9a-f]{6}$/i.test(v)) fail(what);
  return v.toLowerCase();
}
function oneOf<T extends string | number>(v: unknown, options: readonly T[], what: string): T {
  if (!options.includes(v as T)) fail(what);
  return v as T;
}
function bool(v: unknown) {
  return v === true;
}
/** An image may come from the stock library or from an upload the saver
 * owns (staff may reuse any upload). */
function imageSource(v: unknown, u: User) {
  if (v === "") return "";
  if (typeof v !== "string") fail("image");
  if (library.has(v)) return v;
  const match = /^\/api\/assets\/([a-f0-9]{24})$/.exec(v);
  const asset = match && db.assets.get(match[1]);
  if (!asset || (asset.ownerId !== u.id && !staff.has(u.role))) fail("image source");
  return v;
}

function layer(v: Record<string, unknown>, u: User): Layer {
  if (!v || typeof v !== "object") fail("layer");
  const u6 = limits.units;
  const base = {
    id: typeof v.id === "string" && /^[a-z0-9-]{1,40}$/i.test(v.id) ? v.id : randomBytes(6).toString("hex"),
    x: num(v.x, -u6, u6, "position"),
    y: num(v.y, -u6, u6, "position"),
    w: num(v.w, 1, u6, "size"),
    h: num(v.h, 1, u6, "size"),
    rotation: num(v.rotation, -360, 360, "rotation"),
    opacity: num(v.opacity, 0, 1, "opacity"),
    ...(v.locked === true ? { locked: true } : {}),
    ...(v.hidden === true ? { hidden: true } : {}),
  };
  switch (v.type) {
    case "text":
      if (typeof v.text !== "string" || v.text.length > limits.text) fail("text");
      return {
        ...base,
        type: "text",
        text: v.text,
        font: oneOf(v.font, fontIds, "font"),
        size: num(v.size, 4, 800, "font size"),
        weight: oneOf(v.weight, [300, 400, 500, 600, 700, 800] as const, "font weight"),
        italic: bool(v.italic),
        align: oneOf(v.align, ["left", "center", "right"] as const, "alignment"),
        color: color(v.color, "text colour"),
        lineHeight: num(v.lineHeight, 0.7, 3, "line height"),
        letterSpacing: num(v.letterSpacing, -0.2, 1, "letter spacing"),
        uppercase: bool(v.uppercase),
      };
    case "shape":
      return {
        ...base,
        type: "shape",
        shape: oneOf(v.shape, shapeKinds, "shape"),
        fill: color(v.fill, "fill"),
        stroke: color(v.stroke, "outline"),
        strokeWidth: num(v.strokeWidth, 0, 200, "outline width"),
        radius: num(v.radius, 0, 1000, "corner radius"),
      };
    case "image":
      return {
        ...base,
        type: "image",
        src: imageSource(v.src, u),
        fit: oneOf(v.fit, ["cover", "contain"] as const, "image fit"),
        focusX: num(v.focusX, 0, 100, "crop"),
        focusY: num(v.focusY, 0, 100, "crop"),
        radius: num(v.radius, 0, 1000, "corner radius"),
        flipX: bool(v.flipX),
        mask: oneOf(v.mask, ["rect", "circle"] as const, "mask"),
      };
    case "calendar":
      return {
        ...base,
        type: "calendar",
        month: num(v.month, 0, 11, "month") | 0,
        year: num(v.year, 2000, 2100, "year") | 0,
        font: oneOf(v.font, fontIds, "font"),
        color: color(v.color, "calendar colour"),
        accent: color(v.accent, "calendar accent"),
      };
    default:
      fail("layer type");
  }
}

/** Rebuilds a saved design from untrusted input, keeping only known fields. */
export function artworkValue(v: Record<string, unknown>, u: User): Artwork {
  if (!v || typeof v !== "object") fail("payload");
  const product = typeof v.product === "string" ? v.product : "";
  const spec = productSpecs[product];
  if (!spec) throw new Error("Invalid product");
  const name = textValue(v.name, 80);
  const stamp = { id: randomBytes(12).toString("hex"), ownerId: u.id, name, product, updatedAt: new Date().toISOString() };
  // Designs from before the layered editor carry only words and two colours.
  if (!Array.isArray(v.pages)) {
    for (const key of ["color", "background"])
      if (typeof v[key] !== "string" || !/^#[0-9a-f]{6}$/i.test(v[key] as string)) throw new Error("Invalid color");
    return fromLegacy({
      ...stamp,
      title: textValue(v.title, 100),
      subtitle: textValue(v.subtitle, 200),
      backTitle: textValue(v.backTitle, 100),
      backSubtitle: textValue(v.backSubtitle, 200),
      background: v.background as string,
      color: v.color as string,
    });
  }
  if (v.pages.length !== spec.pages.length) fail("pages");
  const pages: Page[] = spec.pages.map((p, i) => {
    const page = v.pages instanceof Array ? (v.pages[i] as Record<string, unknown>) : undefined;
    if (!page || page.id !== p.id || !Array.isArray(page.layers)) fail("page " + p.label);
    if (page.layers.length > limits.layers) fail(`more than ${limits.layers} layers on ${p.label}`);
    return { id: p.id, background: color(page.background, "background"), layers: page.layers.map((l) => layer(l as Record<string, unknown>, u)) };
  });
  return { ...stamp, pages };
}
