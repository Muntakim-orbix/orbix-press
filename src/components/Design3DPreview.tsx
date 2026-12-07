"use client";
// TODO(phase-0): narrow this legacy lookup when the component is refactored.

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Box, Pause, Play, RotateCcw, X } from "lucide-react";
import { DesignTemplate } from "@/types/press";
import { SideCanvas, presetFor } from "./ArtworkThumbnail";

// ============================================================================
// 3D PRINT PREVIEW
// CSS 3D models of each product, faced with the same artwork renderer as the
// Studio canvas — so the preview always reflects the latest edits.
//   Visiting card  → card with real thickness
//   Brochure       → tri-fold / bi-fold panels with an adjustable fold
//   Desk calendar  → tent on a hard-board base with Wire-O binding
//   Wall calendar  → picture page over grid page, bound in the middle
//   Banner 8×4     → tarpaulin with eyelets and ropes
//   Roll-up        → standee with cassette base and back pole
// ============================================================================

type Box3 = { x: number; y: number; w: number; h: number };

const preserve: React.CSSProperties = { transformStyle: "preserve-3d" };

/** A flat, one-sided surface placed in model space (origin = model centre). */
const Face: React.FC<{
  box: Box3;
  transform?: string;
  origin?: string;
  background?: string;
  twoSided?: boolean;
  className?: string;
  children?: React.ReactNode;
}> = ({ box, transform, origin, background, twoSided, className = "", children }) => (
  <div
    style={{
      position: "absolute",
      left: box.x,
      top: box.y,
      width: box.w,
      height: box.h,
      transform,
      transformOrigin: origin,
      background,
      backfaceVisibility: twoSided ? "visible" : "hidden",
      WebkitBackfaceVisibility: twoSided ? "visible" : "hidden",
      overflow: "hidden",
    }}
    className={className}
  >
    {children}
  </div>
);

/** Soft studio lighting over printed faces */
const Sheen = () => (
  <div
    className="absolute inset-0 pointer-events-none"
    style={{
      background:
        "linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 42%, rgba(0,0,0,0.08) 100%)",
    }}
  />
);

/** Full-side artwork sized to an exact pixel width */
const Art: React.FC<{ design: DesignTemplate; side: string; w: number }> = ({ design, side, w }) => (
  <div style={{ width: w }}>
    <SideCanvas design={design} sideId={side} width="100%" plain />
    <Sheen />
  </div>
);

/** One panel's slice of a brochure spread */
const Slice: React.FC<{
  design: DesignTemplate;
  side: string;
  index: number;
  panels: number;
  pw: number;
}> = ({ design, side, index, panels, pw }) => (
  <>
    <div style={{ position: "absolute", top: 0, left: -index * pw, width: pw * panels }}>
      <SideCanvas design={design} sideId={side} width="100%" plain />
    </div>
    <Sheen />
  </>
);

/** A rectangular block (card, banner, cassette) with front, back and four edges. */
const Slab: React.FC<{
  w: number;
  h: number;
  d: number;
  cx?: number;
  cy?: number;
  cz?: number;
  front?: React.ReactNode;
  back?: React.ReactNode;
  faceColor?: string;
  edgeColor: string;
}> = ({ w, h, d, cx = 0, cy = 0, cz = 0, front, back, faceColor, edgeColor }) => (
  <div style={{ ...preserve, position: "absolute", left: 0, top: 0, transform: `translate3d(${cx}px, ${cy}px, ${cz}px)` }}>
    <Face box={{ x: -w / 2, y: -h / 2, w, h }} transform={`translateZ(${d / 2}px)`} background={faceColor}>
      {front}
    </Face>
    <Face
      box={{ x: -w / 2, y: -h / 2, w, h }}
      transform={`rotateY(180deg) translateZ(${d / 2}px)`}
      background={faceColor}
    >
      {back}
    </Face>
    <Face box={{ x: w / 2 - d / 2, y: -h / 2, w: d, h }} transform="rotateY(90deg)" background={edgeColor} />
    <Face box={{ x: -w / 2 - d / 2, y: -h / 2, w: d, h }} transform="rotateY(-90deg)" background={edgeColor} />
    <Face box={{ x: -w / 2, y: -h / 2 - d / 2, w, h: d }} transform="rotateX(90deg)" background={edgeColor} />
    <Face box={{ x: -w / 2, y: h / 2 - d / 2, w, h: d }} transform="rotateX(-90deg)" background={edgeColor} />
  </div>
);

