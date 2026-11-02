"use client";
import { useMemo, useRef, useState, type DragEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Circle,
  Eye,
  EyeOff,
  ImageIcon,
  LayoutTemplate,
  Layers,
  Lock,
  Palette,
  Shapes,
  Type,
  Unlock,
  Upload,
  Images,
} from "lucide-react";
import { IMAGE_CATEGORIES, IMAGE_LIBRARY, type ImageCategory } from "@/data/imageLibrary";
import {
  calendarLayer,
  fonts,
  imageLayer,
  pageHeight,
  productSpecs,
  shapeKinds,
  shapeLayer,
  template,
  templateStyles,
  textLayer,
  type Layer,
  type LayeredArtwork,
  type Page,
  type TemplateStyle,
} from "@/lib/design-model";
import { readableColor } from "@/lib/color";
import { shapePath } from "./geometry";
import { PageView } from "./PageView";

export type PanelId = "templates" | "elements" | "text" | "photos" | "uploads" | "background" | "layers";
export const panels: { id: PanelId; label: string; icon: typeof Type }[] = [
  { id: "templates", label: "Design", icon: LayoutTemplate },
  { id: "elements", label: "Elements", icon: Shapes },
  { id: "text", label: "Text", icon: Type },
  { id: "photos", label: "Photos", icon: Images },
  { id: "uploads", label: "Uploads", icon: Upload },
  { id: "background", label: "Background", icon: Palette },
  { id: "layers", label: "Layers", icon: Layers },
];
export type Upload = { id: string; url: string; name: string };
export type EditorApi = {
  artwork: LayeredArtwork;
  page: Page;
  selected?: Layer;
  add(layer: Layer): void;
  update(id: string, patch: Partial<Layer>): void;
  setBackground(color: string): void;
  select(id: string | null): void;
  reorder(id: string, to: "up" | "down" | "front" | "back"): void;
  /** Adds a photo, or swaps it into the selected image or frame. */
  placeImage(src: string, size?: { w: number; h: number }): void;
  applyTemplate(style: TemplateStyle, product?: string): void;
  uploads: Upload[];
  uploading: boolean;
  upload(files: File[]): void;
};
export const imageDrag = "application/x-press-image";
/** Remember natural sizes so photos land with the right proportions. */
const naturalSizes = new Map<string, { w: number; h: number }>();
export const sizeOf = (src: string) => naturalSizes.get(src);
export function remember(src: string, img: HTMLImageElement) {
  if (img.naturalWidth) naturalSizes.set(src, { w: img.naturalWidth, h: img.naturalHeight });
}
function dragImage(e: DragEvent, src: string) {
  e.dataTransfer.setData(imageDrag, JSON.stringify({ src, size: naturalSizes.get(src) }));
  e.dataTransfer.effectAllowed = "copy";
}

export function PanelBody({ id, api }: { id: PanelId; api: EditorApi }) {
  switch (id) {
    case "templates":
      return <Templates api={api} />;
    case "elements":
      return <Elements api={api} />;
    case "text":
      return <TextPanel api={api} />;
    case "photos":
      return <Photos api={api} />;
    case "uploads":
      return <Uploads api={api} />;
    case "background":
      return <Background api={api} />;
    case "layers":
      return <LayerList api={api} />;
  }
}

