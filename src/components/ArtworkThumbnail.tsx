"use client";
// TODO(phase-0): narrow this legacy lookup when the component is refactored.

import React, { useState } from "react";
import {
  DesignTemplate,
  SideBackground,
  SideGraphicType,
  SidePatternType,
} from "@/types/press";
import { DIMENSION_PRESETS } from "@/data/mockData";
import { FlipHorizontal } from "lucide-react";
import {
  CanvasElementBody,
  canvasRootStyle,
  elementBoxStyle,
} from "./CanvasElementView";

/**
 * Renders decorative print background patterns (Batik, Peranakan Tile, Luxury Frame, KLCC Grid, etc.)
 */
export const SidePatternLayer: React.FC<{
  pattern: SidePatternType;
  accentColor: string;
}> = ({ pattern, accentColor }) => {
  if (pattern === "none") return null;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
      {pattern === "batik-corner" && (
        <>
          <svg
            viewBox="0 0 200 200"
            className="absolute -top-12 -right-12 w-44 h-44 opacity-25"
            style={{ color: accentColor }}
          >
            <circle
              cx="100"
              cy="100"
              r="85"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeDasharray="10 6"
            />
            <circle
              cx="100"
              cy="100"
              r="65"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
            />
            <circle
              cx="100"
              cy="100"
              r="45"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeDasharray="4 4"
            />
            <path
              d="M100 10 L110 40 L100 30 L90 40 Z M190 100 L160 110 L170 100 L160 90 Z M100 190 L110 160 L100 170 L90 160 Z M10 100 L40 110 L30 100 L40 90 Z"
              fill="currentColor"
            />
          </svg>
          <svg
            viewBox="0 0 200 200"
            className="absolute -bottom-14 -left-14 w-36 h-36 opacity-20"
            style={{ color: accentColor }}
          >
            <circle
              cx="100"
              cy="100"
              r="80"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeDasharray="8 5"
            />
            <circle
              cx="100"
              cy="100"
              r="54"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            />
          </svg>
        </>
      )}

      {pattern === "geometric-grid" && (
        <>
          <div
            style={{
              backgroundImage: `radial-gradient(${accentColor} 1.3px, transparent 1.3px)`,
              backgroundSize: "16px 16px",
            }}
            className="absolute inset-0 opacity-20"
          />
          <div
            style={{ borderColor: accentColor }}
            className="absolute top-0 right-0 w-28 h-28 border-b-2 border-l-2 opacity-20 rounded-bl-3xl"
          />
        </>
      )}

      {pattern === "diagonal-gold" && (
        <>
          <div
            style={{ backgroundColor: accentColor }}
            className="absolute top-0 right-0 w-1/3 h-full skew-x-12 translate-x-8 opacity-15"
          />
          <div
            style={{ backgroundColor: accentColor }}
            className="absolute top-0 right-12 w-3 h-full skew-x-12 opacity-30"
          />
          <div
            style={{ backgroundColor: accentColor }}
            className="absolute bottom-0 left-0 w-full h-1.5 opacity-60"
          />
        </>
      )}

      {pattern === "corporate-wave" && (
        <>
          <div
            style={{ backgroundColor: accentColor }}
            className="absolute bottom-0 inset-x-0 h-3.5 opacity-85"
          />
          <div
            style={{ backgroundColor: accentColor }}
            className="absolute top-0 left-0 w-2/5 h-1.5 opacity-60"
          />
        </>
      )}

      {pattern === "festive-arch" && (
        <>
          <div
            style={{ borderColor: accentColor }}
            className="absolute inset-2.5 border-2 rounded-xl opacity-45"
          />
          <div
            style={{ borderColor: accentColor }}
            className="absolute inset-4 border border-dashed rounded-lg opacity-30"
          />
        </>
      )}

      {pattern === "peranakan-tile" && (
        <>
          <div
            style={{ borderColor: accentColor }}
            className="absolute inset-2 border-2 rounded-lg opacity-40"
          />
          <div
            style={{
              backgroundImage: `repeating-linear-gradient(45deg, ${accentColor} 0, ${accentColor} 1px, transparent 0, transparent 10px)`,
            }}
            className="absolute top-0 inset-x-0 h-3 opacity-25"
          />
          <div
            style={{
              backgroundImage: `repeating-linear-gradient(-45deg, ${accentColor} 0, ${accentColor} 1px, transparent 0, transparent 10px)`,
            }}
            className="absolute bottom-0 inset-x-0 h-3 opacity-25"
          />
        </>
      )}

      {pattern === "luxury-frame" && (
        <>
          <div
            style={{ borderColor: accentColor }}
            className="absolute inset-2.5 border opacity-55"
          />
          <div
            style={{ borderColor: accentColor }}
            className="absolute inset-3.5 border opacity-30"
          />
          <span
            style={{ backgroundColor: accentColor }}
            className="absolute top-2 left-2 w-2 h-2 rotate-45 opacity-70"
          />
          <span
            style={{ backgroundColor: accentColor }}
            className="absolute top-2 right-2 w-2 h-2 rotate-45 opacity-70"
          />
          <span
            style={{ backgroundColor: accentColor }}
            className="absolute bottom-2 left-2 w-2 h-2 rotate-45 opacity-70"
          />
          <span
            style={{ backgroundColor: accentColor }}
            className="absolute bottom-2 right-2 w-2 h-2 rotate-45 opacity-70"
          />
        </>
      )}

      {pattern === "skyline-glow" && (
        <>
          <div
            style={{
              background: `radial-gradient(circle at 80% 25%, ${accentColor}33 0%, transparent 60%)`,
            }}
            className="absolute inset-0"
          />
          <div
            style={{ backgroundColor: accentColor }}
            className="absolute bottom-0 inset-x-0 h-1 opacity-75"
          />
        </>
      )}
    </div>
  );
};

