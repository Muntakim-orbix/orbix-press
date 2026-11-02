"use client";
/** Tool panels for the studio rail. Each panel works on the active side through `StudioApi`. */
import React, { useMemo, useRef, useState, type DragEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Award,
  CalendarDays,
  Circle,
  FilePlus2,
  ImageIcon,
  Images,
  LayoutTemplate,
  Layers,
  MapPin,
  Minus,
  Palette,
  QrCode,
  RectangleHorizontal,
  RefreshCw,
  Save,
  Send,
  Shapes,
  ShoppingBag,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import type { CanvasElement, CanvasElementType, DesignTemplate, DimensionPreset, Language, SideBackground } from "@/types/press";
import { TRANSLATIONS } from "@/data/translations";
import { IMAGE_CATEGORIES, IMAGE_LIBRARY, type ImageCategory } from "@/data/imageLibrary";
import { ArtworkThumbnail } from "../ArtworkThumbnail";
import { CRESTS, IMAGE_DRAG, PATTERNS, SWATCHES, describe, isHex, remember, sizeOf } from "./model";

export type PanelId = "design" | "ai" | "elements" | "text" | "photos" | "uploads" | "background" | "layers" | "order";
export const PANELS: { id: PanelId; label: string; icon: typeof Type }[] = [
  { id: "design", label: "Design", icon: LayoutTemplate },
  { id: "ai", label: "AI", icon: Sparkles },
  { id: "elements", label: "Elements", icon: Shapes },
  { id: "text", label: "Text", icon: Type },
  { id: "photos", label: "Photos", icon: Images },
  { id: "uploads", label: "Uploads", icon: Upload },
  { id: "background", label: "Background", icon: Palette },
  { id: "layers", label: "Layers", icon: Layers },
  { id: "order", label: "Print & order", icon: ShoppingBag },
];

export type Upload = { id: string; src: string; name: string };
type Tr = (typeof TRANSLATIONS)["en"];

export type StudioApi = {
  lang: Language;
  t: Tr;
  design: DesignTemplate;
  sideId: string;
  sideLabel: string;
  sideBg: SideBackground;
  sideElements: CanvasElement[];
  selected: CanvasElement | null;
  ink: string;
  add(type: CanvasElementType, p?: Partial<CanvasElement>): void;
  update(id: string, patch: Partial<CanvasElement>, group?: string): void;
  remove(id: string): void;
  select(id: string | null): void;
  reorder(id: string, to: "up" | "down"): void;
  setBackground(patch: Partial<SideBackground>, group?: string): void;
  placePhoto(src: string): void;
  photoAsBackground(): void;
  uploads: Upload[];
  uploading: boolean;
  upload(files: File[]): void;
  size: {
    presets: DimensionPreset[];
    current: DimensionPreset;
    widthMm: number;
    heightMm: number;
    setWidthMm(n: number): void;
    setHeightMm(n: number): void;
    choose(id: string): void;
  };
  templates: DesignTemplate[];
  loadTemplate(tpl: DesignTemplate): void;
  startBlank(): void;
  ai: {
    company: string;
    setCompany(v: string): void;
    tagline: string;
    setTagline(v: string): void;
    industry: string;
    setIndustry(v: string): void;
    langMode: string;
    setLangMode(v: string): void;
    personalize: boolean;
    setPersonalize(v: boolean): void;
    busy: boolean;
    stage: string | null;
    gallery: DesignTemplate[];
    galleryIdx: number;
    generate(tpl?: DesignTemplate): void;
  };
  order: {
    name: string;
    setName(v: string): void;
    stocks: { label: string; multiplier: number }[];
    stockIdx: number;
    setStockIdx(n: number): void;
    finishes: string[];
    finishing: string;
    setFinishing(v: string): void;
    quantity: number;
    setQuantity(n: number): void;
    banner: boolean;
    delivery: string;
    setDelivery(v: string): void;
    subtotal: number;
    sst: number;
    total: number;
    save(): void;
    place(): void;
    review(): void;
  };
};

const pick = (lang: Language, d: { nameEn: string; nameMs: string; nameZh: string }) => (lang === "ms" ? d.nameMs : lang === "zh" ? d.nameZh : d.nameEn);

function dragPhoto(e: DragEvent, src: string) {
  e.dataTransfer.setData(IMAGE_DRAG, src);
  e.dataTransfer.effectAllowed = "copy";
}

export function PanelBody({ id, api }: { id: PanelId; api: StudioApi }) {
  switch (id) {
    case "design":
      return <DesignPanel api={api} />;
    case "ai":
      return <AiPanel api={api} />;
    case "elements":
      return <ElementsPanel api={api} />;
    case "text":
      return <TextPanel api={api} />;
    case "photos":
      return <PhotosPanel api={api} />;
    case "uploads":
      return <UploadsPanel api={api} />;
    case "background":
      return <BackgroundPanel api={api} />;
    case "layers":
      return <LayersPanel api={api} />;
    case "order":
      return <OrderPanel api={api} />;
  }
}

function DesignPanel({ api }: { api: StudioApi }) {
  const { size, t } = api;
  return (
    <>
      <h3 className="st-title">Size</h3>
      <label className="st-field">
        <span className="sr-only">{t.studio.dimensions}</span>
        <select value={size.current.id} onChange={(e) => size.choose(e.target.value)}>
          {size.presets.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </label>
      <div className="st-row">
        <label className="st-field" style={{ flex: 1 }}>
          Width (mm)
          <input type="number" min={30} value={size.widthMm} onChange={(e) => size.setWidthMm(Math.max(30, Number(e.target.value) || 90))} />
        </label>
        <span className="st-note" style={{ marginTop: 14 }}>×</span>
        <label className="st-field" style={{ flex: 1 }}>
          Height (mm)
          <input type="number" min={30} value={size.heightMm} onChange={(e) => size.setHeightMm(Math.max(30, Number(e.target.value) || 54))} />
        </label>
      </div>
      <p className="st-note">
        {size.current.sides.length} {size.current.sides.length === 1 ? "side" : "sides"} · {size.current.bleedMm} mm bleed · CMYK 300 DPI
      </p>
      <button type="button" className="st-btn wide" onClick={api.startBlank}>
        <FilePlus2 size={15} />
        Start from a blank page
      </button>
      <h3 className="st-title">
        {t.studio.modeStore} <span className="st-note">· {api.templates.length}</span>
      </h3>
      {api.templates.map((tpl) => {
        const current = api.design.id === tpl.id;
        return (
          <button key={tpl.id} type="button" className="st-template" aria-current={current} onClick={() => api.loadTemplate(tpl)}>
            <ArtworkThumbnail design={tpl} bothSides allowFlip={false} />
            <span className="flex items-start justify-between gap-2">
              <span className="min-w-0">
                <span className="block text-[12px] font-semibold text-slate-900 truncate">{pick(api.lang, tpl)}</span>
                <span className="block text-[11px] text-slate-500 truncate">
                  {tpl.source === "ai" ? "AI · " : ""}
                  {tpl.categoryTag}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-[12px] font-semibold text-blue-600 tabular-nums">RM {tpl.basePriceRm}</span>
                <span className="block text-[11px] text-slate-500">{current ? "Editing" : "Use"}</span>
              </span>
            </span>
          </button>
        );
      })}
    </>
  );
}

function AiPanel({ api }: { api: StudioApi }) {
  const { ai, t } = api;
  const count = ai.gallery.length || 1;
  return (
    <>
      <p className="st-note">Describe the business and CetakPro picks a finished front and back layout from the AI gallery.</p>
      <label className="st-field">
        {t.studio.aiCompanyLabel}
        <input type="text" value={ai.company} onChange={(e) => ai.setCompany(e.target.value)} />
      </label>
      <label className="st-field">
        {t.studio.aiTaglineLabel}
        <input type="text" value={ai.tagline} onChange={(e) => ai.setTagline(e.target.value)} />
      </label>
      <label className="st-field">
        {t.studio.aiIndustryLabel}
        <select value={ai.industry} onChange={(e) => ai.setIndustry(e.target.value)}>
          <option>F&B / Kopitiam & Hospitality</option>
          <option>FinTech & Corporate KL</option>
          <option>Medical & Specialist Clinic</option>
          <option>Real Estate & Property MY</option>
          <option>Halal Logistics & Manufacturing</option>
        </select>
      </label>
      <label className="st-field">
        Language layout
        <select value={ai.langMode} onChange={(e) => ai.setLangMode(e.target.value)}>
          <option>Trilingual (BM + EN + 中文)</option>
          <option>Bahasa Melayu & English</option>
          <option>English & Chinese (中英双语)</option>
          <option>English Corporate</option>
        </select>
      </label>
      <label className="flex items-start gap-2 mb-3 text-[12px] text-slate-600 cursor-pointer">
        <input type="checkbox" className="mt-0.5" checked={ai.personalize} onChange={(e) => ai.setPersonalize(e.target.checked)} />
        Put my company name and tagline on the headline
      </label>
      {ai.busy && ai.stage && (
        <p className="st-note flex items-center gap-2 text-purple-700" role="status">
          <RefreshCw size={14} className="animate-spin shrink-0" />
          {ai.stage}
        </p>
      )}
      <button type="button" className="st-btn primary wide" disabled={ai.busy} onClick={() => ai.generate()}>
        {ai.busy ? <RefreshCw size={15} className="animate-spin" /> : <Sparkles size={15} />}
        {ai.busy ? t.studio.aiGenerating : `Generate design (${(ai.galleryIdx % count) + 1}/${ai.gallery.length})`}
      </button>
      <h3 className="st-title">AI gallery · {ai.gallery.length}</h3>
      {ai.gallery.map((g, i) => {
        const loaded = api.design.id === g.id || api.design.nameEn.includes(g.nameEn);
        return (
          <button key={g.id} type="button" className="st-template" aria-current={loaded} disabled={ai.busy} onClick={() => ai.generate(g)}>
            <ArtworkThumbnail design={g} bothSides allowFlip={false} />
            <span className="flex items-center justify-between gap-2">
              <span className="min-w-0">
                <span className="block text-[11px] text-slate-500">#{i + 1} · {g.categoryTag}</span>
                <span className="block text-[12px] font-semibold text-slate-900 truncate">{pick(api.lang, g)}</span>
              </span>
              <span className="shrink-0 text-[11px] font-semibold text-purple-700">{loaded ? "Loaded" : "Generate"}</span>
            </span>
          </button>
        );
      })}
    </>
  );
}

function ElementsPanel({ api }: { api: StudioApi }) {
  const { t } = api;
  const a = api.design.backgrounds.find((b) => b.sideId === api.sideId)?.accentColor || "#2563eb";
  const tiles: { label: string; icon: React.ReactNode; run: () => void }[] = [
    { label: "Colour block", icon: <Square size={22} />, run: () => api.add("shape", { backgroundColor: a }) },
    { label: "Rounded block", icon: <RectangleHorizontal size={22} />, run: () => api.add("shape", { backgroundColor: a, borderRadius: 18 }) },
    { label: "Circle", icon: <Circle size={22} />, run: () => api.add("shape", { backgroundColor: a, borderRadius: 999, width: 22, height: 22 * aspectOf(api) }) },
    { label: "Line", icon: <Minus size={22} />, run: () => api.add("divider", { color: api.ink }) },
    { label: "Offer ribbon", icon: <RectangleHorizontal size={22} />, run: () => api.add("shape", { width: 80, height: 10, content: "PROMOSI ISTIMEWA • SPECIAL OFFER • 特惠礼遇", fontSize: 12, color: "#0f172a", backgroundColor: "#facc15", borderRadius: 6 }) },
    { label: t.studio.addBadge, icon: <Award size={22} />, run: () => api.add("badge") },
    { label: t.studio.addQr, icon: <QrCode size={22} />, run: () => api.add("qr") },
    { label: t.studio.addContactBlock, icon: <MapPin size={22} />, run: () => api.add("contact-block") },
    { label: t.studio.addCalendarGrid, icon: <CalendarDays size={22} />, run: () => api.add("calendar-grid") },
  ];
  return (
    <>
      <h3 className="st-title">Shapes & labels</h3>
      <div className="st-tiles">
        {tiles.map((tile) => (
          <button key={tile.label} type="button" className="st-tile" onClick={tile.run}>
            {tile.icon}
            <span>{tile.label}</span>
          </button>
        ))}
      </div>
      <h3 className="st-title">Photo frames</h3>
      <p className="st-note">Drop a photo onto a frame, or select the frame and pick a photo.</p>
      <div className="st-tiles">
        <button type="button" className="st-tile" onClick={() => api.add("image")}>
          <ImageIcon size={22} />
          <span>Frame</span>
        </button>
        <button type="button" className="st-tile" onClick={() => api.add("image", { borderRadius: 999, width: 30, height: 30 * aspectOf(api) })}>
          <Circle size={22} />
          <span>Round frame</span>
        </button>
        <button type="button" className="st-tile" onClick={() => api.add("image", { x: 0, y: 0, width: 100, height: 100 })}>
          <Square size={22} />
          <span>Full page</span>
        </button>
      </div>
    </>
  );
}

const aspectOf = (api: StudioApi) => api.size.widthMm / api.size.heightMm;

function TextPanel({ api }: { api: StudioApi }) {
  const ink = api.ink;
  return (
    <>
      <p className="st-note">Double-click any text on the page to edit it in place.</p>
      <button type="button" className="st-text-add" onClick={() => api.add("text", { content: "Add a heading", fontSize: 34, fontWeight: "extrabold", color: ink })}>
        <span className="text-[21px] font-extrabold tracking-tight">Add a heading</span>
      </button>
      <button type="button" className="st-text-add" onClick={() => api.add("text", { content: "Add a subheading", fontSize: 20, fontWeight: "semibold", color: ink, height: 9 })}>
        <span className="text-[15px] font-semibold">Add a subheading</span>
      </button>
      <button type="button" className="st-text-add" onClick={() => api.add("text", { content: "Add a little bit of body text", fontSize: 13, fontWeight: "normal", color: ink, height: 8 })}>
        <span className="text-[13px]">Add a little bit of body text</span>
      </button>
      <button type="button" className="st-text-add" onClick={() => api.add("contact-block", { color: ink })}>
        <span className="text-[13px] font-semibold">{api.t.studio.addContactBlock}</span>
        <small>Phone, email and address in two lines</small>
      </button>
      <h3 className="st-title">Font pairings</h3>
      {[
        { label: "Editorial", font: "serif", weight: "semibold" as const, sub: "Fine print, finely made" },
        { label: "Bold & clean", font: "sans-serif", weight: "extrabold" as const, sub: "A supporting line of text" },
        { label: "Studio mono", font: "monospace", weight: "medium" as const, sub: "Specs, codes and prices" },
      ].map((p) => (
        <button
          key={p.label}
          type="button"
          className="st-text-add"
          onClick={() => api.add("text", { content: p.label, subContent: p.sub, fontFamily: p.font, fontWeight: p.weight, fontSize: 30, subFontSize: 13, color: ink, height: 18 })}
        >
          <span className="text-[19px]" style={{ fontFamily: p.font === "serif" ? "var(--font-serif), Georgia, serif" : p.font === "monospace" ? "ui-monospace, Menlo, monospace" : undefined, fontWeight: p.weight === "extrabold" ? 800 : p.weight === "semibold" ? 600 : 500 }}>
            {p.label}
          </span>
          <small>{p.sub}</small>
        </button>
      ))}
    </>
  );
}

function PhotosPanel({ api }: { api: StudioApi }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ImageCategory | "All">("All");
  const list = useMemo(
    () => IMAGE_LIBRARY.filter((i) => (category === "All" || i.category === category) && `${i.alt} ${i.category}`.toLowerCase().includes(query.toLowerCase())),
    [query, category]
  );
  const replacing = api.selected?.type === "image";
  return (
    <>
      <input className="st-input mb-2.5" type="search" placeholder="Search photos" aria-label="Search photos" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="st-chips" role="group" aria-label="Photo category">
        {(["All", ...IMAGE_CATEGORIES] as const).map((c) => (
          <button key={c} type="button" className="st-chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>
        ))}
      </div>
      <p className="st-note">{replacing ? "Click a photo to replace the selected one." : "Click to add, or drag onto the page or into a frame."}</p>
      <div className="st-photos">
        {list.map((img) => (
          <button
            key={img.id}
            type="button"
            className="st-photo"
            draggable
            aria-current={replacing && api.selected?.imageSrc === img.src}
            onDragStart={(e) => dragPhoto(e, img.src)}
            onClick={() => api.placePhoto(img.src)}
            aria-label={`${replacing ? "Use" : "Add"} photo: ${img.alt}`}
            title={img.alt}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.thumb} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      {!list.length && <p className="st-note">No photos match.</p>}
      <p className="st-note">{api.t.studio.freePhotos}</p>
    </>
  );
}

function UploadsPanel({ api }: { api: StudioApi }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <>
      <button type="button" className="st-btn primary wide" disabled={api.uploading} onClick={() => input.current?.click()}>
        <Upload size={15} />
        {api.uploading ? "Preparing…" : "Upload images"}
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
        className={over ? "st-drop over" : "st-drop"}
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
        <small>Logos and photos are resized for print and their location data is removed.</small>
      </div>
      <div className="st-photos">
        {api.uploads.map((u) => (
          <button key={u.id} type="button" className="st-photo" draggable onDragStart={(e) => dragPhoto(e, u.src)} onClick={() => api.placePhoto(u.src)} aria-label={`Add upload: ${u.name}`} title={u.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u.src} alt="" onLoad={(e) => !sizeOf(u.src) && remember(u.src, { w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />
          </button>
        ))}
      </div>
      {!api.uploads.length && <p className="st-note">Uploads stay in this browser session until you add them to a design.</p>}
    </>
  );
}

function BackgroundPanel({ api }: { api: StudioApi }) {
  const bg = api.sideBg;
  return (
    <>
      <p className="st-note">Changes apply to the {api.sideLabel.toLowerCase()}.</p>
      <label className="st-colour">
        Page colour
        <input type="color" value={isHex(bg.backgroundColor) ? bg.backgroundColor : "#ffffff"} onChange={(e) => api.setBackground({ backgroundColor: e.target.value }, "bg")} />
      </label>
      <div className="st-swatches">
        {SWATCHES.map((c) => (
          <button key={c} type="button" style={{ background: c }} aria-label={`Page colour ${c}`} aria-pressed={bg.backgroundColor === c} onClick={() => api.setBackground({ backgroundColor: c })} />
        ))}
      </div>
      <h3 className="st-title">Pattern & emblem</h3>
      <label className="st-colour">
        Accent colour
        <input type="color" value={isHex(bg.accentColor) ? bg.accentColor : "#2563eb"} onChange={(e) => api.setBackground({ accentColor: e.target.value }, "accent")} />
      </label>
      <label className="st-field">
        Pattern
        <select value={bg.pattern} onChange={(e) => api.setBackground({ pattern: e.target.value as SideBackground["pattern"] })}>
          {PATTERNS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </label>
      <label className="st-field">
        Vector emblem
        <select value={bg.graphic || "none"} onChange={(e) => api.setBackground({ graphic: e.target.value as SideBackground["graphic"] })}>
          {CRESTS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </label>
      {api.selected?.type === "image" && api.selected.imageSrc && (
        <button type="button" className="st-btn wide mt-2" onClick={api.photoAsBackground}>
          <ImageIcon size={15} />
          Use selected photo as background
        </button>
      )}
    </>
  );
}

function LayersPanel({ api }: { api: StudioApi }) {
  const layers = [...api.sideElements].reverse();
  return (
    <>
      <p className="st-note">{api.sideLabel} · top of the list is in front.</p>
      <ul className="st-list">
        {layers.map((el, i) => (
          <li key={el.id} className={api.selected?.id === el.id ? "active" : ""}>
            <button type="button" className="st-list-name" onClick={() => api.select(el.id)}>
              {el.type === "image" ? <ImageIcon size={14} /> : el.type === "shape" || el.type === "divider" ? <Shapes size={14} /> : el.type === "calendar-grid" ? <CalendarDays size={14} /> : el.type === "qr" ? <QrCode size={14} /> : <Type size={14} />}
              <span>{describe(el)}</span>
            </button>
            <button type="button" className="st-icon" aria-label="Bring forward" disabled={i === 0} onClick={() => api.reorder(el.id, "up")}>
              <ArrowUp size={14} />
            </button>
            <button type="button" className="st-icon" aria-label="Send backward" disabled={i === layers.length - 1} onClick={() => api.reorder(el.id, "down")}>
              <ArrowDown size={14} />
            </button>
            <button type="button" className="st-icon" aria-label="Delete layer" onClick={() => api.remove(el.id)}>
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>
      {!layers.length && <p className="st-note">This side is empty. Add text, shapes or photos.</p>}
    </>
  );
}

function OrderPanel({ api }: { api: StudioApi }) {
  const { order, t } = api;
  return (
    <>
      <label className="st-field">
        Design name
        <input type="text" value={order.name} onChange={(e) => order.setName(e.target.value)} />
      </label>
      <label className="st-field">
        {t.studio.paperStock}
        <select value={order.stockIdx} onChange={(e) => order.setStockIdx(Number(e.target.value))}>
          {order.stocks.map((s, i) => (
            <option key={s.label} value={i}>{s.label}</option>
          ))}
        </select>
      </label>
      <label className="st-field">
        {t.studio.finishing}
        <select value={order.finishing} onChange={(e) => order.setFinishing(e.target.value)}>
          {order.finishes.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </label>
      <div className="st-row">
        <label className="st-field" style={{ flex: 1 }}>
          {t.studio.quantity}
          <select value={order.quantity} onChange={(e) => order.setQuantity(Number(e.target.value))}>
            {(order.banner ? [1, 2, 4, 10, 25] : [100, 200, 500, 1000, 3000, 5000]).map((q) => (
              <option key={q} value={q}>{q.toLocaleString("en-MY")} {order.banner ? (q === 1 ? "unit" : "units") : "pcs"}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="st-field">
        Courier / delivery
        <select value={order.delivery} onChange={(e) => order.setDelivery(e.target.value)}>
          <option>Lalamove Same-Day Express (Klang Valley)</option>
          <option>PosLaju Corporate Malaysia</option>
          <option>GDEX Nationwide Courier</option>
          <option>Self-Pickup (Shah Alam Press Hub)</option>
        </select>
      </label>
      <div className="st-quote">
        <div className="st-quote-row">
          <span>Print subtotal ({order.quantity.toLocaleString("en-MY")} qty)</span>
          <span>RM {order.subtotal.toFixed(2)}</span>
        </div>
        <div className="st-quote-row">
          <span>Malaysia SST (6%)</span>
          <span>RM {order.sst.toFixed(2)}</span>
        </div>
        <div className="st-quote-total">
          <span>
            <span className="block text-[11px] text-slate-500">{t.studio.estimatedTotal}</span>
            <strong>RM {order.total.toFixed(2)}</strong>
          </span>
          <span className="text-[11px] font-medium text-emerald-700 whitespace-nowrap">300 DPI ready</span>
        </div>
      </div>
      <button type="button" className="st-btn primary wide" onClick={order.place}>
        <ShoppingBag size={15} />
        {t.studio.submitOrderBtn}
      </button>
      <div className="st-row mt-2">
        <button type="button" className="st-btn" style={{ flex: 1 }} onClick={order.save}>
          <Save size={14} />
          {t.studio.saveDesignBtn}
        </button>
      </div>
      <button type="button" className="st-btn wide mt-2 !bg-transparent text-blue-600" onClick={order.review}>
        <Send size={14} />
        {t.studio.sendAdminReviewBtn}
      </button>
    </>
  );
}
