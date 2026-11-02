"use client";
/** HTML rendering of one design page. Layout uses container query units:
 * the page is 1000 units wide, so 1 unit = 0.1cqw at any display size. */
import type { CSSProperties, ReactNode } from "react";
import { ImageIcon } from "lucide-react";
import { fonts, productSpecs, type Layer, type Page } from "@/lib/design-model";
import { monthCells, shapePath } from "./geometry";

export const u = (n: number) => `${n / 10}cqw`;

export function layerBox(l: Pick<Layer, "x" | "y" | "w" | "h" | "rotation">): CSSProperties {
  return {
    position: "absolute",
    left: u(l.x),
    top: u(l.y),
    width: u(l.w),
    height: u(l.h),
    transform: l.rotation ? `rotate(${l.rotation}deg)` : undefined,
  };
}

export function LayerContent({ layer }: { layer: Layer }) {
  if (layer.type === "text")
    return (
      <div
        className="layer-text"
        style={{
          fontFamily: fonts[layer.font].stack,
          fontSize: u(layer.size),
          fontWeight: layer.weight,
          fontStyle: layer.italic ? "italic" : undefined,
          textAlign: layer.align,
          color: layer.color,
          lineHeight: layer.lineHeight,
          letterSpacing: `${layer.letterSpacing}em`,
          textTransform: layer.uppercase ? "uppercase" : undefined,
        }}
      >
        {layer.text}
      </div>
    );
  if (layer.type === "shape")
    return (
      <svg className="layer-svg" viewBox={`0 0 ${layer.w} ${layer.h}`} preserveAspectRatio="none" aria-hidden="true">
        <path
          d={shapePath(layer.shape, layer.w, layer.h, layer.radius)}
          fill={layer.fill}
          stroke={layer.strokeWidth ? layer.stroke : "none"}
          strokeWidth={layer.strokeWidth}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  if (layer.type === "image")
    return (
      <div className="layer-image" style={{ borderRadius: layer.mask === "circle" ? "50%" : u(layer.radius) }}>
        {layer.src ? (
          <img
            src={layer.src}
            alt=""
            draggable={false}
            style={{
              objectFit: layer.fit,
              objectPosition: `${layer.focusX}% ${layer.focusY}%`,
              transform: layer.flipX ? "scaleX(-1)" : undefined,
            }}
          />
        ) : (
          <span className="frame-empty">
            <ImageIcon aria-hidden="true" />
          </span>
        )}
      </div>
    );
  const grid = monthCells(layer.year, layer.month, layer.w, layer.h);
  return (
    <div className="layer-calendar" style={{ fontFamily: fonts[layer.font].stack }}>
      {grid.header.map((c, i) => (
        <span key={"h" + i} style={{ left: u(c.x), top: u(c.y), fontSize: u(grid.ch * 0.36), color: c.sunday ? layer.accent : layer.color, opacity: c.sunday ? 1 : 0.55, fontWeight: 700 }}>
          {c.label}
        </span>
      ))}
      {grid.days.map((d, i) => (
        <span
          key={i}
          title={d.holiday?.nameEn}
          className={d.holiday ? "holiday" : undefined}
          style={{
            left: u(d.x),
            top: u(d.y),
            fontSize: u(grid.ch * 0.42),
            width: u(grid.ch * 0.8),
            height: u(grid.ch * 0.8),
            color: !d.inMonth ? "#c7c7cc" : d.holiday || d.weekday === 6 ? layer.accent : layer.color,
            fontWeight: d.holiday ? 800 : 600,
            ["--accent" as string]: layer.accent,
          }}
        >
          {d.day}
        </span>
      ))}
    </div>
  );
}

export function PageView({ page, product, className, children, watermark }: { page: Page; product: string; className?: string; children?: ReactNode; watermark?: boolean }) {
  const ratio = productSpecs[product]?.ratio ?? 1.75;
  return (
    <div className={"page-view " + (className ?? "")} style={{ aspectRatio: ratio, background: page.background, ["--ratio" as string]: ratio }}>
      {page.layers.map((l) =>
        l.hidden ? null : (
          <div key={l.id} className="layer" style={{ ...layerBox(l), opacity: l.opacity }}>
            <LayerContent layer={l} />
          </div>
        ),
      )}
      {watermark && <span className="page-watermark">THE PRESS · PROOF ONLY</span>}
      {children}
    </div>
  );
}
