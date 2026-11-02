"use client";
/** Canva-style layered editor for every product page. Direct manipulation
 * previews in local state and commits once per gesture, so each move,
 * resize or rotation is a single undo step. */
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type PointerEvent as ReactPointerEvent, type SetStateAction } from "react";
import { Box, Maximize2, Minus, PanelLeftClose, PanelLeftOpen, Plus, Redo2, Undo2, X } from "lucide-react";
import {
  fonts,
  imageLayer,
  layerId,
  pageHeight,
  productSpecs,
  template,
  type Layer,
  type LayeredArtwork,
  type Page,
  type TemplateStyle,
} from "@/lib/design-model";
import { LayerContent, layerBox, PageView, u } from "./PageView";
import { Inspector } from "./Inspector";
import { imageDrag, PanelBody, panels, remember, sizeOf, type EditorApi, type PanelId, type Upload } from "./Panels";

const Preview = dynamic(() => import("@/components/PrintPreview"), { ssr: false });

type Props = {
  artwork: LayeredArtwork;
  edit: Dispatch<SetStateAction<LayeredArtwork>>;
  undo(): void;
  redo(): void;
  canUndo: boolean;
  canRedo: boolean;
  full: boolean;
  setFull(full: boolean): void;
  notify(message: string): void;
};
type Point = { x: number; y: number };
type Gesture =
  | { kind: "move"; origin: Layer; start: Point; moved: boolean }
  | { kind: "resize"; origin: Layer; start: Point; handle: string }
  | { kind: "rotate"; origin: Layer; center: Point };
const handles = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const rad = (d: number) => (d * Math.PI) / 180;
const rotate = (p: Point, deg: number): Point => ({ x: p.x * Math.cos(rad(deg)) - p.y * Math.sin(rad(deg)), y: p.x * Math.sin(rad(deg)) + p.y * Math.cos(rad(deg)) });

/** Resize and re-encode in the browser: large photos shrink and EXIF data
 * (including location) is dropped before anything leaves the device. */
async function prepare(file: File) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`${file.name}: use JPEG, PNG or WebP`);
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const type = file.type === "image/png" ? "image/png" : "image/jpeg";
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.9));
  if (!blob) throw new Error(`${file.name}: could not be read`);
  return { blob, type, size: { w: canvas.width, h: canvas.height } };
}