/** Metal Wire-O loops along a horizontal binding line */
const WireO: React.FC<{ y: number; z?: number; width: number; count: number; size: number }> = ({
  y,
  z = 0,
  width,
  count,
  size,
}) => (
  <>
    {Array.from({ length: count }).map((_, i) => {
      const x = -width / 2 + (width * (i + 0.5)) / count;
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: x - size / 2,
            top: y - size / 2,
            width: size,
            height: size,
            borderRadius: "50%",
            border: `${Math.max(1.5, size / 6)}px solid #9ca3af`,
            boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.25)",
            transform: `translateZ(${z}px) rotateY(90deg)`,
          }}
        />
      );
    })}
  </>
);

const Eyelets: React.FC<{ inset: number }> = ({ inset }) => (
  <>
    {["0% 0%", "50% 0%", "100% 0%", "0% 100%", "50% 100%", "100% 100%"].map((pos) => {
      const [px, py] = pos.split(" ");
      return (
        <span
          key={pos}
          style={{
            position: "absolute",
            left: `calc(${px} + ${px === "0%" ? inset : px === "100%" ? -inset : 0}px)`,
            top: `calc(${py} + ${py === "0%" ? inset : -inset}px)`,
            width: 9,
            height: 9,
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            border: "2px solid #c9a227",
            background: "rgba(15,23,42,0.75)",
            zIndex: 40,
          }}
        />
      );
    })}
  </>
);

export type ModelKind = "card" | "brochure" | "desk" | "wall" | "banner" | "rollup";

export const modelKindFor = (design: DesignTemplate): ModelKind => {
  if (design.product === "brochure") return "brochure";
  if (design.product === "calendar")
    return design.dimensionId === "cal-wall-wireo" ? "wall" : "desk";
  if (design.product === "banner")
    return design.dimensionId === "ban-bunting-2x6" ? "rollup" : "banner";
  return "card";
};