/**
 * Renders crisp SVG vector illustrations & industry crests on print designs
 */
export const SideGraphicIllustration: React.FC<{
  graphic?: SideGraphicType;
  accentColor: string;
  compact?: boolean;
}> = ({ graphic, accentColor, compact = false }) => {
  if (!graphic || graphic === "none") return null;

  const sizeClass = compact ? "w-12 h-12" : "w-20 h-20";

  return (
    <div
      style={{ color: accentColor }}
      className={`absolute right-4 top-3 pointer-events-none opacity-25 z-0 flex items-center justify-center ${sizeClass}`}
    >
      {graphic === "coffee-crest" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
          <circle
            cx="32"
            cy="32"
            r="28"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeDasharray="4 3"
          />
          <path
            d="M18 28h22v10c0 6.075-4.925 11-11 11s-11-4.925-11-11V28z"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            d="M40 30h4a4 4 0 010 8h-4"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            d="M24 18c0 3 3 3 3 6M30 16c0 3 3 3 3 6M36 18c0 3 3 3 3 6"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M16 49h26"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      )}

      {graphic === "klcc-skyline" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
          <path
            d="M20 56V22l4-6 4 6v34M36 56V22l4-6 4 6v34M24 16V8M40 16V8M28 34h8"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M10 56V38h6v18M48 56V32l6-4v28M6 56h52"
            stroke="currentColor"
            strokeWidth="2.2"
          />
        </svg>
      )}

      {graphic === "medical-cross" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
          <circle
            cx="32"
            cy="32"
            r="27"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <path
            d="M27 16h10v11h11v10H37v11H27V37H16V27h11V16z"
            stroke="currentColor"
            strokeWidth="2.8"
          />
        </svg>
      )}

      {graphic === "property-monogram" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
          <polygon
            points="32,6 58,32 32,58 6,32"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <polygon
            points="32,14 50,32 32,50 14,32"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M22 38V26l10-7 10 7v12H22z"
            stroke="currentColor"
            strokeWidth="2.5"
          />
        </svg>
      )}

      {graphic === "peranakan-floral" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
          <circle
            cx="32"
            cy="32"
            r="26"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <circle
            cx="32"
            cy="32"
            r="8"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <path
            d="M32 6c5 8 5 12 0 18-5-6-5-10 0-18zM32 58c5-8 5-12 0-18-5 6-5 10 0 18zM6 32c8 5 12 5 18 0-6-5-10-5-18 0zM58 32c-8 5-12 5-18 0 6-5 10-5 18 0z"
            stroke="currentColor"
            strokeWidth="2.2"
          />
        </svg>
      )}

      {graphic === "legal-scales" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
          <path
            d="M32 10v42M20 52h24M14 22h36"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M16 22l-6 14h12l-6-14zM48 22l-6 14h12l-6-14z"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {graphic === "promo-burst" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
          <polygon
            points="32,4 39,17 54,12 49,27 60,36 46,43 48,58 32,51 16,58 18,43 4,36 15,27 10,12 25,17"
            stroke="currentColor"
            strokeWidth="2.6"
          />
        </svg>
      )}

      {graphic === "ketupat-festive" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
          <polygon
            points="32,8 52,28 32,48 12,28"
            stroke="currentColor"
            strokeWidth="2.8"
          />
          <path
            d="M22 18l20 20M42 18L22 38M28 48v10M36 48v10"
            stroke="currentColor"
            strokeWidth="2.4"
          />
        </svg>
      )}

      {graphic === "tech-cube" && (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
          <polygon
            points="32,8 54,20 54,44 32,56 10,44 10,20"
            stroke="currentColor"
            strokeWidth="2.8"
          />
          <path
            d="M10 20l22 12 22-12M32 32v24"
            stroke="currentColor"
            strokeWidth="2.5"
          />
        </svg>
      )}
    </div>
  );
};

