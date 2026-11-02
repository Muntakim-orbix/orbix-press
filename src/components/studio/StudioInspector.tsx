"use client";
/** Contextual toolbar for the selected layer: only the controls that layer type uses. */
import React from "react";
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowUpToLine,
  Bold,
  Copy,
  ImageIcon,
  PencilLine,
  Trash2,
  X,
} from "lucide-react";
import type { CanvasElement } from "@/types/press";
import { MONTH_NAMES_EN } from "@/data/holidays";
import { FONT_OPTIONS, TEXT_TYPES, WEIGHT_OPTIONS, isHex } from "./model";

export type InspectorActions = {
  update(patch: Partial<CanvasElement>, group?: string): void;
  duplicate(): void;
  remove(): void;
  forward(): void;
  backward(): void;
  align(to: "left" | "center" | "right" | "middle"): void;
  editText(): void;
  replaceImage(): void;
};

function Num({ label, value, min, max, step = 1, suffix, onChange }: { label: string; value: number; min: number; max: number; step?: number; suffix?: string; onChange: (n: number) => void }) {
  return (
    <label className="tool-num" title={label}>
      <span className="sr-only">{label}</span>
      <input
        type="number"
        value={Math.round(value * 100) / 100}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (e.target.value !== "" && Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
        }}
      />
      {suffix && <small aria-hidden="true">{suffix}</small>}
    </label>
  );
}

function Swatch({ label, value, onChange, onClear }: { label: string; value?: string; onChange: (v: string) => void; onClear?: () => void }) {
  return (
    <span className={"tool-swatch" + (onClear && value ? " clearable" : "")} title={label}>
      <label>
        <span className="sr-only">{label}</span>
        <input type="color" value={isHex(value) ? value : "#ffffff"} onChange={(e) => onChange(e.target.value)} />
      </label>
      {onClear && value && (
        <button type="button" aria-label={`Remove ${label.toLowerCase()}`} title={`Remove ${label.toLowerCase()}`} onClick={onClear}>
          <X size={9} strokeWidth={3} />
        </button>
      )}
    </span>
  );
}

function Toggle({ label, on, onClick, children }: { label: string; on?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className="tool-toggle" aria-pressed={on} aria-label={label} title={label} onClick={onClick}>
      {children}
    </button>
  );
}