const Model: React.FC<{
  design: DesignTemplate;
  kind: ModelKind;
  fit: { w: number; h: number };
  fold: number;
}> = ({ design, kind, fit, fold }) => {
  const preset = presetFor(design);
  const a = preset.widthMm / preset.heightMm;
  const [frontId, backId] = [preset.sides[0]?.id ?? "front", preset.sides[1]?.id ?? "back"];
  const paper = "#f5f5f4";

  if (kind === "card") {
    const w = Math.min(fit.w, fit.h * a);
    const h = w / a;
    return (
      <Slab
        w={w}
        h={h}
        d={Math.max(3, w * 0.008)}
        edgeColor="#e7e5e4"
        front={<Art design={design} side={frontId} w={w} />}
        back={<Art design={design} side={backId} w={w} />}
      />
    );
  }

  if (kind === "banner") {
    const w = Math.min(fit.w, fit.h * a * 0.9);
    const h = w / a;
    const rope = h * 0.28;
    return (
      <>
        <Slab
          w={w}
          h={h}
          d={2}
          edgeColor="#e5e7eb"
          front={
            <>
              <Art design={design} side={frontId} w={w} />
              <Eyelets inset={10} />
            </>
          }
          back={
            <>
              <Art design={design} side={backId} w={w} />
              <Eyelets inset={10} />
            </>
          }
        />
        {[-1, 1].map((s) => (
          <Face
            key={s}
            twoSided
            box={{ x: (s * w) / 2 - s * 10 - 1, y: -h / 2 + 10 - rope, w: 2, h: rope }}
            origin="bottom center"
            transform={`rotateZ(${s * 28}deg)`}
            background="#d6c7a1"
          />
        ))}
      </>
    );
  }

  if (kind === "rollup") {
    const h = Math.min(fit.h * 1.25, fit.w / a);
    const w = h * a;
    const ch = Math.max(14, h * 0.045);
    const metal = "linear-gradient(180deg, #e5e7eb, #9ca3af)";
    return (
      <>
        <Slab
          w={w}
          h={h}
          d={2}
          cy={-ch / 2}
          edgeColor="#e5e7eb"
          front={<Art design={design} side={frontId} w={w} />}
          back={<Art design={design} side={backId} w={w} />}
        />
        {/* Top rail, back pole and cassette base */}
        <Slab w={w + 6} h={6} d={6} cy={-ch / 2 - h / 2 - 2} edgeColor="#9ca3af" faceColor="#d1d5db" />
        <Slab w={4} h={h} d={4} cy={-ch / 2} cz={-14} edgeColor="#9ca3af" faceColor="#cbd5e1" />
        <Slab w={w * 1.08} h={ch} d={ch * 2.2} cy={h / 2 - ch / 2 + 2} edgeColor="#6b7280" faceColor={metal} />
      </>
    );
  }

  if (kind === "brochure") {
    const panels = design.dimensionId.includes("bifold") ? 2 : 3;
    const w = Math.min(fit.w, fit.h * a);
    const h = w / a;
    const pw = w / panels;
    const theta = fold;
    // Outside spread = sides[0], inside spread = sides[1]. Viewed from the inside,
    // each physical panel shows inside slice i on its face and outside slice (n-1-i) behind.
    const panel = (i: number, box: Box3, origin?: string, transform?: string) => (
      <div
        key={i}
        style={{
          ...preserve,
          position: "absolute",
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          transformOrigin: origin,
          transform,
        }}
      >
        <Face box={{ x: 0, y: 0, w: pw, h }} transform="translateZ(0.6px)" background={paper}>
          <Slice design={design} side={backId} index={i} panels={panels} pw={pw} />
        </Face>
        <Face box={{ x: 0, y: 0, w: pw, h }} transform="rotateY(180deg) translateZ(0.6px)" background={paper}>
          <Slice design={design} side={frontId} index={panels - 1 - i} panels={panels} pw={pw} />
        </Face>
      </div>
    );
    return panels === 3 ? (
      <>
        {panel(0, { x: -1.5 * pw, y: -h / 2, w: pw, h }, "right center", `rotateY(${theta}deg)`)}
        {panel(1, { x: -0.5 * pw, y: -h / 2, w: pw, h })}
        {panel(2, { x: 0.5 * pw, y: -h / 2, w: pw, h }, "left center", `rotateY(${-theta}deg)`)}
      </>
    ) : (
      <>
        {panel(0, { x: -pw, y: -h / 2, w: pw, h }, "right center", `rotateY(${theta}deg)`)}
        {panel(1, { x: 0, y: -h / 2, w: pw, h }, "left center", `rotateY(${-theta}deg)`)}
      </>
    );
  }

  if (kind === "desk") {
    const alpha = 20;
    const rad = (alpha * Math.PI) / 180;
    const w = Math.min(fit.w, (fit.h / Math.cos(rad)) * a * 0.92);
    const h = w / a;
    const H = h * Math.cos(rad);
    const D = 2 * h * Math.sin(rad);
    const slope = (front: boolean) => (
      <div
        style={{
          ...preserve,
          position: "absolute",
          left: -w / 2,
          top: -H / 2,
          width: w,
          height: h,
          transformOrigin: "top center",
          transform: `rotateX(${front ? alpha : -alpha}deg)`,
        }}
      >
        <Face
          box={{ x: 0, y: 0, w, h }}
          transform={front ? "translateZ(0.6px)" : "rotateY(180deg) translateZ(0.6px)"}
        >
          <Art design={design} side={front ? frontId : backId} w={w} />
        </Face>
        <Face
          box={{ x: 0, y: 0, w, h }}
          transform={front ? "rotateY(180deg) translateZ(0.6px)" : "translateZ(0.6px)"}
          background="#e7e5e4"
        />
      </div>
    );
    return (
      <>
        {slope(true)}
        {slope(false)}
        {/* Linmaster hard-board base */}
        <Face
          twoSided
          box={{ x: -w / 2 - 4, y: H / 2 - D / 2, w: w + 8, h: D }}
          transform="rotateX(90deg)"
          background="#1e293b"
        />
        <WireO y={-H / 2} width={w * 0.9} count={Math.round(w / 22)} size={Math.max(8, h * 0.05)} />
      </>
    );
  }

  // Wall calendar: picture page above the grid page, Wire-O at the centre fold.
  // Tall formats get more of the stage height than the default fit box.
  const h = Math.min((fit.h * 1.38) / 2, fit.w / a);
  const w = h * a;
  const page = (top: boolean) => (
    <div
      style={{
        ...preserve,
        position: "absolute",
        left: -w / 2,
        top: top ? -h : 0,
        width: w,
        height: h,
        transformOrigin: top ? "bottom center" : "top center",
        transform: top ? "rotateX(6deg)" : undefined,
      }}
    >
      <Face box={{ x: 0, y: 0, w, h }} transform="translateZ(0.6px)">
        <Art design={design} side={top ? frontId : backId} w={w} />
      </Face>
      <Face box={{ x: 0, y: 0, w, h }} transform="rotateY(180deg) translateZ(0.6px)" background="#e7e5e4" />
    </div>
  );
  return (
    <>
      {page(true)}
      {page(false)}
      <WireO y={0} width={w * 0.92} count={Math.round(w / 18)} size={Math.max(8, h * 0.035)} />
    </>
  );
};

// ----------------------------------------------------------------------------
// Interactive stage
// ----------------------------------------------------------------------------
const DEFAULT_VIEW: Record<ModelKind, { yaw: number; pitch: number }> = {
  card: { yaw: -26, pitch: -10 },
  brochure: { yaw: -20, pitch: -12 },
  desk: { yaw: -30, pitch: -14 },
  wall: { yaw: -22, pitch: -6 },
  banner: { yaw: -24, pitch: -8 },
  rollup: { yaw: -28, pitch: -6 },
};