interface ArtworkThumbnailProps {
  design: DesignTemplate;
  initialSide?: "front" | "back";
  allowFlip?: boolean;
  /** Show front and back next to each other instead of one side with a flip button */
  bothSides?: boolean;
  className?: string;
}

export const presetFor = (design: DesignTemplate) =>
  DIMENSION_PRESETS.find((d) => d.id === design.dimensionId) ||
  DIMENSION_PRESETS.find((d) => d.product === design.product) ||
  DIMENSION_PRESETS[0]!;

/**
 * One printed side, drawn true to proportion with the same element renderer as the Studio canvas.
 */
export const SideCanvas: React.FC<{
  design: DesignTemplate;
  sideId: string;
  width: string;
  /** Artwork only — no shadow, side label or fold/binding overlays (used on 3D faces) */
  plain?: boolean;
  className?: string;
  children?: React.ReactNode;
}> = ({ design, sideId, width, plain = false, className = "", children }) => {
  const preset = presetFor(design);
  const bg: SideBackground =
    design.backgrounds.find((b) => b.sideId === sideId) ||
    design.backgrounds[0] || {
      sideId: "front",
      backgroundColor: "#0f172a",
      accentColor: "#f59e0b",
      pattern: "none",
    };
  const sideIdx = preset.sides.findIndex((s) => s.id === sideId);
  const label =
    preset.sides[sideIdx < 0 ? 0 : sideIdx]?.labelEn.split("(")[0]!.trim() ||
    sideId.toUpperCase();

  return (
    <div
      style={{
        ...canvasRootStyle,
        backgroundColor: bg.backgroundColor,
        aspectRatio: `${preset.widthMm / preset.heightMm}`,
        width,
      }}
      className={`theme-fixed relative shrink-0 overflow-hidden select-none ${
        plain
          ? ""
          : "rounded-[6px] shadow-[0_1px_2px_rgba(0,0,0,0.08),0_14px_30px_-12px_rgba(0,0,0,0.35)] ring-1 ring-black/10 paper-proof-sheen group"
      } ${className}`}
    >
      {/* Decorative Pattern & Vector Crest */}
      <SidePatternLayer pattern={bg.pattern} accentColor={bg.accentColor} />
      <SideGraphicIllustration graphic={bg.graphic} accentColor={bg.accentColor} compact />

      {/* Render Canvas Layers */}
      {design.elements
        .filter((el) => el.sideId === sideId)
        .map((el) => (
          <div key={el.id} style={elementBoxStyle(el)} className="absolute z-10">
            <CanvasElementBody el={el} />
          </div>
        ))}

      {/* Product-Specific Realism Overlays */}
      {!plain && design.product === "brochure" && (
        <div className="absolute inset-0 pointer-events-none flex z-20">
          {(design.dimensionId.includes("bifold") ? [50] : [33.333, 33.333]).map(
            (w, i) => (
              <div
                key={i}
                style={{ width: `${w}%` }}
                className="h-full bg-gradient-to-r from-transparent via-transparent to-black/[0.09] border-r border-black/[0.06]"
              />
            )
          )}
        </div>
      )}

      {!plain && design.product === "calendar" && (
        <div className="absolute top-[3px] inset-x-[12%] flex justify-between pointer-events-none z-20">
          {Array.from({ length: 14 }).map((_, i) => (
            <div
              key={i}
              className="w-[3px] h-[7px] rounded-full bg-gradient-to-b from-slate-300 via-slate-500 to-slate-800 shadow-[0_1px_1px_rgba(0,0,0,0.35)]"
            />
          ))}
        </div>
      )}

      {!plain &&
        design.product === "banner" &&
        ["top-1 left-1", "top-1 right-1", "bottom-1 left-1", "bottom-1 right-1"].map(
          (pos) => (
            <div
              key={pos}
              className={`absolute ${pos} w-1.5 h-1.5 rounded-full border border-slate-400 bg-white/70 pointer-events-none z-20`}
            />
          )
        )}

      {/* Side indicator pill */}
      {!plain && (
        <span className="absolute top-1.5 left-1.5 z-30 max-w-[calc(100%-12px)] truncate px-1.5 py-px rounded-full bg-black/35 backdrop-blur-md text-[9px] font-medium text-white/90 ring-1 ring-white/15">
          {label}
        </span>
      )}

      {children}
    </div>
  );
};

