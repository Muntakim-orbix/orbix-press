"use client";
// TODO(phase-0): narrow this legacy lookup when the component is refactored.
/** Layered design editor: tool rail and panels on the left, a contextual
 * toolbar above the page, direct manipulation on the page (move, resize,
 * rotate, snap, edit text in place) and a side strip below. Gestures preview
 * locally and commit once, so each move, resize or rotation is one undo step. */
import "./studio/studio.css";
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { usePress, createBlankDesign } from "@/context/PressContext";
import { TRANSLATIONS } from "@/data/translations";
import { DIMENSION_PRESETS, PAPER_STOCK_OPTIONS, FINISHING_OPTIONS } from "@/data/mockData";
import type { CanvasElement, CanvasElementType, DesignTemplate, ProductCategory, SideBackground } from "@/types/press";
import {
  AlertTriangle,
  BookOpen,
  Box,
  Calendar,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Flag,
  Grid3x3,
  Maximize2,
  Minimize2,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Redo2,
  Save,
  ShoppingBag,
  Sparkle,
  Undo2,
} from "lucide-react";
import { SideCanvas, SideGraphicIllustration, SidePatternLayer } from "./ArtworkThumbnail";
import { CanvasElementBody, canvasRootStyle, elementBoxStyle, u } from "./CanvasElementView";
import { Design3DStage } from "./Design3DPreview";
import { PANELS, PanelBody, type PanelId, type StudioApi, type Upload } from "./studio/StudioPanels";
import { StudioInspector } from "./studio/StudioInspector";
import { IMAGE_DRAG, SCALES_TYPE, TEXT_TYPES, describe, elementId, makeElement, prepareUpload, readableInk, remember, round, sizeOf } from "./studio/model";

type Mode = "edit" | "proof" | "3d";
type Point = { x: number; y: number };
type Gesture =
  | { kind: "move"; origin: CanvasElement; start: Point; moved: boolean }
  | { kind: "resize"; origin: CanvasElement; start: Point; handle: string }
  | { kind: "rotate"; origin: CanvasElement; center: Point };
type Update = (fn: (d: DesignTemplate) => DesignTemplate, group?: string) => void;

const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const rad = (d: number) => (d * Math.PI) / 180;
const rotate = (p: Point, deg: number): Point => ({
  x: p.x * Math.cos(rad(deg)) - p.y * Math.sin(rad(deg)),
  y: p.x * Math.sin(rad(deg)) + p.y * Math.cos(rad(deg)),
});
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const defaultQuantity = (p: ProductCategory) => (p === "visiting-card" ? 500 : p === "brochure" ? 1000 : p === "calendar" ? 200 : 4);
/** Layers whose words or codes must stay inside the safe zone. */
const needsSafeZone = (el: CanvasElement) =>
  el.type === "qr" || el.type === "calendar-grid" || (TEXT_TYPES.includes(el.type) && !!(el.content || el.subContent));

