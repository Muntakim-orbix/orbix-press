"use client";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowUpToLine,
  Bold,
  CaseUpper,
  Copy,
  FlipHorizontal,
  Italic,
  Lock,
  Trash2,
  Unlock,
} from "lucide-react";
import { fontIds, fonts, type FontId, type Layer } from "@/lib/design-model";

type Actions = {
  update(patch: Partial<Layer>): void;
  duplicate(): void;
  remove(): void;
  forward(): void;
  backward(): void;
  replaceImage(): void;
};
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Num({ label, value, min, max, step = 1, onChange, suffix }: { label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void; suffix?: string }) {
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
          if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
        }}
      />
      {suffix && <small aria-hidden="true">{suffix}</small>}
    </label>
  );
}
function Swatch({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="tool-swatch" title={label}>
      <span className="sr-only">{label}</span>
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
function Toggle({ label, on, onClick, children }: { label: string; on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className="tool-toggle" aria-pressed={on} aria-label={label} title={label} onClick={onClick}>
      {children}
    </button>
  );
}

export function Inspector({ layer, a }: { layer: Layer; a: Actions }) {
  return (
    <div className="inspector-bar" role="toolbar" aria-label="Selected layer">
      {layer.type === "text" && (
        <>
          <select className="tool-select font-select" aria-label="Font" value={layer.font} onChange={(e) => a.update({ font: e.target.value as FontId })} style={{ fontFamily: fonts[layer.font].stack }}>
            {fontIds.map((f) => (
              <option key={f} value={f} style={{ fontFamily: fonts[f].stack }}>{fonts[f].label}</option>
            ))}
          </select>
          <Num label="Font size" value={layer.size} min={4} max={800} onChange={(size) => a.update({ size })} />
          <select className="tool-select" aria-label="Weight" value={layer.weight} onChange={(e) => a.update({ weight: Number(e.target.value) as 400 })}>
            {[[300, "Light"], [400, "Regular"], [500, "Medium"], [600, "Semibold"], [700, "Bold"], [800, "Heavy"]].map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <Swatch label="Text colour" value={layer.color} onChange={(color) => a.update({ color })} />
          <span className="tool-group">
            <Toggle label="Bold" on={layer.weight >= 700} onClick={() => a.update({ weight: layer.weight >= 700 ? 400 : 700 })}><Bold size={15} /></Toggle>
            <Toggle label="Italic" on={layer.italic} onClick={() => a.update({ italic: !layer.italic })}><Italic size={15} /></Toggle>
            <Toggle label="Uppercase" on={layer.uppercase} onClick={() => a.update({ uppercase: !layer.uppercase })}><CaseUpper size={15} /></Toggle>
          </span>
          <span className="tool-group">
            {(["left", "center", "right"] as const).map((al) => (
              <Toggle key={al} label={`Align ${al}`} on={layer.align === al} onClick={() => a.update({ align: al })}>
                {al === "left" ? <AlignLeft size={15} /> : al === "center" ? <AlignCenter size={15} /> : <AlignRight size={15} />}
              </Toggle>
            ))}
          </span>
          <Num label="Line height" value={layer.lineHeight} min={0.7} max={3} step={0.05} onChange={(lineHeight) => a.update({ lineHeight })} suffix="lh" />
          <Num label="Letter spacing" value={layer.letterSpacing} min={-0.2} max={1} step={0.01} onChange={(letterSpacing) => a.update({ letterSpacing })} suffix="ls" />
        </>
      )}
      {layer.type === "shape" && (
        <>
          <Swatch label="Fill" value={layer.fill} onChange={(fill) => a.update({ fill })} />
          <Swatch label="Outline colour" value={layer.stroke} onChange={(stroke) => a.update({ stroke })} />
          <Num label="Outline width" value={layer.strokeWidth} min={0} max={200} onChange={(strokeWidth) => a.update({ strokeWidth })} suffix="px" />
          {(layer.shape === "rect" || layer.shape === "line") && <Num label="Corner radius" value={layer.radius} min={0} max={1000} onChange={(radius) => a.update({ radius })} suffix="r" />}
        </>
      )}
      {layer.type === "image" && (
        <>
          <button type="button" className="tool-button" onClick={a.replaceImage}>{layer.src ? "Replace" : "Choose photo"}</button>
          <select className="tool-select" aria-label="Image fit" value={layer.fit} onChange={(e) => a.update({ fit: e.target.value as "cover" })}>
            <option value="cover">Fill frame</option>
            <option value="contain">Fit whole image</option>
          </select>
          <select className="tool-select" aria-label="Frame shape" value={layer.mask} onChange={(e) => a.update({ mask: e.target.value as "rect" })}>
            <option value="rect">Rectangle</option>
            <option value="circle">Circle</option>
          </select>
          {layer.mask === "rect" && <Num label="Corner radius" value={layer.radius} min={0} max={1000} onChange={(radius) => a.update({ radius })} suffix="r" />}
          <Toggle label="Flip horizontally" on={layer.flipX} onClick={() => a.update({ flipX: !layer.flipX })}><FlipHorizontal size={15} /></Toggle>
          {layer.fit === "cover" && (
            <span className="tool-crop">
              <label title="Crop left–right">
                <span className="sr-only">Crop position left to right</span>
                <input type="range" min={0} max={100} value={layer.focusX} onChange={(e) => a.update({ focusX: Number(e.target.value) })} />
              </label>
              <label title="Crop top–bottom">
                <span className="sr-only">Crop position top to bottom</span>
                <input type="range" min={0} max={100} value={layer.focusY} onChange={(e) => a.update({ focusY: Number(e.target.value) })} />
              </label>
            </span>
          )}
        </>
      )}
      {layer.type === "calendar" && (
        <>
          <select className="tool-select" aria-label="Month" value={layer.month} onChange={(e) => a.update({ month: Number(e.target.value) })}>
            {months.map((m, i) => <option key={m} value={i}>{m}</option>)}
          </select>
          <Num label="Year" value={layer.year} min={2000} max={2100} onChange={(year) => a.update({ year })} />
          <select className="tool-select" aria-label="Font" value={layer.font} onChange={(e) => a.update({ font: e.target.value as FontId })}>
            {fontIds.map((f) => <option key={f} value={f}>{fonts[f].label}</option>)}
          </select>
          <Swatch label="Numbers" value={layer.color} onChange={(color) => a.update({ color })} />
          <Swatch label="Sundays and holidays" value={layer.accent} onChange={(accent) => a.update({ accent })} />
        </>
      )}
      <span className="tool-spacer" />
      <label className="tool-opacity" title="Transparency">
        <span className="sr-only">Opacity</span>
        <input type="range" min={0} max={1} step={0.05} value={layer.opacity} onChange={(e) => a.update({ opacity: Number(e.target.value) })} />
      </label>
      <Num label="Rotation" value={layer.rotation} min={-360} max={360} onChange={(rotation) => a.update({ rotation })} suffix="°" />
      <span className="tool-group">
        <button type="button" className="tool-toggle" aria-label="Bring forward" title="Bring forward (])" onClick={a.forward}><ArrowUpToLine size={15} /></button>
        <button type="button" className="tool-toggle" aria-label="Send backward" title="Send backward ([)" onClick={a.backward}><ArrowDownToLine size={15} /></button>
        <button type="button" className="tool-toggle" aria-label="Duplicate" title="Duplicate (⌘D)" onClick={a.duplicate}><Copy size={15} /></button>
        <Toggle label={layer.locked ? "Unlock" : "Lock"} on={!!layer.locked} onClick={() => a.update({ locked: !layer.locked })}>
          {layer.locked ? <Lock size={15} /> : <Unlock size={15} />}
        </Toggle>
        <button type="button" className="tool-toggle danger" aria-label="Delete" title="Delete (⌫)" onClick={a.remove}><Trash2 size={15} /></button>
      </span>
    </div>
  );
}