export function StudioInspector({ el, a }: { el: CanvasElement; a: InspectorActions }) {
  const textual = TEXT_TYPES.includes(el.type) || el.type === "qr";
  const fonts = FONT_OPTIONS.some((f) => f.value === el.fontFamily) ? FONT_OPTIONS : [...FONT_OPTIONS, { value: el.fontFamily, label: el.fontFamily }];
  return (
    <div className="inspector-bar" role="toolbar" aria-label="Selected layer">
      {TEXT_TYPES.includes(el.type) && (
        <button type="button" className="tool-button" onClick={a.editText} title="Edit text (Enter, or double-click)">
          <PencilLine size={14} />
          Edit text
        </button>
      )}
      {el.type === "qr" && (
        <input className="tool-text" aria-label="QR label" value={el.content} onChange={(e) => a.update({ content: e.target.value }, "qr-label")} />
      )}
      {textual && (
        <>
          <select className="tool-select" aria-label="Font" value={el.fontFamily} onChange={(e) => a.update({ fontFamily: e.target.value })}>
            {fonts.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
          <Num label="Font size" value={el.fontSize} min={4} max={200} onChange={(fontSize) => a.update({ fontSize }, "size")} />
          <select className="tool-select" aria-label="Weight" value={el.fontWeight} onChange={(e) => a.update({ fontWeight: e.target.value as CanvasElement["fontWeight"] })}>
            {WEIGHT_OPTIONS.map((w) => (
              <option key={w.value} value={w.value}>{w.label}</option>
            ))}
          </select>
          <Swatch label="Text colour" value={el.color} onChange={(color) => a.update({ color }, "color")} />
          <Swatch label="Fill colour" value={el.backgroundColor} onChange={(backgroundColor) => a.update({ backgroundColor }, "fill")} onClear={() => a.update({ backgroundColor: undefined })} />
          <span className="tool-group">
            <Toggle label="Bold" on={el.fontWeight === "bold" || el.fontWeight === "extrabold"} onClick={() => a.update({ fontWeight: el.fontWeight === "bold" || el.fontWeight === "extrabold" ? "normal" : "bold" })}>
              <Bold size={15} />
            </Toggle>
            {(["left", "center", "right"] as const).map((al) => (
              <Toggle key={al} label={`Align text ${al}`} on={(el.textAlign || "left") === al} onClick={() => a.update({ textAlign: al })}>
                {al === "left" ? <AlignLeft size={15} /> : al === "center" ? <AlignCenter size={15} /> : <AlignRight size={15} />}
              </Toggle>
            ))}
          </span>
          {TEXT_TYPES.includes(el.type) && (
            <>
              <Num label="Line height" value={el.lineHeight ?? 1.18} min={0.7} max={3} step={0.05} suffix="lh" onChange={(lineHeight) => a.update({ lineHeight }, "lh")} />
              <Num label="Letter spacing" value={el.letterSpacing ?? 0} min={-0.2} max={1} step={0.01} suffix="ls" onChange={(letterSpacing) => a.update({ letterSpacing }, "ls")} />
            </>
          )}
          {el.backgroundColor && <Num label="Corner radius" value={el.borderRadius ?? 0} min={0} max={999} suffix="r" onChange={(borderRadius) => a.update({ borderRadius }, "radius")} />}
        </>
      )}
      {el.type === "image" && (
        <>
          <button type="button" className="tool-button" onClick={a.replaceImage}>
            <ImageIcon size={14} />
            {el.imageSrc ? "Replace" : "Choose photo"}
          </button>
          <select className="tool-select" aria-label="Image fit" value={el.imageFit || "cover"} onChange={(e) => a.update({ imageFit: e.target.value as "cover" | "contain" })}>
            <option value="cover">Fill frame</option>
            <option value="contain">Show whole photo</option>
          </select>
          <Num label="Corner radius" value={el.borderRadius ?? 0} min={0} max={999} suffix="r" onChange={(borderRadius) => a.update({ borderRadius }, "radius")} />
          {(el.imageFit || "cover") === "cover" && <CropControls el={el} a={a} />}
        </>
      )}
      {el.type === "calendar-grid" && (
        <>
          <select className="tool-select" aria-label="Month" value={el.calendarMonth ?? 0} onChange={(e) => a.update({ calendarMonth: Number(e.target.value) })}>
            {MONTH_NAMES_EN.map((m, i) => (
              <option key={m} value={i}>{m}</option>
            ))}
          </select>
          <Num label="Year" value={el.calendarYear ?? 2027} min={2000} max={2100} onChange={(calendarYear) => a.update({ calendarYear }, "year")} />
          <select className="tool-select" aria-label="Layout" value={el.calendarVariant || "month"} onChange={(e) => a.update({ calendarVariant: e.target.value as CanvasElement["calendarVariant"] })}>
            <option value="month">Full month</option>
            <option value="three-month">3 months</option>
            <option value="year">Whole year</option>
          </select>
          <Swatch label="Numbers" value={el.color} onChange={(color) => a.update({ color }, "color")} />
          <Swatch label="Sundays and public holidays" value={el.accentColor || "#dc2626"} onChange={(accentColor) => a.update({ accentColor }, "accent")} />
          <Swatch label="Fill colour" value={el.backgroundColor} onChange={(backgroundColor) => a.update({ backgroundColor }, "fill")} onClear={() => a.update({ backgroundColor: undefined })} />
        </>
      )}
      {el.type === "divider" && <Swatch label="Line colour" value={el.color} onChange={(color) => a.update({ color }, "color")} />}

      <span className="tool-spacer" />
      <span className="tool-group" aria-label="Position on page">
        <Toggle label="Align to left margin" onClick={() => a.align("left")}><AlignStartVertical size={15} /></Toggle>
        <Toggle label="Centre horizontally" onClick={() => a.align("center")}><AlignCenterVertical size={15} /></Toggle>
        <Toggle label="Align to right margin" onClick={() => a.align("right")}><AlignEndVertical size={15} /></Toggle>
        <Toggle label="Centre vertically" onClick={() => a.align("middle")}><AlignCenterHorizontal size={15} /></Toggle>
      </span>
      <label className="tool-range" title="Transparency">
        <span className="sr-only">Opacity</span>
        <input type="range" min={0.1} max={1} step={0.05} value={el.opacity ?? 1} onChange={(e) => a.update({ opacity: Number(e.target.value) }, "opacity")} />
      </label>
      <Num label="Rotation" value={el.rotation ?? 0} min={-360} max={360} suffix="°" onChange={(rotation) => a.update({ rotation }, "rotation")} />
      <span className="tool-group">
        <button type="button" className="tool-toggle" aria-label="Bring forward" title="Bring forward ( ] )" onClick={a.forward}><ArrowUpToLine size={15} /></button>
        <button type="button" className="tool-toggle" aria-label="Send backward" title="Send backward ( [ )" onClick={a.backward}><ArrowDownToLine size={15} /></button>
        <button type="button" className="tool-toggle" aria-label="Duplicate" title="Duplicate (⌘D)" onClick={a.duplicate}><Copy size={15} /></button>
        <button type="button" className="tool-toggle danger" aria-label="Delete" title="Delete (⌫)" onClick={a.remove}><Trash2 size={15} /></button>
      </span>
    </div>
  );
}

/** Crop focus for a photo that fills its frame, stored as CSS object-position. */
function CropControls({ el, a }: { el: CanvasElement; a: InspectorActions }) {
  const [fx, fy] = (el.imagePosition || "50% 50%")
    .replace("center", "50%")
    .split(/\s+/)
    .map((v) => (v === "left" || v === "top" ? 0 : v === "right" || v === "bottom" ? 100 : parseFloat(v)))
    .concat(50)
    .map((n) => (Number.isFinite(n) ? n : 50));
  return (
    <span className="tool-group" style={{ padding: "2px 8px", gap: 8 }}>
      <label className="tool-range" title="Crop left to right">
        <span className="sr-only">Crop position left to right</span>
        <input type="range" min={0} max={100} value={fx} onChange={(e) => a.update({ imagePosition: `${e.target.value}% ${fy}%` }, "crop")} />
      </label>
      <label className="tool-range" title="Crop top to bottom">
        <span className="sr-only">Crop position top to bottom</span>
        <input type="range" min={0} max={100} value={fy} onChange={(e) => a.update({ imagePosition: `${fx}% ${e.target.value}%` }, "crop")} />
      </label>
    </span>
  );
}