function Templates({ api }: { api: EditorApi }) {
  const product = api.artwork.product;
  return (
    <>
      <label className="panel-field">
        Product
        <select
          value={product}
          onChange={(e) => {
            if (confirm(`Switch to ${productSpecs[e.target.value].label}? Pages are replaced with a starter layout; undo brings this design back.`))
              api.applyTemplate("photo", e.target.value);
          }}
        >
          {Object.values(productSpecs).map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>
      </label>
      <p className="panel-note">{productSpecs[product].size} · {productSpecs[product].pages.length} {productSpecs[product].pages.length === 1 ? "page" : "pages"}</p>
      <h3 className="panel-title">Templates</h3>
      <div className="template-grid">
        {templateStyles.map((s) => {
          const pages = template(product, s.id);
          return (
            <button
              key={s.id}
              type="button"
              className="template-card"
              onClick={() => {
                if (confirm(`Apply “${s.label}” to every page? Undo brings your current layout back.`)) api.applyTemplate(s.id);
              }}
            >
              <PageView page={pages[0]} product={product} />
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Elements({ api }: { api: EditorApi }) {
  const h = pageHeight(api.artwork.product);
  const centre = (w: number, hh: number) => ({ x: 500 - w / 2, y: h / 2 - hh / 2 });
  const accent = "#0071e3";
  const size = Math.min(260, h * 0.5);
  return (
    <>
      <h3 className="panel-title">Shapes</h3>
      <div className="shape-grid">
        {shapeKinds.filter((k) => k !== "line").map((k) => (
          <button
            key={k}
            type="button"
            aria-label={`Add ${k}`}
            onClick={() => {
              const w = k === "arrow" ? size * 1.4 : size, hh = k === "arrow" ? size * 0.6 : size;
              const c = centre(w, hh);
              api.add(shapeLayer(c.x, c.y, w, hh, k, { fill: accent, radius: 0 }));
            }}
          >
            <svg viewBox="0 0 40 40" aria-hidden="true"><path d={shapePath(k, 40, 40)} /></svg>
          </button>
        ))}
        <button type="button" aria-label="Add rounded rectangle" onClick={() => api.add(shapeLayer(centre(size * 1.4, size).x, centre(size * 1.4, size).y, size * 1.4, size, "rect", { fill: accent, radius: 40 }))}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d={shapePath("rect", 40, 30, 8)} transform="translate(0 5)" /></svg>
        </button>
      </div>
      <h3 className="panel-title">Lines</h3>
      <div className="shape-grid">
        <button type="button" aria-label="Add line" onClick={() => api.add(shapeLayer(300, h / 2 - 4, 400, 8, "line", { fill: "#1d1d1f" }))}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="18" width="36" height="4" /></svg>
        </button>
        <button type="button" aria-label="Add arrow" onClick={() => api.add(shapeLayer(350, h / 2 - 40, 300, 80, "arrow", { fill: "#1d1d1f" }))}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d={shapePath("arrow", 40, 20)} transform="translate(0 10)" /></svg>
        </button>
      </div>
      <h3 className="panel-title">Frames</h3>
      <p className="panel-note">Drop a photo onto a frame, or select the frame and pick a photo.</p>
      <div className="shape-grid">
        <button type="button" aria-label="Add rectangle photo frame" onClick={() => api.add(imageLayer(centre(size * 1.3, size).x, centre(size * 1.3, size).y, size * 1.3, size, ""))}>
          <ImageIcon aria-hidden="true" />
        </button>
        <button type="button" aria-label="Add circle photo frame" onClick={() => api.add(imageLayer(centre(size, size).x, centre(size, size).y, size, size, "", { mask: "circle" }))}>
          <Circle aria-hidden="true" />
        </button>
        <button type="button" aria-label="Add rounded photo frame" onClick={() => api.add(imageLayer(centre(size, size).x, centre(size, size).y, size, size, "", { radius: 40 }))}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d={shapePath("rect", 32, 32, 9)} transform="translate(4 4)" fill="none" stroke="currentColor" strokeWidth="2.5" /></svg>
        </button>
      </div>
      {api.artwork.product === "calendar" && (
        <>
          <h3 className="panel-title">Calendar</h3>
          <button
            type="button"
            className="secondary wide"
            onClick={() => {
              const m = Math.max(0, Number(api.page.id.slice(1)) || 0);
              api.add(calendarLayer(50, h * 0.62, 900, h * 0.34, m));
            }}
          >
            Add month grid
          </button>
        </>
      )}
    </>
  );
}

function TextPanel({ api }: { api: EditorApi }) {
  const h = pageHeight(api.artwork.product);
  // New text starts in a colour that reads on this page.
  const ink = readableColor(api.page.background);
  const add = (text: string, size: number, weight: 300 | 400 | 600 | 700 | 800, extra = {}) => {
    const lines = text.split("\n").length;
    api.add(textLayer(100, h / 2 - (size * 1.2 * lines) / 2, 800, size * 1.2 * lines, text, { size, weight, color: ink, ...extra }));
  };
  return (
    <>
      <button type="button" className="text-add heading" onClick={() => add("Add a heading", 72, 800)}>Add a heading</button>
      <button type="button" className="text-add sub" onClick={() => add("Add a subheading", 40, 600)}>Add a subheading</button>
      <button type="button" className="text-add body" onClick={() => add("Add a little bit of body text", 24, 400)}>Add a little bit of body text</button>
      <h3 className="panel-title">Font pairings</h3>
      {[
        { a: "display", b: "sans", label: "Bold & clean" },
        { a: "didone", b: "sans", label: "Editorial" },
        { a: "script", b: "serif", label: "Personal" },
        { a: "condensed", b: "mono", label: "Industrial" },
      ].map((p) => (
        <button
          key={p.label}
          type="button"
          className="pairing"
          onClick={() => {
            api.add(textLayer(100, h * 0.36, 800, 90, p.label, { size: 70, weight: 700, font: p.a as keyof typeof fonts, color: ink }));
            api.add(textLayer(100, h * 0.36 + 100, 800, 40, "A supporting line of text", { size: 28, weight: 400, font: p.b as keyof typeof fonts, color: ink }));
          }}
        >
          <strong style={{ fontFamily: fonts[p.a as keyof typeof fonts].stack }}>{p.label}</strong>
          <small style={{ fontFamily: fonts[p.b as keyof typeof fonts].stack }}>A supporting line of text</small>
        </button>
      ))}
    </>
  );
}

function Photos({ api }: { api: EditorApi }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ImageCategory | "All">("All");
  const list = useMemo(
    () => IMAGE_LIBRARY.filter((i) => (category === "All" || i.category === category) && (i.alt + " " + i.category).toLowerCase().includes(query.toLowerCase())),
    [query, category],
  );
  return (
    <>
      <input className="panel-search" type="search" placeholder="Search photos" aria-label="Search photos" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="chip-row panel-chips" role="group" aria-label="Photo category">
        {(["All", ...IMAGE_CATEGORIES] as const).map((c) => (
          <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>
        ))}
      </div>
      <p className="panel-note">{api.selected?.type === "image" ? "Click a photo to replace the selected image." : "Click to add, or drag onto the page or into a frame."}</p>
      <div className="photo-grid">
        {list.map((img) => (
          <button key={img.id} type="button" className="photo-tile" draggable onDragStart={(e) => dragImage(e, img.src)} onClick={() => api.placeImage(img.src, naturalSizes.get(img.src))} aria-label={`Add photo: ${img.alt}`}>
            <img src={img.thumb} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      {!list.length && <p className="panel-note">No photos match.</p>}
      <p className="panel-note small">Free stock photos from Unsplash, licensed for commercial print.</p>
    </>
  );
}

function Uploads({ api }: { api: EditorApi }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <>
      <button type="button" className="primary wide" disabled={api.uploading} onClick={() => input.current?.click()}>
        <Upload size={16} />
        {api.uploading ? "Uploading…" : "Upload images"}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => {
          api.upload(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      <div
        className={over ? "drop-zone over" : "drop-zone"}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setOver(true);
          }
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          api.upload(Array.from(e.dataTransfer.files));
        }}
      >
        Drop JPEG, PNG or WebP files here
        <small>Large photos are resized to 2400 px and their location data is removed before upload.</small>
      </div>
      <div className="photo-grid">
        {api.uploads.map((a) => (
          <button key={a.id} type="button" className="photo-tile" draggable onDragStart={(e) => dragImage(e, a.url)} onClick={() => api.placeImage(a.url, naturalSizes.get(a.url))} aria-label={`Add upload: ${a.name}`}>
            <img src={a.url} alt="" loading="lazy" onLoad={(e) => remember(a.url, e.currentTarget)} />
          </button>
        ))}
      </div>
      {!api.uploads.length && <p className="panel-note">Your uploads are private to you and the print team.</p>}
    </>
  );
}

const swatches = ["#ffffff", "#f7f4ee", "#f2e9dc", "#ede8fc", "#e9f2ff", "#e7f5ec", "#fff5d8", "#1d1d1f", "#183e35", "#254e3f", "#0b2545", "#5b4491", "#8e2c48", "#c0392b", "#e67e22", "#f1c40f", "#0071e3", "#16a085"];
function Background({ api }: { api: EditorApi }) {
  const used = Array.from(new Set(api.page.layers.flatMap((l) => (l.type === "text" ? [l.color] : l.type === "shape" ? [l.fill] : []))));
  return (
    <>
      <label className="panel-field color-field">
        Page colour
        <input type="color" value={api.page.background} onChange={(e) => api.setBackground(e.target.value)} />
      </label>
      <h3 className="panel-title">Swatches</h3>
      <div className="swatch-grid">
        {swatches.map((c) => (
          <button key={c} type="button" style={{ background: c }} aria-label={`Background ${c}`} aria-pressed={api.page.background === c} onClick={() => api.setBackground(c)} />
        ))}
      </div>
      {used.length > 0 && (
        <>
          <h3 className="panel-title">In this design</h3>
          <div className="swatch-grid">
            {used.map((c) => (
              <button key={c} type="button" style={{ background: c }} aria-label={`Background ${c}`} onClick={() => api.setBackground(c)} />
            ))}
          </div>
        </>
      )}
      {api.selected?.type === "image" && (
        <button
          type="button"
          className="secondary wide panel-gap"
          onClick={() => {
            const l = api.selected!;
            api.update(l.id, { x: 0, y: 0, w: 1000, h: pageHeight(api.artwork.product), rotation: 0, radius: 0, mask: "rect", locked: true } as Partial<Layer>);
            api.reorder(l.id, "back");
          }}
        >
          Use selected photo as background
        </button>
      )}
    </>
  );
}

const shapeNames: Record<string, string> = { rect: "Rectangle", ellipse: "Circle", triangle: "Triangle", star: "Star", hexagon: "Hexagon", line: "Line", arrow: "Arrow", heart: "Heart" };
const describe = (l: Layer) =>
  l.type === "text" ? (l.text.split("\n")[0] || "Text").slice(0, 28) : l.type === "image" ? (l.src ? "Photo" : "Empty frame") : l.type === "calendar" ? "Month grid" : shapeNames[l.shape];
function LayerList({ api }: { api: EditorApi }) {
  const layers = [...api.page.layers].reverse();
  return (
    <>
      <p className="panel-note">Top of the list is in front.</p>
      <ul className="layer-list">
        {layers.map((l, i) => (
          <li key={l.id} className={api.selected?.id === l.id ? "active" : ""}>
            <button type="button" className="layer-name" onClick={() => api.select(l.id)}>
              {l.type === "text" ? <Type size={14} /> : l.type === "image" ? <ImageIcon size={14} /> : <Shapes size={14} />}
              <span>{describe(l)}</span>
            </button>
            <button type="button" className="icon-button" aria-label={l.hidden ? "Show layer" : "Hide layer"} onClick={() => api.update(l.id, { hidden: !l.hidden })}>
              {l.hidden ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <button type="button" className="icon-button" aria-label={l.locked ? "Unlock layer" : "Lock layer"} onClick={() => api.update(l.id, { locked: !l.locked })}>
              {l.locked ? <Lock size={14} /> : <Unlock size={14} />}
            </button>
            <button type="button" className="icon-button" aria-label="Bring forward" disabled={i === 0} onClick={() => api.reorder(l.id, "up")}>
              <ArrowUp size={14} />
            </button>
            <button type="button" className="icon-button" aria-label="Send backward" disabled={i === layers.length - 1} onClick={() => api.reorder(l.id, "down")}>
              <ArrowDown size={14} />
            </button>
          </li>
        ))}
      </ul>
      {!layers.length && <p className="panel-note">This page is empty. Add text, shapes or photos.</p>}
    </>
  );
}