/**
 * Renders a true-to-proportion miniature of any DesignTemplate (Visiting Card, Brochure, Calendar, Banner).
 * Uses the same element renderer as the Studio canvas, so what clients see here is exactly what they edit.
 */
export const ArtworkThumbnail: React.FC<ArtworkThumbnailProps> = ({
  design,
  initialSide = "front",
  allowFlip = true,
  bothSides = false,
  className = "",
}) => {
  const [sideId, setSideId] = useState<string>(initialSide);
  const preset = presetFor(design);
  const aspect = preset.widthMm / preset.heightMm;
  const hasBack = design.backgrounds.length > 1;

  // Portrait formats are narrowed so they sit at roughly the same height as landscape cards in a gallery
  const singleWidth = aspect < 1.2 ? `${(aspect / 1.42) * 100}%` : "100%";

  if (bothSides && hasBack) {
    const pairWidth = `calc(${Math.min(50, (aspect / 1.42) * 100)}% - 4px)`;
    return (
      <div className={`flex items-start justify-center gap-2 ${className}`}>
        {preset.sides.slice(0, 2).map((s) => (
          <SideCanvas key={s.id} design={design} sideId={s.id} width={pairWidth} />
        ))}
      </div>
    );
  }

  return (
    <SideCanvas design={design} sideId={sideId} width={singleWidth} className={`mx-auto ${className}`}>
      {/* Interactive Front / Back Flip Button on Hover */}
      {allowFlip && hasBack && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSideId((prev) => (prev === "front" ? "back" : "front"));
          }}
          className="absolute bottom-2 right-2 z-30 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 hover:bg-black/65 text-white text-[10px] font-medium backdrop-blur-md ring-1 ring-white/20 transition-colors"
        >
          <FlipHorizontal className="w-3 h-3" />
          <span>{sideId === "front" ? "Back" : "Front"}</span>
        </button>
      )}
    </SideCanvas>
  );
};