export const DesignStudio: React.FC = () => {
  const {
    lang,
    role,
    studioProduct,
    setStudioProduct,
    studioMode,
    setStudioMode,
    activeDesign,
    setActiveDesign,
    templates,
    savedDesigns,
    saveDesignToLibrary,
    createOrderFromDesign,
    submitDesignForAdminReview,
    setActiveView,
    showToast,
  } = usePress();
  const t = TRANSLATIONS[lang];

  // ---- Product, size and side --------------------------------------------------
  const productPresets = DIMENSION_PRESETS.filter((d) => d.product === studioProduct);
  const currentPreset =
    DIMENSION_PRESETS.find((d) => d.id === activeDesign.dimensionId) || productPresets[0] || DIMENSION_PRESETS[0]!;
  const [widthMm, setWidthMm] = useState(currentPreset.widthMm);
  const [heightMm, setHeightMm] = useState(currentPreset.heightMm);
  const [sideId, setSideId] = useState(currentPreset.sides[0]?.id || "front");
  const sides = currentPreset.sides;
  const side = sides.find((s) => s.id === sideId) || sides[0];
  const sideName = (s: (typeof sides)[number]) => (lang === "ms" ? s.labelMs : lang === "zh" ? s.labelZh : s.labelEn);
  const aspect = widthMm / heightMm;

  // A new preset (template, product or size change) resets the page size and side.
  useEffect(() => {
    setWidthMm(currentPreset.widthMm);
    setHeightMm(currentPreset.heightMm);
    setSideId((s) => (currentPreset.sides.some((x) => x.id === s) ? s : currentPreset.sides[0]?.id || "front"));
  }, [currentPreset]);

  // ---- History -------------------------------------------------------------------
  const designRef = useRef(activeDesign);
  designRef.current = activeDesign;
  const [past, setPast] = useState<DesignTemplate[]>([]);
  const [future, setFuture] = useState<DesignTemplate[]>([]);
  const lastGroup = useRef<{ key: string; at: number } | null>(null);
  /** Every change goes through here. Changes sharing a `group` within a moment
   * (typing, dragging a colour or a slider) become one undo step. */
  const edit: Update = useCallback(
    (fn, group) => {
      const prev = designRef.current;
      const next = fn(prev);
      if (next === prev) return;
      const now = Date.now();
      const same = !!group && lastGroup.current?.key === group && now - lastGroup.current.at < 1200;
      lastGroup.current = group ? { key: group, at: now } : null;
      if (!same) {
        setPast((p) => [...p.slice(-59), prev]);
        setFuture([]);
      }
      designRef.current = next;
      setActiveDesign(next);
    },
    [setActiveDesign]
  );
  const undo = () => {
    if (!past.length) return;
    const prev = past[past.length - 1]!;
    setPast(past.slice(0, -1));
    setFuture((f) => [designRef.current, ...f]);
    lastGroup.current = null;
    designRef.current = prev;
    setActiveDesign(prev);
  };
  const redo = () => {
    if (!future.length) return;
    const next = future[0]!;
    setFuture(future.slice(1));
    setPast((p) => [...p, designRef.current]);
    lastGroup.current = null;
    designRef.current = next;
    setActiveDesign(next);
  };

  // ---- Editor state ----------------------------------------------------------------
  const [mode, setMode] = useState<Mode>("edit");
  const [panel, setPanel] = useState<PanelId | null>(studioMode === "ai" ? "ai" : "design");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [ghost, setGhost] = useState<CanvasElement | null>(null);
  const ghostRef = useRef<CanvasElement | null>(null);
  ghostRef.current = ghost;
  const [guides, setGuides] = useState<{ x: number[]; y: number[] }>({ x: [], y: [] });
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [showGuides, setShowGuides] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [stageSize, setStageSize] = useState({ w: 800, h: 520 });
  const [full, setFull] = useState(false);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [uploading, setUploading] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const clipboard = useRef<CanvasElement | null>(null);

  useEffect(() => {
    if (studioMode === "ai") setPanel("ai");
  }, [studioMode]);
  // On a phone the page comes first; tools open from the rail.
  useEffect(() => {
    if (studioMode !== "ai" && window.matchMedia("(max-width: 860px)").matches) setPanel(null);
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A different design (template, AI, another page opening the studio) starts unselected.
  useEffect(() => {
    setSelectedId(null);
    setEditingId(null);
  }, [activeDesign.id]);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setStageSize({ w: entry!.contentRect.width, h: entry!.contentRect.height }));
    observer.observe(el);
    return () => observer.disconnect();
  }, [mode]);

  const sideBg: SideBackground = {
    ...(activeDesign.backgrounds.find((b) => b.sideId === sideId) ||
      activeDesign.backgrounds[0] || { backgroundColor: "#ffffff", accentColor: "#2563eb", pattern: "none" }),
    sideId,
  };
  const sideElements = activeDesign.elements.filter((el) => el.sideId === sideId);
  const selected = sideElements.find((el) => el.id === selectedId) || null;
  const ink = readableInk(sideBg.backgroundColor);
  const hOf = (el: CanvasElement) => Math.max(el.height, heights[el.id] ?? 0);
  const folds =
    studioProduct !== "brochure" ? [] : activeDesign.dimensionId.includes("trifold") ? [100 / 3, 200 / 3] : [50];

  /** Ends in-place editing by blurring it, so its text is committed first. */
  const stopEditing = () => {
    const el = document.activeElement as HTMLElement | null;
    if (el?.isContentEditable) el.blur();
    setEditingId(null);
  };

  // ---- Layer operations ------------------------------------------------------------------
  const update = (id: string, patch: Partial<CanvasElement>, group?: string) =>
    edit((d) => ({ ...d, elements: d.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)) }), group && `${id}:${group}`);
  const insert = (el: CanvasElement, at?: number) => {
    edit((d) => {
      const elements = [...d.elements];
      elements.splice(at ?? elements.length, 0, el);
      return { ...d, elements };
    });
    setSelectedId(el.id);
    setMode("edit");
  };
  const add = (type: CanvasElementType, p: Partial<CanvasElement> = {}) => insert(makeElement(type, sideId, ink, aspect, p));
  const remove = (id: string) => {
    edit((d) => ({ ...d, elements: d.elements.filter((e) => e.id !== id) }));
    setSelectedId(null);
  };
  const duplicate = (el: CanvasElement) =>
    insert({ ...clone(el), id: elementId(), sideId, x: round(el.x + 3), y: round(el.y + 3) });
  /** Moves a layer among the layers on its own side. */
  const reorder = (id: string, to: "up" | "down" | "front" | "back") =>
    edit((d) => {
      const i = d.elements.findIndex((e) => e.id === id);
      if (i < 0) return d;
      const same = d.elements.flatMap((e, k) => (e.sideId === d.elements[i]!.sideId ? [k] : []));
      const pos = same.indexOf(i);
      const target = Math.max(0, Math.min(same.length - 1, to === "front" ? same.length - 1 : to === "back" ? 0 : pos + (to === "up" ? 1 : -1)));
      if (target === pos) return d;
      const elements = [...d.elements];
      const el = elements.splice(i, 1)[0]!;
      elements.splice(same[target]!, 0, el);
      return { ...d, elements };
    });
  const align = (el: CanvasElement, to: "left" | "center" | "right" | "middle") =>
    update(
      el.id,
      to === "left" ? { x: 6 } : to === "right" ? { x: round(94 - el.width) } : to === "center" ? { x: round(50 - el.width / 2) } : { y: round(50 - hOf(el) / 2) }
    );
  const setBackground = (patch: Partial<SideBackground>, group?: string) =>
    edit((d) => {
      const exists = d.backgrounds.some((b) => b.sideId === sideId);
      return {
        ...d,
        backgrounds: exists
          ? d.backgrounds.map((b) => (b.sideId === sideId ? { ...b, ...patch } : b))
          : [...d.backgrounds, { ...sideBg, ...patch }],
      };
    }, group && `bg:${sideId}:${group}`);

  /** New photos land at their own proportions just above the side's other
   * photos, so text stays on top. A selected (or dropped-on) frame swaps its photo. */
  const placePhoto = (src: string, size?: { w: number; h: number }, at?: Point, into?: CanvasElement) => {
    const target = into ?? (selected?.type === "image" ? selected : undefined);
    if (target) return update(target.id, { imageSrc: src });
    const put = (s: { w: number; h: number }) => {
      const r = s.w / s.h;
      let w = 45, h = (w * aspect) / r;
      if (h > 80) {
        h = 80;
        w = (h * r) / aspect;
      }
      const c = at ?? { x: 50, y: 50 };
      const el = makeElement("image", sideId, ink, aspect, { imageSrc: src, x: round(c.x - w / 2), y: round(c.y - h / 2), width: round(w), height: round(h) });
      let index = 0;
      designRef.current.elements.forEach((e, i) => {
        if (e.sideId === sideId && e.type === "image") index = i + 1;
      });
      if (!designRef.current.elements.some((e) => e.sideId === sideId && e.type === "image"))
        index = Math.max(0, designRef.current.elements.findIndex((e) => e.sideId === sideId));
      insert(el, index);
    };
    const known = size ?? sizeOf(src);
    if (known) return put(known);
    const img = new Image();
    img.onload = () => {
      remember(src, { w: img.naturalWidth, h: img.naturalHeight });
      put({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => put({ w: 4, h: 3 });
    img.src = src;
  };
  const upload = async (files: File[], at?: Point) => {
    if (!files.length) return;
    setUploading(true);
    try {
      for (const file of files.slice(0, 10)) {
        const { src, size } = await prepareUpload(file);
        remember(src, size);
        setUploads((list) => [{ id: elementId(), src, name: file.name }, ...list]);
        if (at) placePhoto(src, size, at);
      }
      showToast(files.length === 1 ? "Image ready to use" : `${Math.min(files.length, 10)} images ready to use`);
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  // ---- Designs: product, templates, blank, AI ----------------------------------------
  const stockOptions = PAPER_STOCK_OPTIONS[studioProduct];
  const finishingOptions = FINISHING_OPTIONS[studioProduct];
  const [stockIdx, setStockIdx] = useState(0);
  const [finishing, setFinishing] = useState(finishingOptions[0]);
  const [quantity, setQuantity] = useState(defaultQuantity(studioProduct));
  const [delivery, setDelivery] = useState("Lalamove Same-Day Express (Klang Valley)");

  const loadDesign = (design: DesignTemplate) => {
    const copy = clone(design);
    edit(() => copy);
    const preset = DIMENSION_PRESETS.find((d) => d.id === copy.dimensionId) || currentPreset;
    setSideId(preset.sides[0]?.id || "front");
    setSelectedId(null);
    setMode("edit");
  };
  const selectProduct = (product: ProductCategory) => {
    setStudioProduct(product);
    loadDesign(templates.find((tp) => tp.product === product) || createBlankDesign(product));
    setStockIdx(0);
    setFinishing(FINISHING_OPTIONS[product][0]);
    setQuantity(defaultQuantity(product));
    setAiGalleryIdx(0);
  };

  const [aiCompany, setAiCompany] = useState("Warisan Batik & Kopi Sdn Bhd");
  const [aiTagline, setAiTagline] = useState("Authentic Malaysian Craft & Specialty Roastery • Halal Certified");
  const [aiIndustry, setAiIndustry] = useState("F&B / Kopitiam & Hospitality");
  const [aiLangMode, setAiLangMode] = useState("Trilingual (BM + EN + 中文)");
  const [aiPersonalize, setAiPersonalize] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiStage, setAiStage] = useState<string | null>(null);
  const [aiGalleryIdx, setAiGalleryIdx] = useState(0);
  const gallery = templates.filter((tp) => tp.product === studioProduct);

  // Simulates AI generation in three steps, then loads a finished gallery design.
  const generateAi = (explicit?: DesignTemplate) => {
    if (aiBusy) return;
    setAiBusy(true);
    setAiStage("1/3 Analyzing Malaysian industry & typography brief...");
    setTimeout(() => setAiStage("2/3 Synthesizing Front & Back vector motifs from CetakPro AI Gallery..."), 280);
    setTimeout(() => setAiStage("3/3 Calibrating 300 DPI CMYK plates & 3mm bleed safe zones..."), 560);
    setTimeout(() => {
      const chosen = explicit || gallery[aiGalleryIdx % gallery.length] || templates[0]!;
      if (!explicit && gallery.length > 0) setAiGalleryIdx((aiGalleryIdx + 1) % gallery.length);
      else if (explicit) {
        const found = gallery.findIndex((g) => g.id === explicit.id);
        if (found >= 0) setAiGalleryIdx(found);
      }
      const cloned = clone(chosen);
      if (aiPersonalize && aiCompany.trim()) {
        const i = cloned.elements.findIndex((el) => el.sideId === "front" && el.type === "text");
        if (i >= 0) cloned.elements[i] = { ...cloned.elements[i]!, content: aiCompany.toUpperCase(), subContent: aiTagline || cloned.elements[i]!.subContent };
      }
      const design: DesignTemplate = {
        ...cloned,
        id: `saved-ai-${studioProduct}-${Date.now()}`,
        nameEn: aiPersonalize ? `AI Gallery: ${aiCompany} (${cloned.categoryTag})` : `AI Synthesized: ${cloned.nameEn}`,
        nameMs: aiPersonalize ? `Galeri AI: ${aiCompany} (${cloned.categoryTag})` : `Rekaan AI: ${cloned.nameMs}`,
        nameZh: aiPersonalize ? `AI 画廊生成：${aiCompany}` : `AI 画廊精选：${cloned.nameZh}`,
        source: "ai",
        aiPromptUsed: `${aiCompany} | ${aiIndustry} | Gallery Base: ${cloned.nameEn} | ${aiLangMode}`,
        createdAt: "2026-10-22 15:40",
      };
      loadDesign(design);
      saveDesignToLibrary(design);
      setAiBusy(false);
      setAiStage(null);
      showToast(`AI Generated & Loaded "${cloned.nameEn}" from Gallery (Front & Back ready)!`);
    }, 850);
  };

  // ---- Quote --------------------------------------------------------------------------
  const stockMultiplier = stockOptions[stockIdx]?.multiplier || 1.0;
  const qtyFactor =
    studioProduct === "visiting-card" ? quantity / 100 : studioProduct === "brochure" ? quantity / 1000 : studioProduct === "calendar" ? quantity / 100 : quantity;
  const subtotal = Number(((activeDesign.basePriceRm || 50) * stockMultiplier * Math.max(1, qtyFactor * 0.65)).toFixed(2));
  const sst = Number((subtotal * 0.06).toFixed(2));
  const total = Number((subtotal + sst).toFixed(2));

  const placeOrder = () => {
    saveDesignToLibrary(activeDesign);
    createOrderFromDesign({
      product: studioProduct,
      design: activeDesign,
      dimensionLabel: `${widthMm}mm × ${heightMm}mm (${sides.length} Sides)`,
      paperStock: stockOptions![stockIdx]!.label,
      finishing: finishing!,
      quantity,
      totalRm: total,
      deliveryMethod: delivery,
    });
    setActiveView("customer-portal");
  };
  const sendForReview = () =>
    submitDesignForAdminReview({
      title: `${activeDesign.nameEn} (${widthMm}×${heightMm}mm)`,
      clientName: role === "customer" ? "Ahmad Faiz (Kopi Kita Sdn Bhd)" : "Corporate Client MY",
      product: studioProduct,
      dimensionLabel: `${widthMm}mm × ${heightMm}mm`,
      designerName: "Jason Tan (Pre-Press DTP)",
      cmykVerified: true,
      bleedVerified: showGuides,
      dpiResolution: 300,
      notes: `Prepared ${sides.length}-side layout on ${stockOptions![stockIdx]!.label} with ${finishing}. Ready for Admin sign-off.`,
      designSnapshot: activeDesign,
    });

  // ---- Preflight ------------------------------------------------------------------------
  const nearTrim = sideElements.filter((el) => needsSafeZone(el) && (el.x < 3 || el.y < 3 || el.x + el.width > 97 || el.y + hOf(el) > 97));
  const fitSafeZone = () => {
    const ids = new Set(nearTrim.map((el) => el.id));
    edit((d) => ({
      ...d,
      elements: d.elements.map((el) => {
        if (!ids.has(el.id)) return el;
        const w = Math.min(el.width, 88);
        const h = hOf(el);
        return { ...el, width: w, x: round(Math.max(6, Math.min(94 - w, el.x))), y: round(Math.max(6, Math.min(94 - h, el.y))) };
      }),
    }));
    showToast("All layers aligned safely inside the 5mm Safe Zone margin.");
  };

  // ---- Direct manipulation ------------------------------------------------------------------
  // Measure each layer's real height: text boxes grow with their words.
  useLayoutEffect(() => {
    const s = sheet.current;
    if (!s || !s.offsetHeight) return;
    const next: Record<string, number> = {};
    s.querySelectorAll<HTMLElement>("[data-el]").forEach((n) => {
      next[n.dataset.el!] = round((n.offsetHeight / s.offsetHeight) * 100);
    });
    setHeights((prev) => {
      const keys = Object.keys(next);
      return keys.length === Object.keys(prev).length && keys.every((k) => Math.abs((prev[k] ?? -1) - next[k]!) < 0.05) ? prev : next;
    });
  }, [activeDesign, sideId, editingId, mode, widthMm, heightMm]);

  const toPx = (e: { clientX: number; clientY: number }) => {
    const r = sheet.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, W: r.width, H: r.height };
  };
  const toPercent = (e: { clientX: number; clientY: number }) => {
    const p = toPx(e);
    return { x: (p.x / p.W) * 100, y: (p.y / p.H) * 100 };
  };
  /** Snap a moving box to page edges, centre, folds and other layers. */
  const snap = (el: CanvasElement, W: number, H: number) => {
    if (el.rotation) {
      setGuides({ x: [], y: [] });
      return el;
    }
    const xs = [0, 50, 100, ...folds];
    const ys = [0, 50, 100];
    for (const o of sideElements)
      if (o.id !== el.id) {
        xs.push(o.x, o.x + o.width / 2, o.x + o.width);
        ys.push(o.y, o.y + hOf(o) / 2, o.y + hOf(o));
      }
    const best = (pos: number, size: number, lines: number[], tol: number) => {
      let out = { pos, line: NaN, d: tol };
      for (const off of [0, size / 2, size])
        for (const c of lines) if (Math.abs(pos + off - c) < out.d) out = { pos: c - off, line: c, d: Math.abs(pos + off - c) };
      return out;
    };
    const bx = best(el.x, el.width, xs, (6 / W) * 100);
    const by = best(el.y, hOf(el), ys, (6 / H) * 100);
    setGuides({ x: isNaN(bx.line) ? [] : [bx.line], y: isNaN(by.line) ? [] : [by.line] });
    return { ...el, x: bx.pos, y: by.pos };
  };
  const begin = (e: ReactPointerEvent, el: CanvasElement, kind: Gesture["kind"], handle = "") => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    setSelectedId(el.id);
    stopEditing();
    const p = toPx(e);
    const origin = { ...el, height: hOf(el) };
    gesture.current =
      kind === "move" ? { kind, origin, start: p, moved: false }
      : kind === "resize" ? { kind, origin, start: p, handle }
      : { kind, origin, center: { x: ((origin.x + origin.width / 2) / 100) * p.W, y: ((origin.y + origin.height / 2) / 100) * p.H } };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const drag = (e: ReactPointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    const p = toPx(e);
    const o = g.origin;
    if (g.kind === "move") {
      const dx = p.x - g.start.x, dy = p.y - g.start.y;
      if (!g.moved && Math.hypot(dx, dy) < 3) return;
      g.moved = true;
      setGhost(snap({ ...o, x: o.x + (dx / p.W) * 100, y: o.y + (dy / p.H) * 100 }, p.W, p.H));
    } else if (g.kind === "resize") {
      const rot = o.rotation || 0;
      const ox = (o.x / 100) * p.W, oy = (o.y / 100) * p.H, ow = (o.width / 100) * p.W, oh = (o.height / 100) * p.H;
      const d = rotate({ x: p.x - g.start.x, y: p.y - g.start.y }, -rot);
      const sx = g.handle.includes("e") ? 1 : g.handle.includes("w") ? -1 : 0;
      const sy = g.handle.includes("s") ? 1 : g.handle.includes("n") ? -1 : 0;
      let w = Math.max(8, ow + sx * d.x), h = Math.max(o.type === "divider" ? 1 : 8, oh + sy * d.y);
      const corner = !!(sx && sy);
      // Corners keep proportions for photos and scale type; Shift frees them.
      if (corner && (o.type === "image" || SCALES_TYPE.includes(o.type)) !== e.shiftKey) {
        const s = Math.max(w / ow, h / oh);
        w = ow * s;
        h = oh * s;
      }
      const shift = rotate({ x: (sx * (w - ow)) / 2, y: (sy * (h - oh)) / 2 }, rot);
      const cx = ox + ow / 2 + shift.x, cy = oy + oh / 2 + shift.y;
      const next: CanvasElement = { ...o, x: ((cx - w / 2) / p.W) * 100, y: ((cy - h / 2) / p.H) * 100, width: (w / p.W) * 100, height: (h / p.H) * 100 };
      if (corner && !e.shiftKey && SCALES_TYPE.includes(o.type)) {
        const k = w / ow;
        next.fontSize = Math.max(4, Math.round(o.fontSize * k * 10) / 10);
        if (o.subFontSize) next.subFontSize = Math.max(4, Math.round(o.subFontSize * k * 10) / 10);
      }
      setGhost(next);
    } else {
      let angle = (Math.atan2(p.y - g.center.y, p.x - g.center.x) * 180) / Math.PI + 90;
      if (angle > 180) angle -= 360;
      const snapped = Math.round(angle / 15) * 15;
      if (e.shiftKey || Math.abs(angle - snapped) < 4) angle = snapped;
      setGhost({ ...o, rotation: Math.round(angle) });
    }
  };
  const end = () => {
    const g = gesture.current;
    const gh = ghostRef.current;
    gesture.current = null;
    setGuides({ x: [], y: [] });
    if (g && gh && gh.id === g.origin.id) {
      if (g.kind === "move") update(gh.id, { x: round(gh.x), y: round(gh.y) });
      else if (g.kind === "rotate") update(gh.id, { rotation: gh.rotation });
      else
        update(gh.id, {
          x: round(gh.x),
          y: round(gh.y),
          width: round(gh.width),
          height: round(gh.height),
          ...(gh.fontSize !== g.origin.fontSize ? { fontSize: gh.fontSize, subFontSize: gh.subFontSize } : {}),
        });
    }
    setGhost(null);
  };

  // ---- Keyboard ------------------------------------------------------------------------------
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable || document.querySelector('[role="dialog"]')) return;
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (mod && k === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && k === "y") {
        e.preventDefault();
        redo();
        return;
      }
      if (mode !== "edit") return;
      if (mod && k === "v" && clipboard.current) {
        e.preventDefault();
        duplicate(clipboard.current);
        return;
      }
      if (!selected) return;
      if (e.key === "Escape") setSelectedId(null);
      else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove(selected.id);
      } else if (mod && k === "d") {
        e.preventDefault();
        duplicate(selected);
      } else if (mod && k === "c") clipboard.current = selected;
      else if (e.key === "]") reorder(selected.id, mod ? "front" : "up");
      else if (e.key === "[") reorder(selected.id, mod ? "back" : "down");
      else if (e.key === "Enter" && TEXT_TYPES.includes(selected.type)) {
        e.preventDefault();
        setEditingId(selected.id);
      } else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        const step = e.shiftKey ? 2 : 0.25;
        update(
          selected.id,
          {
            x: round(selected.x + (e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0)),
            y: round(selected.y + (e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0)),
          },
          "nudge"
        );
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  // ---- Panel API -------------------------------------------------------------------------------
  const openPanel = (id: PanelId | null) => {
    setPanel(id);
    if (id === "ai") setStudioMode("ai");
    else if (id === "design" && studioMode === "ai") setStudioMode("store");
  };
  const storeTemplates = [
    ...templates.filter((tp) => tp.product === studioProduct),
    ...savedDesigns.filter((sd) => sd.product === studioProduct && !templates.some((tp) => tp.id === sd.id)),
  ];
  const api: StudioApi = {
    lang,
    t,
    design: activeDesign,
    sideId,
    sideLabel: side ? sideName(side) : sideId,
    sideBg,
    sideElements,
    selected,
    ink,
    add,
    update,
    remove,
    select: (id) => {
      setSelectedId(id);
      setMode("edit");
    },
    reorder,
    setBackground,
    placePhoto: (src) => placePhoto(src),
    photoAsBackground: () => {
      if (!selected) return;
      edit((d) => {
        const rest = d.elements.filter((e) => e.id !== selected.id);
        const first = rest.findIndex((e) => e.sideId === sideId);
        rest.splice(first < 0 ? rest.length : first, 0, { ...selected, x: 0, y: 0, width: 100, height: 100, rotation: 0, borderRadius: 0 });
        return { ...d, elements: rest };
      });
    },
    uploads,
    uploading,
    upload: (files) => void upload(files),
    size: {
      presets: productPresets,
      current: currentPreset,
      widthMm,
      heightMm,
      setWidthMm,
      setHeightMm,
      choose: (id) => edit((d) => ({ ...d, dimensionId: id })),
    },
    templates: storeTemplates,
    loadTemplate: (tpl) => {
      setStudioMode("store");
      loadDesign(tpl);
      showToast("Template loaded. Undo (⌘Z) brings back your previous design.");
    },
    startBlank: () => {
      setStudioMode("blank");
      loadDesign(createBlankDesign(studioProduct));
    },
    ai: {
      company: aiCompany,
      setCompany: setAiCompany,
      tagline: aiTagline,
      setTagline: setAiTagline,
      industry: aiIndustry,
      setIndustry: setAiIndustry,
      langMode: aiLangMode,
      setLangMode: setAiLangMode,
      personalize: aiPersonalize,
      setPersonalize: setAiPersonalize,
      busy: aiBusy,
      stage: aiStage,
      gallery,
      galleryIdx: aiGalleryIdx,
      generate: generateAi,
    },
    order: {
      name: activeDesign.nameEn,
      setName: (nameEn) => edit((d) => ({ ...d, nameEn }), "name"),
      stocks: stockOptions,
      stockIdx,
      setStockIdx,
      finishes: finishingOptions,
      finishing: finishing!,
      setFinishing,
      quantity,
      setQuantity,
      banner: studioProduct === "banner",
      delivery,
      setDelivery,
      subtotal,
      sst,
      total,
      save: () => saveDesignToLibrary(activeDesign),
      place: placeOrder,
      review: sendForReview,
    },
  };

  // ---- Render --------------------------------------------------------------------------------------
  const fit = Math.max(160, Math.min(stageSize.w - 64, (stageSize.h - 100) * aspect));
  const width = fit * zoom;
  const shown = sideElements.map((el) => (ghost && ghost.id === el.id ? ghost : el));
  const active = ghost ?? selected;
  const editing = mode === "edit";
  const presetAspect = currentPreset.widthMm / currentPreset.heightMm;
  const products: { id: ProductCategory; label: string; icon: React.ReactNode }[] = [
    { id: "visiting-card", label: t.nav.visitingCard, icon: <CreditCard className="w-4 h-4" /> },
    { id: "brochure", label: t.nav.brochure, icon: <BookOpen className="w-4 h-4" /> },
    { id: "calendar", label: t.nav.calendar, icon: <Calendar className="w-4 h-4" /> },
    { id: "banner", label: t.nav.banner, icon: <Flag className="w-4 h-4" /> },
  ];

  return (
    <div className={full ? "studio-full" : "max-w-[1440px] mx-auto px-3 sm:px-5 py-4 sm:py-5 space-y-4"}>
      {!full && (
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="space-y-1 min-w-0">
            <p className="text-[13px] font-medium text-slate-500">CMYK · 300 DPI · 3 mm bleed</p>
            <h1 className="text-[26px] sm:text-[30px] leading-[1.1] font-semibold tracking-tighter text-slate-900">{t.studio.title}</h1>
          </div>
          <div role="tablist" aria-label="Product" className="no-scrollbar overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0 order-last w-full lg:order-none lg:w-auto">
            <div className="inline-flex gap-0.5 bg-slate-900/[0.06] p-1 rounded-full">
              {products.map((prod) => {
                const on = studioProduct === prod.id;
                return (
                  <button
                    key={prod.id}
                    onClick={() => selectProduct(prod.id)}
                    role="tab"
                    aria-selected={on}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-all duration-300 ease-spring ${
                      on ? "bg-elevated text-slate-900 shadow-apple-sm" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span className={on ? "text-blue-600" : "text-slate-400"}>{prod.icon}</span>
                    <span>{prod.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="st-btn" onClick={() => saveDesignToLibrary(activeDesign)}>
              <Save size={15} />
              <span className="hidden sm:inline">{t.studio.saveDesignBtn}</span>
            </button>
            <button type="button" className="st-btn primary" onClick={() => openPanel("order")}>
              <ShoppingBag size={15} />
              Order · RM {total.toFixed(2)}
            </button>
          </div>
        </header>
      )}

      <div className={panel ? "studio-editor" : "studio-editor panel-closed"}>
        <nav className="st-rail" aria-label="Editor tools">
          {PANELS.map((p, i) => {
            const Icon = p.icon;
            return (
              <React.Fragment key={p.id}>
                {i === PANELS.length - 1 && <span className="st-rail-gap" />}
                <button type="button" aria-pressed={panel === p.id} onClick={() => openPanel(panel === p.id ? null : p.id)}>
                  <Icon size={20} />
                  <span>{p.label}</span>
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {panel && (
          <aside className="st-panel" aria-label={PANELS.find((p) => p.id === panel)?.label}>
            <div className="st-panel-head">
              <h2>{PANELS.find((p) => p.id === panel)?.label}</h2>
              <button type="button" className="st-icon" aria-label="Close panel" onClick={() => setPanel(null)}>
                <PanelLeftClose size={17} />
              </button>
            </div>
            <div className="st-panel-body">
              <PanelBody id={panel} api={api} />
            </div>
          </aside>
        )}

        <section className="st-main">
          <div className="st-toolbar">
            {!panel && (
              <button type="button" className="st-icon" aria-label="Open tools panel" onClick={() => openPanel("design")}>
                <PanelLeftOpen size={18} />
              </button>
            )}
            <div className="st-segmented" role="group" aria-label="View">
              <button type="button" aria-pressed={mode === "edit"} onClick={() => setMode("edit")}>Edit</button>
              <button type="button" aria-pressed={mode === "proof"} onClick={() => { stopEditing(); setSelectedId(null); setMode("proof"); }}>
                <Sparkle size={13} />
                Proof
              </button>
              <button type="button" aria-pressed={mode === "3d"} onClick={() => { stopEditing(); setSelectedId(null); setMode("3d"); }}>
                <Box size={13} />
                3D
              </button>
            </div>
            {editing && active ? (
              <StudioInspector
                el={active}
                a={{
                  update: (patch, group) => update(active.id, patch, group),
                  duplicate: () => duplicate(active),
                  remove: () => remove(active.id),
                  forward: () => reorder(active.id, "up"),
                  backward: () => reorder(active.id, "down"),
                  align: (to) => align(active, to),
                  editText: () => setEditingId(active.id),
                  replaceImage: () => openPanel("photos"),
                }}
              />
            ) : (
              <div className="inspector-bar quiet">
                {editing && (
                  <label className="tool-swatch" title="Page colour">
                    <span className="sr-only">Page colour</span>
                    <input type="color" value={/^#[0-9a-f]{6}$/i.test(sideBg.backgroundColor) ? sideBg.backgroundColor : "#ffffff"} onChange={(e) => setBackground({ backgroundColor: e.target.value }, "bg")} />
                  </label>
                )}
                <span>
                  {side ? sideName(side) : ""} · {widthMm} × {heightMm} mm
                </span>
                <span className="hidden xl:inline">
                  {mode === "edit"
                    ? "Click a layer to edit it · double-click text to type · drag photos onto the page"
                    : mode === "proof"
                      ? `${finishing} on ${stockOptions[stockIdx]?.label}`
                      : "Drag to turn the print"}
                </span>
              </div>
            )}
            <div className="st-history">
              <button type="button" className="st-icon" title="Undo (⌘Z)" aria-label="Undo" disabled={!past.length} onClick={undo}>
                <Undo2 size={17} />
              </button>
              <button type="button" className="st-icon" title="Redo (⇧⌘Z)" aria-label="Redo" disabled={!future.length} onClick={redo}>
                <Redo2 size={17} />
              </button>
              <button type="button" className="st-icon" title={full ? "Exit full screen" : "Full screen"} aria-label={full ? "Exit full screen" : "Full screen"} onClick={() => setFull(!full)}>
                {full ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
              </button>
            </div>
          </div>

          <div
            ref={stage}
            className={`st-stage ${mode === "edit" ? (showGrid ? "canvas-grid-bg" : "") : "dark"} ${mode === "3d" ? "three" : ""}`}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedId(null);
                stopEditing();
              }
            }}
          >
            {mode === "3d" ? (
              <div className="theme-fixed">
                <Design3DStage design={activeDesign} height={Math.max(320, stageSize.h - 40)} />
              </div>
            ) : (
              <div className="st-sheet-wrap" style={{ width }}>
                <div className="st-sheet-label">
                  <span>{mode === "proof" ? `Print proof · ${side ? sideName(side) : ""}` : side ? sideName(side) : ""}</span>
                  <span className="tabular-nums">{widthMm} × {heightMm} mm</span>
                </div>
                <div
                  ref={sheet}
                  className={`st-sheet theme-fixed ${editing ? "editing" : "proof"}`}
                  style={{ ...canvasRootStyle, aspectRatio: `${widthMm} / ${heightMm}`, borderRadius: 4 }}
                  onPointerDown={(e) => {
                    const target = e.target as HTMLElement;
                    if (!target.closest("[data-el]") && !target.closest(".st-selection")) {
                      setSelectedId(null);
                      stopEditing();
                    }
                  }}
                  onPointerMove={drag}
                  onPointerUp={end}
                  onPointerCancel={end}
                  onDragOver={(e) => {
                    if (editing && (e.dataTransfer.types.includes(IMAGE_DRAG) || e.dataTransfer.types.includes("Files"))) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const at = toPercent(e);
                    const hit = (e.target as HTMLElement).closest<HTMLElement>("[data-el]")?.dataset.el;
                    const into = sideElements.find((el) => el.id === hit && el.type === "image");
                    const src = e.dataTransfer.getData(IMAGE_DRAG);
                    if (src) placePhoto(src, undefined, at, into);
                    else void upload(Array.from(e.dataTransfer.files), at);
                  }}
                >
                  {/* Artwork is trimmed at the page edge; selection handles are not. */}
                  <div className={`st-clip ${editing ? "" : "paper-proof-sheen"}`} style={{ backgroundColor: sideBg.backgroundColor, borderRadius: 4 }}>
                    <SidePatternLayer pattern={sideBg.pattern} accentColor={sideBg.accentColor} />
                    <SideGraphicIllustration graphic={sideBg.graphic} accentColor={sideBg.accentColor} />
                    {shown.map((el) =>
                      editing ? (
                        <div
                          key={el.id}
                          data-el={el.id}
                          className={"st-layer" + (el.id === selectedId ? " is-selected" : "")}
                          style={elementBoxStyle(el)}
                          role="button"
                          tabIndex={0}
                          aria-label={describe(el)}
                          aria-pressed={el.id === selectedId}
                          onFocus={() => !gesture.current && setSelectedId(el.id)}
                          onPointerDown={(e) => editingId !== el.id && begin(e, el, "move")}
                          onDoubleClick={() => TEXT_TYPES.includes(el.type) && setEditingId(el.id)}
                        >
                          {editingId === el.id && TEXT_TYPES.includes(el.type) ? (
                            <EditableText
                              el={el}
                              onDone={(content, subContent) => {
                                setEditingId(null);
                                if (content !== el.content || subContent !== (el.subContent || ""))
                                  update(el.id, { content, subContent: subContent || undefined });
                              }}
                            />
                          ) : (
                            <CanvasElementBody el={el} />
                          )}
                        </div>
                      ) : (
                        <div key={el.id} data-el={el.id} className="st-layer" style={elementBoxStyle(el)}>
                          <CanvasElementBody el={el} />
                        </div>
                      )
                    )}
                    {/* Product structure: folds, Wire-O binding, eyelets */}
                    {folds.map((f, i) => (
                      <div key={f} className={`st-guide fold ${editing && showGuides ? "" : "proof"}`} style={{ left: `${f}%` }}>
                        {editing && showGuides && (
                          <span className="st-guide-tag bg-sky-900/80" style={{ top: 4, left: 4 }}>
                            {folds.length === 1 ? "CENTRE FOLD" : `FOLD ${i + 1}`}
                          </span>
                        )}
                      </div>
                    ))}
                    {studioProduct === "calendar" && (
                      <div className="absolute top-1.5 inset-x-8 flex justify-between pointer-events-none z-20">
                        {Array.from({ length: 12 }).map((_, i) => (
                          <div key={i} className="w-2.5 h-4 rounded-sm bg-gradient-to-b from-amber-300 via-amber-500 to-stone-700 border border-stone-800 shadow" />
                        ))}
                      </div>
                    )}
                    {studioProduct === "banner" &&
                      ["top-2 left-2", "top-2 left-1/2 -translate-x-1/2", "top-2 right-2", "bottom-2 left-2", "bottom-2 left-1/2 -translate-x-1/2", "bottom-2 right-2"].map((pos) => (
                        <div key={pos} className={`absolute ${pos} w-4 h-4 rounded-full border-4 border-amber-400 bg-slate-900/60 shadow pointer-events-none z-20`} />
                      ))}
                    {editing && showGuides && (
                      <>
                        <div className="st-guide bleed">
                          <span className="st-guide-tag bg-rose-600" style={{ top: -1, left: 4 }}>{currentPreset.bleedMm}mm BLEED</span>
                        </div>
                        <div className="st-guide safe">
                          <span className="st-guide-tag bg-cyan-900/80" style={{ bottom: -1, right: 4 }}>SAFE ZONE</span>
                        </div>
                      </>
                    )}
                  </div>
                  {guides.x.map((x) => <div key={"gx" + x} className="snap-guide v" style={{ left: `${x}%` }} />)}
                  {guides.y.map((y) => <div key={"gy" + y} className="snap-guide h" style={{ top: `${y}%` }} />)}
                  {editing && active && editingId !== active.id && (
                    <div
                      className="st-selection"
                      style={{
                        left: `${active.x}%`,
                        top: `${active.y}%`,
                        width: `${active.width}%`,
                        height: `${hOf(active)}%`,
                        transform: active.rotation ? `rotate(${active.rotation}deg)` : undefined,
                      }}
                      aria-hidden="true"
                    >
                      {HANDLES.map((h) => (
                        <span key={h} className={"handle " + h} onPointerDown={(e) => begin(e, active, "resize", h)} />
                      ))}
                      <span className="rotate-handle" onPointerDown={(e) => begin(e, active, "rotate")} />
                      {ghost && gesture.current?.kind === "resize" && (
                        <span className="st-size-tag">
                          {Math.round((ghost.width * widthMm) / 100)} × {Math.round((hOf(ghost) * heightMm) / 100)} mm
                        </span>
                      )}
                      {ghost && gesture.current?.kind === "rotate" && <span className="st-size-tag">{ghost.rotation ?? 0}°</span>}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="st-footer">
            <div className="st-pages" role="tablist" aria-label="Sides">
              {sides.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={s.id === sideId}
                  className="st-page"
                  title={sideName(s)}
                  onClick={() => {
                    stopEditing();
                    setSideId(s.id);
                    setSelectedId(null);
                  }}
                >
                  <span className="st-page-thumb">
                    <SideCanvas design={activeDesign} sideId={s.id} width={`${Math.min(120, Math.round(46 * presetAspect))}px`} plain />
                  </span>
                  <span>{sideName(s).split("(")[0]!.trim()}</span>
                </button>
              ))}
            </div>
            {mode !== "3d" &&
              (nearTrim.length ? (
                <button type="button" className="st-chip-status warn" onClick={fitSafeZone} title="Move these layers inside the 5 mm safe zone">
                  <AlertTriangle size={13} />
                  {nearTrim.length} near trim · Fix
                </button>
              ) : (
                <span className="st-chip-status ok">
                  <CheckCircle2 size={13} />
                  Print ready
                </span>
              ))}
            {editing && (
              <span className="tool-group">
                <button type="button" className="tool-toggle" aria-pressed={showGuides} title={t.studio.bleedGuide} aria-label={t.studio.bleedGuide} onClick={() => setShowGuides(!showGuides)}>
                  {showGuides ? <Eye size={15} /> : <EyeOff size={15} />}
                </button>
                <button type="button" className="tool-toggle" aria-pressed={showGrid} title={t.studio.gridLines} aria-label={t.studio.gridLines} onClick={() => setShowGrid(!showGrid)}>
                  <Grid3x3 size={15} />
                </button>
              </span>
            )}
            {mode !== "3d" && (
              <div className="st-zoom">
                <button type="button" className="st-icon" aria-label="Zoom out" disabled={zoom <= 0.4} onClick={() => setZoom(Math.max(0.4, +(zoom - 0.1).toFixed(2)))}>
                  <Minus size={15} />
                </button>
                <button type="button" className="zoom-value" title="Fit page" onClick={() => setZoom(1)}>
                  {Math.round(zoom * 100)}%
                </button>
                <button type="button" className="st-icon" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => setZoom(Math.min(3, +(zoom + 0.1).toFixed(2)))}>
                  <Plus size={15} />
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

const WEIGHTS: Record<CanvasElement["fontWeight"], number> = { light: 300, normal: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800 };

/** In-place editing of a layer's two lines of text, in the layer's own type. */
function EditableText({ el, onDone }: { el: CanvasElement; onDone: (content: string, subContent: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const sub = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  useEffect(() => {
    main.current!.innerText = el.content;
    sub.current!.innerText = el.subContent || "";
    main.current!.focus();
    const range = document.createRange();
    range.selectNodeContents(main.current!);
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(range);
    // Only once, when editing starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const finish = () => {
    if (done.current || !main.current || !sub.current) return;
    done.current = true;
    const clean = (s: string) => s.replace(/\n$/, "").slice(0, 600);
    onDone(clean(main.current.innerText), clean(sub.current.innerText));
  };
  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!box.current?.contains(e.relatedTarget as Node)) finish();
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      finish();
    }
  };
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
  };
  return (
    <div ref={box} style={{ display: "flex", flexDirection: "column", gap: u(4) }}>
      <div
        ref={main}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        role="textbox"
        aria-label="Text"
        tabIndex={0}
        data-placeholder="Type here"
        className="st-editable whitespace-pre-line break-words"
        onPointerDown={handlePointerDown}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        style={{
          fontSize: u(el.fontSize),
          fontWeight: WEIGHTS[el.fontWeight] ?? 500,
          letterSpacing: el.letterSpacing ? `${el.letterSpacing}em` : undefined,
          lineHeight: el.lineHeight ?? 1.18,
        }}
      />
      <div
        ref={sub}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        role="textbox"
        aria-label="Second line"
        tabIndex={0}
        data-placeholder="Second line (optional)"
        className="st-editable whitespace-pre-line break-words"
        onPointerDown={handlePointerDown}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        style={{
          fontSize: u(el.subFontSize ?? Math.max(9, el.fontSize - 4)),
          color: el.subColor,
          lineHeight: 1.45,
          opacity: el.subColor ? 1 : 0.85,
        }}
      />
    </div>
  );
}