export default function DesignEditor({ artwork, edit, undo, redo, canUndo, canRedo, full, setFull, notify }: Props) {
  const spec = productSpecs[artwork.product] ?? productSpecs.card;
  const H = pageHeight(artwork.product);
  const [pageIndex, setPageIndex] = useState(0);
  const page = artwork.pages[Math.min(pageIndex, artwork.pages.length - 1)];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [ghost, setGhost] = useState<Layer | null>(null);
  const [guides, setGuides] = useState<{ x: number[]; y: number[] }>({ x: [], y: [] });
  const [panel, setPanel] = useState<PanelId | null>("templates");
  const [three, setThree] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [fit, setFit] = useState(640);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [uploading, setUploading] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const clipboard = useRef<Layer | null>(null);
  const selected = page.layers.find((l) => l.id === selectedId);
  /** Ends in-place editing by blurring it, so its text is committed before unmounting. */
  const stopEditing = () => {
    const el = document.activeElement as HTMLElement | null;
    if (el?.isContentEditable) el.blur();
    setEditingId(null);
  };

  // A new product or design starts on its first page.
  useEffect(() => {
    setPageIndex(0);
    setSelectedId(null);
  }, [artwork.product, artwork.id]);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setFit(Math.max(160, Math.min(width - 64, (height - 64) * spec.ratio)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [spec.ratio, three]);
  const refreshUploads = useCallback(async () => {
    const r = await fetch("/api/assets");
    if (r.ok) setUploads((await r.json()).assets);
  }, []);
  useEffect(() => {
    void refreshUploads();
  }, [refreshUploads]);

  const updatePage = useCallback(
    (fn: (p: Page) => Page) => edit((a) => ({ ...a, pages: a.pages.map((p, i) => (i === pageIndex ? fn(p) : p)) })),
    [edit, pageIndex],
  );
  const update = useCallback(
    (id: string, patch: Partial<Layer>) => updatePage((p) => ({ ...p, layers: p.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as Layer) : l)) })),
    [updatePage],
  );
  const add = useCallback(
    (l: Layer) => {
      updatePage((p) => ({ ...p, layers: [...p.layers, l] }));
      setSelectedId(l.id);
    },
    [updatePage],
  );
  const remove = (id: string) => {
    updatePage((p) => ({ ...p, layers: p.layers.filter((l) => l.id !== id) }));
    setSelectedId(null);
  };
  const reorder = (id: string, to: "up" | "down" | "front" | "back") =>
    updatePage((p) => {
      const layers = [...p.layers];
      const i = layers.findIndex((l) => l.id === id);
      if (i < 0) return p;
      const [l] = layers.splice(i, 1);
      const j = to === "front" ? layers.length : to === "back" ? 0 : Math.max(0, Math.min(layers.length, i + (to === "up" ? 1 : -1)));
      layers.splice(j, 0, l);
      return { ...p, layers };
    });
  const duplicate = (l: Layer) => add({ ...structuredClone(l), id: layerId(), x: l.x + 24, y: l.y + 24, locked: false });

  /** New photos land centred at their own proportions; an image or frame that
   * is selected (or dropped onto) gets its photo swapped instead. */
  const placeImage = (src: string, size?: { w: number; h: number }, at?: Point, into?: Layer) => {
    const target = into ?? (selected?.type === "image" ? selected : undefined);
    if (target?.type === "image") return update(target.id, { src });
    const place = (s: { w: number; h: number }) => {
      const r = s.w / s.h;
      let w = 520, h = w / r;
      if (h > H * 0.7) {
        h = H * 0.7;
        w = h * r;
      }
      const c = at ?? { x: 500, y: H / 2 };
      add(imageLayer(c.x - w / 2, c.y - h / 2, w, h, src));
    };
    if (size ?? sizeOf(src)) return place((size ?? sizeOf(src))!);
    const img = new Image();
    img.onload = () => {
      remember(src, img);
      place({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => place({ w: 4, h: 3 });
    img.src = src;
  };
  const upload = async (files: File[], at?: Point) => {
    if (!files.length) return;
    setUploading(true);
    try {
      for (const file of files.slice(0, 10)) {
        const { blob, type, size } = await prepare(file);
        const r = await fetch("/api/assets", { method: "POST", headers: { "Content-Type": type, "X-File-Name": encodeURIComponent(file.name) }, body: blob });
        const b = await r.json();
        if (!r.ok) throw new Error(b.error);
        if (at) placeImage(b.url, size, at);
      }
      await refreshUploads();
      notify(files.length === 1 ? "Image uploaded" : `${Math.min(files.length, 10)} images uploaded`);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };
  const applyTemplate = (style: TemplateStyle, product = artwork.product) => {
    edit((a) => ({ ...a, product, pages: template(product, style) }));
    setSelectedId(null);
    setPageIndex(0);
  };
  const api: EditorApi = {
    artwork,
    page,
    selected,
    add,
    update,
    setBackground: (background) => updatePage((p) => ({ ...p, background })),
    select: setSelectedId,
    reorder,
    placeImage: (src, size) => placeImage(src, size),
    applyTemplate,
    uploads,
    uploading,
    upload: (files) => void upload(files),
  };

  // ---- Direct manipulation ----------------------------------------------------
  const toUnits = (e: { clientX: number; clientY: number }) => {
    const r = sheet.current!.getBoundingClientRect();
    const k = r.width / 1000;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k, k };
  };
  /** Snap a moving box to page edges, centre, folds and other layers. */
  const snap = (l: Layer, k: number) => {
    const tol = 6 / k;
    // Panel edges and panel centres (a single panel when the sheet has no folds).
    const edges = [0, ...spec.folds.map((f) => f * 1000), 1000];
    const xs = [...edges, ...edges.slice(1).map((e, i) => (e + edges[i]) / 2)];
    const ys = [0, H / 2, H];
    for (const o of page.layers) if (o.id !== l.id && !o.hidden) xs.push(o.x, o.x + o.w / 2, o.x + o.w), ys.push(o.y, o.y + o.h / 2, o.y + o.h);
    const best = (pos: number, size: number, lines: number[]) => {
      let out = { pos, line: NaN, d: tol };
      for (const off of [0, size / 2, size]) for (const c of lines) if (Math.abs(pos + off - c) < out.d) out = { pos: c - off, line: c, d: Math.abs(pos + off - c) };
      return out;
    };
    const bx = l.rotation ? { pos: l.x, line: NaN } : best(l.x, l.w, xs);
    const by = l.rotation ? { pos: l.y, line: NaN } : best(l.y, l.h, ys);
    setGuides({ x: isNaN(bx.line) ? [] : [bx.line], y: isNaN(by.line) ? [] : [by.line] });
    return { ...l, x: bx.pos, y: by.pos } as Layer;
  };
  const begin = (e: ReactPointerEvent, l: Layer, kind: Gesture["kind"], handle = "") => {
    if (e.button !== 0 || l.locked) return;
    e.stopPropagation();
    e.preventDefault();
    setSelectedId(l.id);
    stopEditing();
    const p = toUnits(e);
    gesture.current =
      kind === "move" ? { kind, origin: l, start: p, moved: false }
      : kind === "resize" ? { kind, origin: l, start: p, handle }
      : { kind, origin: l, center: { x: l.x + l.w / 2, y: l.y + l.h / 2 } };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const drag = (e: ReactPointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    const p = toUnits(e);
    const o = g.origin;
    if (g.kind === "move") {
      const dx = p.x - g.start.x, dy = p.y - g.start.y;
      if (!g.moved && Math.hypot(dx, dy) * p.k < 3) return;
      g.moved = true;
      setGhost(snap({ ...o, x: o.x + dx, y: o.y + dy } as Layer, p.k));
    } else if (g.kind === "resize") {
      const d = rotate({ x: p.x - g.start.x, y: p.y - g.start.y }, -o.rotation);
      const sx = g.handle.includes("e") ? 1 : g.handle.includes("w") ? -1 : 0;
      const sy = g.handle.includes("s") ? 1 : g.handle.includes("n") ? -1 : 0;
      let w = Math.max(12, o.w + sx * d.x), h = Math.max(12, o.h + sy * d.y);
      const corner = sx && sy;
      // Corners keep proportions for photos and scale text; Shift frees them.
      if (corner && (o.type === "image" || o.type === "text") !== e.shiftKey) {
        const s = Math.max(w / o.w, h / o.h);
        w = o.w * s;
        h = o.h * s;
      }
      const shift = rotate({ x: (sx * (w - o.w)) / 2, y: (sy * (h - o.h)) / 2 }, o.rotation);
      const cx = o.x + o.w / 2 + shift.x, cy = o.y + o.h / 2 + shift.y;
      const next = { ...o, w, h, x: cx - w / 2, y: cy - h / 2 } as Layer;
      if (o.type === "text" && corner && !e.shiftKey) (next as typeof o).size = Math.max(4, o.size * (w / o.w));
      setGhost(next);
    } else {
      let angle = (Math.atan2(p.y - g.center.y, p.x - g.center.x) * 180) / Math.PI + 90;
      if (angle > 180) angle -= 360;
      const snapped = Math.round(angle / 15) * 15;
      if (e.shiftKey || Math.abs(angle - snapped) < 4) angle = snapped;
      setGhost({ ...o, rotation: Math.round(angle) } as Layer);
    }
  };
  const end = () => {
    const g = gesture.current;
    gesture.current = null;
    setGuides({ x: [], y: [] });
    if (g && ghost && ghost.id === g.origin.id) {
      const { x, y, w, h, rotation } = ghost;
      update(ghost.id, { x, y, w, h, rotation, ...(ghost.type === "text" ? { size: ghost.size } : {}) });
    }
    setGhost(null);
  };

  // ---- Keyboard -----------------------------------------------------------------
  useEffect(() => {
    if (three) return;
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable || document.querySelector('[role="dialog"]')) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "v" && clipboard.current) {
        e.preventDefault();
        duplicate(clipboard.current);
        return;
      }
      if (!selected) return;
      if (e.key === "Escape") setSelectedId(null);
      else if ((e.key === "Delete" || e.key === "Backspace") && !selected.locked) {
        e.preventDefault();
        remove(selected.id);
      } else if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicate(selected);
      } else if (mod && e.key.toLowerCase() === "c") clipboard.current = selected;
      else if (e.key === "]") reorder(selected.id, mod ? "front" : "up");
      else if (e.key === "[") reorder(selected.id, mod ? "back" : "down");
      else if (e.key === "Enter" && selected.type === "text") {
        e.preventDefault();
        setEditingId(selected.id);
      } else if (e.key.startsWith("Arrow") && !selected.locked) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        update(selected.id, {
          x: selected.x + (e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0),
          y: selected.y + (e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0),
        });
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const panelLabels = spec.panels?.[page.id];
  const width = fit * zoom;
  const shown = useMemo(() => page.layers.map((l) => (ghost && ghost.id === l.id ? ghost : l)), [page.layers, ghost]);
  const active = ghost ?? selected;
  return (
    <div className={panel ? "canva" : "canva panel-closed"}>
      <nav className="canva-rail" aria-label="Editor tools">
        {panels.map((p) => {
          const Icon = p.icon;
          return (
            <button key={p.id} type="button" aria-pressed={panel === p.id} onClick={() => setPanel(panel === p.id ? null : p.id)}>
              <Icon size={20} />
              <span>{p.label}</span>
            </button>
          );
        })}
      </nav>
      {panel && (
        <aside className="canva-panel" aria-label={panels.find((p) => p.id === panel)?.label}>
          <div className="canva-panel-head">
            <h2>{panels.find((p) => p.id === panel)?.label}</h2>
            <button type="button" className="icon-button" aria-label="Close panel" onClick={() => setPanel(null)}>
              <PanelLeftClose size={17} />
            </button>
          </div>
          <div className="canva-panel-body">
            <PanelBody id={panel} api={api} />
          </div>
        </aside>
      )}
      <section className="canva-main">
        <div className="canva-toolbar">
          {!panel && (
            <button type="button" className="icon-button" aria-label="Open tools panel" onClick={() => setPanel("templates")}>
              <PanelLeftOpen size={18} />
            </button>
          )}
          <div className="segmented" aria-label="Preview mode">
            <button type="button" aria-pressed={!three} className={!three ? "selected" : ""} onClick={() => setThree(false)}>Edit</button>
            <button type="button" aria-pressed={three} className={three ? "selected" : ""} onClick={() => { setThree(true); setSelectedId(null); }}>
              <Box size={14} />3D proof
            </button>
          </div>
          {!three && active ? (
            <Inspector
              layer={active}
              a={{
                update: (patch) => update(active.id, patch),
                duplicate: () => duplicate(active),
                remove: () => remove(active.id),
                forward: () => reorder(active.id, "up"),
                backward: () => reorder(active.id, "down"),
                replaceImage: () => setPanel("photos"),
              }}
            />
          ) : (
            <div className="inspector-bar quiet">
              {!three && (
                <label className="tool-swatch-label">
                  <input type="color" value={page.background} onChange={(e) => api.setBackground(e.target.value)} aria-label="Page colour" />
                  {spec.pages[pageIndex]?.label} · {spec.size}
                </label>
              )}
            </div>
          )}
          <div className="canva-history">
            <button type="button" className="icon-button" title="Undo (⌘Z)" aria-label="Undo" disabled={!canUndo} onClick={undo}><Undo2 size={17} /></button>
            <button type="button" className="icon-button" title="Redo (⇧⌘Z)" aria-label="Redo" disabled={!canRedo} onClick={redo}><Redo2 size={17} /></button>
            <button type="button" className="icon-button" aria-label={full ? "Exit full screen" : "Full screen"} onClick={() => setFull(!full)}>
              {full ? <X size={18} /> : <Maximize2 size={18} />}
            </button>
          </div>
        </div>
        <div
          className="canva-stage"
          ref={stage}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedId(null);
              stopEditing();
            }
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {three ? (
            <Preview artwork={artwork} pageId={page.id} />
          ) : (
            <div className="sheet-wrap" style={{ width }}>
              {panelLabels && (
                <div className="panel-labels" aria-hidden="true">
                  {panelLabels.map((l) => <span key={l}>{l}</span>)}
                </div>
              )}
              <div
                ref={sheet}
                className="page-view editing"
                style={{ aspectRatio: spec.ratio, background: page.background }}
                onPointerDown={(e) => {
                  const t = e.target as HTMLElement;
                  if (t === e.currentTarget || t.classList.contains("page-clip")) {
                    setSelectedId(null);
                    stopEditing();
                  }
                }}
                onPointerMove={drag}
                onPointerUp={end}
                onPointerCancel={end}
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes(imageDrag) || e.dataTransfer.types.includes("Files")) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const at = toUnits(e);
                  const hit = (e.target as HTMLElement).closest<HTMLElement>("[data-layer]")?.dataset.layer;
                  const into = page.layers.find((l) => l.id === hit && l.type === "image");
                  const data = e.dataTransfer.getData(imageDrag);
                  if (data) {
                    const { src, size } = JSON.parse(data) as { src: string; size?: { w: number; h: number } };
                    placeImage(src, size, at, into);
                  } else void upload(Array.from(e.dataTransfer.files), at);
                }}
              >
                {/* Artwork is trimmed at the page edge; selection handles are not. */}
                <div className="page-clip">
                {shown.map((l) =>
                  l.hidden ? null : (
                    <div
                      key={l.id}
                      data-layer={l.id}
                      className={"layer" + (l.locked ? " locked" : "") + (l.id === selectedId ? " is-selected" : "")}
                      style={{ ...layerBox(l), opacity: l.opacity }}
                      role="button"
                      tabIndex={0}
                      aria-label={`${l.type === "text" ? "Text: " + l.text.slice(0, 40) : l.type === "image" ? (l.src ? "Photo" : "Empty photo frame") : l.type === "calendar" ? "Month grid" : l.shape + " shape"}${l.locked ? " (locked)" : ""}`}
                      aria-pressed={l.id === selectedId}
                      onFocus={() => !gesture.current && setSelectedId(l.id)}
                      onPointerDown={(e) => (l.locked ? setSelectedId(l.id) : begin(e, l, "move"))}
                      onDoubleClick={() => l.type === "text" && !l.locked && setEditingId(l.id)}
                    >
                      {editingId === l.id && l.type === "text" ? (
                        <EditableText layer={l} onDone={(text, h) => { setEditingId(null); if (text !== l.text || Math.abs(h - l.h) > 1) update(l.id, { text, h }); }} scale={width / 1000} />
                      ) : (
                        <LayerContent layer={l} />
                      )}
                    </div>
                  ),
                )}
                </div>
                <div className="safe-guide" aria-hidden="true" />
                {spec.folds.map((f) => <div key={f} className="fold-guide" style={{ left: `${f * 100}%` }} aria-hidden="true" />)}
                {guides.x.map((x) => <div key={"gx" + x} className="snap-guide v" style={{ left: u(x) }} />)}
                {guides.y.map((y) => <div key={"gy" + y} className="snap-guide h" style={{ top: u(y) }} />)}
                {active && !active.hidden && editingId !== active.id && (
                  <div className={"selection" + (active.locked ? " locked" : "")} style={layerBox(active)} aria-hidden="true">
                    {!active.locked &&
                      handles.map((h) => (
                        <span key={h} className={"handle " + h} onPointerDown={(e) => begin(e, active, "resize", h)} />
                      ))}
                    {!active.locked && <span className="rotate-handle" onPointerDown={(e) => begin(e, active, "rotate")} />}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="canva-footer">
          <div className="page-strip" role="tablist" aria-label="Pages">
            {artwork.pages.map((p, i) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={i === pageIndex}
                className="page-thumb"
                onClick={() => {
                  setPageIndex(i);
                  setSelectedId(null);
                  stopEditing();
                }}
              >
                <PageView page={p} product={artwork.product} />
                <span>{spec.pages[i]?.label}</span>
              </button>
            ))}
          </div>
          {!three && (
            <div className="zoom-controls">
              <button type="button" aria-label="Zoom out" disabled={zoom <= 0.4} onClick={() => setZoom(Math.max(0.4, +(zoom - 0.1).toFixed(2)))}><Minus size={15} /></button>
              <button type="button" className="zoom-fit" title="Fit page" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
              <button type="button" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => setZoom(Math.min(3, +(zoom + 0.1).toFixed(2)))}><Plus size={15} /></button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/** In-place text editing that keeps the layer's typography. */
function EditableText({ layer, onDone, scale }: { layer: Extract<Layer, { type: "text" }>; onDone: (text: string, h: number) => void; scale: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.innerText = layer.text;
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(range);
    // Only once, when editing starts.
  }, []);
  const finish = () => {
    const el = ref.current;
    if (!el) return;
    onDone(el.innerText.replace(/\n$/, "").slice(0, 2000), Math.max(layer.size * layer.lineHeight, el.offsetHeight / scale));
  };
  return (
    <div onPointerDown={(e) => e.stopPropagation()} className="text-editing-host">
      <div
        ref={ref}
        className="layer-text editing"
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Edit text"
        onBlur={finish}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            ref.current?.blur();
          }
        }}
        style={{
          fontFamily: fonts[layer.font].stack,
          fontSize: u(layer.size),
          lineHeight: layer.lineHeight,
          letterSpacing: `${layer.letterSpacing}em`,
          textAlign: layer.align,
          color: layer.color,
          fontWeight: layer.weight,
          fontStyle: layer.italic ? "italic" : undefined,
          textTransform: layer.uppercase ? "uppercase" : undefined,
        }}
      />
    </div>
  );
}