export const Design3DStage: React.FC<{
  design: DesignTemplate;
  height?: number;
}> = ({ design, height = 460 }) => {
  const kind = modelKindFor(design);
  const preset = presetFor(design);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageW, setStageW] = useState(0);
  const [view, setView] = useState(DEFAULT_VIEW[kind]);
  const [autoRotate, setAutoRotate] = useState(true);
  const [fold, setFold] = useState(28);
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setStageW(entry!.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) setAutoRotate(false);
  }, []);

  useEffect(() => {
    if (!autoRotate) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (!drag.current) setView((v) => ({ ...v, yaw: v.yaw + dt * 0.018 }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoRotate]);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ...view };
    setAutoRotate(false);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    setView({
      yaw: d.yaw + (e.clientX - d.x) * 0.45,
      pitch: Math.max(-70, Math.min(70, d.pitch - (e.clientY - d.y) * 0.35)),
    });
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const fit = { w: stageW * 0.62, h: height * 0.62 };
  // Brochures show their outside spread from behind the model
  const faceYaw = (sideIdx: number) =>
    kind === "brochure" ? (sideIdx === 0 ? 180 : 0) : sideIdx === 0 ? 0 : 180;
  const sideLabel = (i: number) =>
    preset.sides[i]?.labelEn.split("(")[0]!.trim() || (i === 0 ? "Front" : "Back");

  const btn =
    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium bg-white/10 hover:bg-white/20 text-white ring-1 ring-white/15 transition";

  return (
    <div className="space-y-3">
      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{
          height,
          perspective: 1600,
          background: "radial-gradient(ellipse at 50% 35%, #3a3a3e 0%, #1d1d1f 60%, #111113 100%)",
          touchAction: "none",
        }}
        className="relative overflow-hidden rounded-2xl cursor-grab active:cursor-grabbing select-none"
      >
        {/* Floor shadow */}
        <div
          className="absolute left-1/2 -translate-x-1/2 rounded-[50%] bg-black/50 blur-2xl pointer-events-none"
          style={{ top: height * 0.82, width: fit.w * 0.9, height: 36 }}
        />
        {stageW > 0 && (
          <div
            style={{
              ...preserve,
              position: "absolute",
              left: "50%",
              top: "50%",
              width: 0,
              height: 0,
              transform: `rotateX(${view.pitch}deg) rotateY(${view.yaw}deg)`,
            }}
          >
            <Model design={design} kind={kind} fit={fit} fold={fold} />
          </div>
        )}
        <span className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[11px] text-white/45 pointer-events-none">
          Drag to rotate
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {kind !== "wall" &&
          [0, 1].map((i) => (
            <button key={i} type="button" className={btn} onClick={() => {
              setAutoRotate(false);
              setView({ yaw: faceYaw(i), pitch: -6 });
            }}>
              {sideLabel(i)}
            </button>
          ))}
        <button
          type="button"
          className={btn}
          onClick={() => {
            setView(DEFAULT_VIEW[kind]);
            setFold(28);
          }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
        <button type="button" className={btn} onClick={() => setAutoRotate((v) => !v)} aria-pressed={autoRotate}>
          {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {autoRotate ? "Pause" : "Spin"}
        </button>
        {kind === "brochure" && (
          <label className="ml-auto flex items-center gap-2 text-[12px] text-white/70">
            Fold
            <input
              type="range"
              min={0}
              max={88}
              value={fold}
              onChange={(e) => setFold(Number(e.target.value))}
              className="w-32 accent-blue-500"
            />
          </label>
        )}
      </div>
    </div>
  );
};

/** Full-screen 3D preview dialog. Rendered in a portal so transformed parents can't clip it. */
export const Design3DModal: React.FC<{
  design: DesignTemplate;
  title?: string;
  onClose: () => void;
}> = ({ design, title, onClose }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  if (!mounted) return null;
  const preset = presetFor(design);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="3D preview"
      className="theme-fixed fixed inset-0 z-[70] bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fade-in"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close 3D preview backdrop"
        onClick={onClose}
        className="absolute inset-0 w-full h-full cursor-default bg-transparent"
      />
      <div
        className="relative w-full max-w-4xl rounded-[24px] bg-[#1c1c1e] ring-1 ring-white/10 shadow-2xl p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5" />
              3D Preview
            </p>
            <h2 className="text-white text-base sm:text-lg font-semibold truncate">
              {title || design.nameEn}
            </h2>
            <p className="text-[12px] text-white/50">{preset.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 3D preview"
            className="shrink-0 w-9 h-9 inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <Design3DStage design={design} height={Math.min(520, typeof window !== "undefined" ? window.innerHeight * 0.58 : 460)} />
      </div>
    </div>,
    document.body
  );
};
