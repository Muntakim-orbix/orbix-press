"use client";
// TODO(phase-0): narrow this legacy lookup when the component is refactored.

import React from "react";
import { CanvasElement } from "@/types/press";
import {
  MONTH_NAMES_EN,
  MONTH_NAMES_MS,
  WEEKDAYS_MS,
  buildMonthGrid,
  holidayOn,
  holidaysInMonth,
} from "@/data/holidays";

/**
 * Canvas units. Every size on a design is authored in px against a 640px-wide
 * canvas; `u()` turns that into a container-relative length so the same design
 * renders identically in the 640px studio and in a 280px gallery thumbnail.
 */
export const CANVAS_REF_WIDTH = 640;
export const u = (n: number) => `calc(${n} * var(--cu))`;
export const canvasRootStyle = {
  containerType: "inline-size",
  "--cu": `calc(100cqw / ${CANVAS_REF_WIDTH})`,
} as React.CSSProperties;

export const resolveFont = (family: string) => {
  if (family === "serif") return "var(--font-serif), Georgia, serif";
  if (family === "sans-serif") return "var(--font-sans), system-ui, sans-serif";
  if (family === "monospace") return "ui-monospace, SFMono-Regular, Menlo, monospace";
  return family;
};

const FONT_WEIGHTS: Record<CanvasElement["fontWeight"], number> = {
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
};

/** Position, box and typography shared by the studio canvas and thumbnails. */
export const elementBoxStyle = (el: CanvasElement): React.CSSProperties => {
  const fixedHeight =
    el.type === "image" || el.type === "calendar-grid" || el.type === "divider";
  // Buttons / pills get inner padding; plain colour blocks and overlays don't
  const padded =
    !!el.backgroundColor &&
    el.type !== "image" &&
    el.type !== "divider" &&
    (el.type === "calendar-grid" || !!el.content || !!el.subContent);

  return {
    left: `${el.x}%`,
    top: `${el.y}%`,
    width: `${el.width}%`,
    ...(fixedHeight
      ? { height: el.type === "divider" ? `max(1px, ${el.height}%)` : `${el.height}%` }
      : { minHeight: `${el.height}%` }),
    color: el.color,
    background: el.type === "divider" ? el.color : el.backgroundColor || "transparent",
    borderRadius: el.borderRadius ? u(el.borderRadius) : undefined,
    border: el.borderColor ? `max(1px, ${u(1)}) solid ${el.borderColor}` : undefined,
    fontFamily: resolveFont(el.fontFamily),
    // Cormorant defaults to old-style figures, where "1" reads as "I"
    fontVariantNumeric: "lining-nums",
    textAlign: el.textAlign || "left",
    padding: padded ? `${u(7)} ${u(12)}` : 0,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
    opacity: el.opacity ?? 1,
    display: "flex",
    flexDirection: "column",
    justifyContent: padded ? "center" : "flex-start",
    overflow: "hidden",
  };
};

/** The visual content of one canvas layer (no positioning, no editor chrome). */
export const CanvasElementBody: React.FC<{ el: CanvasElement }> = ({ el }) => {
  if (el.type === "image") {
    return el.imageSrc ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={el.imageSrc}
        alt=""
        draggable={false}
        loading="lazy"
        decoding="async"
        style={{
          width: "100%",
          height: "100%",
          objectFit: el.imageFit || "cover",
          objectPosition: el.imagePosition || "center",
          borderRadius: "inherit",
          display: "block",
        }}
      />
    ) : (
      <div className="w-full h-full grid place-items-center bg-slate-200 text-slate-400 text-[10px]">
        No photo
      </div>
    );
  }

  if (el.type === "divider") return null;
  if (el.type === "qr") return <QrBlock el={el} />;
  if (el.type === "calendar-grid") return <CalendarGrid el={el} />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: u(4) }}>
      {el.content && (
        <p
          style={{
            fontSize: u(el.fontSize),
            fontWeight: FONT_WEIGHTS[el.fontWeight] ?? 500,
            letterSpacing: el.letterSpacing ? `${el.letterSpacing}em` : undefined,
            lineHeight: el.lineHeight ?? 1.18,
          }}
          className="whitespace-pre-line break-words"
        >
          {el.content}
        </p>
      )}
      {el.subContent && (
        <p
          style={{
            fontSize: u(el.subFontSize ?? Math.max(9, el.fontSize - 4)),
            color: el.subColor,
            lineHeight: 1.45,
            opacity: el.subColor ? 1 : 0.85,
          }}
          className="whitespace-pre-line break-words"
        >
          {el.subContent}
        </p>
      )}
    </div>
  );
};

// ----------------------------------------------------------------------------
// QR mark — a deterministic, realistic-looking 25×25 module pattern
// ----------------------------------------------------------------------------
const QR_SIZE = 25;

const qrPath = (seed: string) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };

  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x > QR_SIZE - 9 && y < 8) || (x < 8 && y > QR_SIZE - 9);

  let d = "";
  const cell = (x: number, y: number) => (d += `M${x} ${y}h1v1h-1z`);

  // Finder patterns
  [
    [0, 0],
    [QR_SIZE - 7, 0],
    [0, QR_SIZE - 7],
  ].forEach(([ox, oy]) => {
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7; x++) {
        const ring = x === 0 || y === 0 || x === 6 || y === 6;
        const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        if (ring || core) cell(ox! + x, oy! + y);
      }
  });

  // Alignment pattern
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 5; x++)
      if (x === 0 || y === 0 || x === 4 || y === 4 || (x === 2 && y === 2))
        cell(16 + x, 16 + y);

  for (let y = 0; y < QR_SIZE; y++)
    for (let x = 0; x < QR_SIZE; x++) {
      if (inFinder(x, y) || (x >= 16 && x <= 20 && y >= 16 && y <= 20)) continue;
      if (x === 6 || y === 6) {
        if ((x + y) % 2 === 0) cell(x, y);
        continue;
      }
      if (rand() > 0.52) cell(x, y);
    }
  return d;
};

const QrBlock: React.FC<{ el: CanvasElement }> = ({ el }) => (
  <div
    style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: u(4) }}
  >
    <svg
      viewBox={`-1 -1 ${QR_SIZE + 2} ${QR_SIZE + 2}`}
      style={{ width: "100%", height: "auto", display: "block" }}
      shapeRendering="crispEdges"
      aria-hidden
    >
      <path d={qrPath(el.content || el.id)} fill="currentColor" />
    </svg>
    {el.subContent && (
      <p
        style={{
          fontSize: u(el.subFontSize ?? el.fontSize),
          color: el.subColor,
          letterSpacing: el.letterSpacing ? `${el.letterSpacing}em` : "0.06em",
          lineHeight: 1.2,
        }}
        className="text-center whitespace-nowrap"
      >
        {el.subContent}
      </p>
    )}
  </div>
);

// ----------------------------------------------------------------------------
// Calendar — real 2027 month layouts with Malaysian public holidays
// ----------------------------------------------------------------------------
const pad2 = (n: number) => String(n).padStart(2, "0");

const shiftMonth = (year: number, month: number, by: number) => {
  const d = new Date(Date.UTC(year, month + by, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
};

const CalendarGrid: React.FC<{ el: CanvasElement }> = ({ el }) => {
  const year = el.calendarYear ?? 2027;
  const month = el.calendarMonth ?? 0;
  const variant = el.calendarVariant ?? "month";
  const accent = el.accentColor ?? "#dc2626";

  if (variant === "year") return <YearAtAGlance el={el} year={year} accent={accent} />;
  if (variant === "three-month")
    return <ThreeMonth el={el} year={year} month={month} accent={accent} />;
  return <FullMonth el={el} year={year} month={month} accent={accent} />;
};

const HolidayNotes: React.FC<{
  months: { year: number; month: number }[];
  accent: string;
  fs: number;
  columns: number;
  showMonth?: boolean;
  note?: string;
}> = ({ months, accent, fs, columns, showMonth, note }) => {
  const list = months.flatMap(({ year, month }) => holidaysInMonth(year, month));
  const hasState = list.some((h) => h.scope === "state");
  const hasTentative = list.some((h) => h.tentative);
  if (!list.length && !note) return null;

  return (
    <div style={{ fontSize: u(fs), lineHeight: 1.35 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          columnGap: u(14),
          rowGap: u(2),
        }}
      >
        {list.map((h) => {
          const [, m, d] = h.date.split("-");
          return (
            <p key={h.date} className="truncate">
              <span style={{ color: accent, fontWeight: 700 }} className="tabular-nums">
                {showMonth ? `${Number(d)} ${MONTH_NAMES_MS[Number(m) - 1]!.slice(0, 3)}` : d}
              </span>
              <span style={{ opacity: 0.8 }}>
                {"  "}
                {h.nameMs}
                {h.scope === "state" ? "*" : ""}
                {h.tentative ? "†" : ""}
              </span>
            </p>
          );
        })}
      </div>
      {(hasState || hasTentative || note) && (
        <p style={{ opacity: 0.5, marginTop: u(3), fontSize: u(fs * 0.85) }}>
          {[
            hasState && "* Cuti negeri (WP KL / Selangor)",
            hasTentative && "† Tertakluk kepada perubahan",
            note,
          ]
            .filter(Boolean)
            .join("   ·   ")}
        </p>
      )}
    </div>
  );
};

const FullMonth: React.FC<{
  el: CanvasElement;
  year: number;
  month: number;
  accent: string;
}> = ({ el, year, month, accent }) => {
  const fs = el.fontSize;
  const cells = buildMonthGrid(year, month);
  const rows = cells.length / 7;
  const muted = el.subColor ?? el.color;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: u(fs * 0.9) }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div>
          <p
            style={{
              fontSize: u(fs * 0.72),
              letterSpacing: "0.24em",
              color: accent,
              fontWeight: 700,
              fontFamily: resolveFont("sans-serif"),
            }}
          >
            {pad2(month + 1)} — {MONTH_NAMES_EN[month]!.toUpperCase()}
          </p>
          <p
            style={{
              fontSize: u(fs * 2.7),
              fontWeight: FONT_WEIGHTS[el.fontWeight] ?? 600,
              lineHeight: 1,
              letterSpacing: "-0.02em",
              marginTop: u(fs * 0.3),
            }}
          >
            {MONTH_NAMES_MS[month]}
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <p
            style={{
              fontSize: u(fs * 2.1),
              fontWeight: 300,
              lineHeight: 1,
              color: muted,
              opacity: el.subColor ? 1 : 0.35,
            }}
            className="tabular-nums"
          >
            {year}
          </p>
          {el.content && (
            <p style={{ fontSize: u(fs * 0.68), color: muted, marginTop: u(4), opacity: 0.8 }}>
              {el.content}
            </p>
          )}
        </div>
      </div>

      {/* Grid */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
            paddingBottom: u(fs * 0.45),
            borderBottom: `max(1px, ${u(1)}) solid currentColor`,
            fontFamily: resolveFont("sans-serif"),
          }}
        >
          {WEEKDAYS_MS.map((d, i) => (
            <p
              key={d}
              style={{
                fontSize: u(fs * 0.62),
                letterSpacing: "0.16em",
                fontWeight: 700,
                textAlign: "center",
                color: i === 6 ? accent : undefined,
                opacity: i === 6 ? 1 : 0.55,
              }}
            >
              {d.toUpperCase()}
            </p>
          ))}
        </div>
        <div
          style={{
            flex: 1,
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            fontFamily: resolveFont("sans-serif"),
          }}
        >
          {cells.map((c, i) => {
            const hol = c.inMonth ? holidayOn(year, month, c.day) : undefined;
            const red = c.inMonth && (c.weekday === 6 || !!hol);
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  borderBottom:
                    i < cells.length - 7
                      ? `max(0.5px, ${u(0.5)}) solid color-mix(in srgb, currentColor 14%, transparent)`
                      : undefined,
                }}
              >
                <span
                  style={{
                    fontSize: u(fs * 1.12),
                    fontWeight: hol ? 700 : 500,
                    color: red ? accent : undefined,
                    opacity: c.inMonth ? 1 : 0.18,
                    lineHeight: 1,
                  }}
                  className="tabular-nums"
                >
                  {c.day}
                </span>
                {hol && (
                  <span
                    style={{
                      width: u(fs * 0.32),
                      height: u(fs * 0.32),
                      marginTop: u(fs * 0.22),
                      borderRadius: 999,
                      background: hol.scope === "national" ? accent : "transparent",
                      border: `max(0.5px, ${u(1)}) solid ${accent}`,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ fontFamily: resolveFont("sans-serif") }}>
        <HolidayNotes
          months={[{ year, month }]}
          accent={accent}
          fs={fs * 0.66}
          columns={2}
          note={el.subContent}
        />
      </div>
    </div>
  );
};

const MiniMonth: React.FC<{
  year: number;
  month: number;
  accent: string;
  fs: number;
  weight: number;
  showYear?: boolean;
}> = ({ year, month, accent, fs, weight, showYear }) => {
  const cells = buildMonthGrid(year, month);
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: 0, height: "100%" }}>
      <p
        style={{
          fontSize: u(fs * 1.25),
          fontWeight: weight,
          lineHeight: 1.1,
          marginBottom: u(fs * 0.5),
        }}
      >
        {MONTH_NAMES_MS[month]}
        {showYear && (
          <span style={{ opacity: 0.4, fontWeight: 300 }}> {year}</span>
        )}
      </p>
      <div
        style={{
          display: "grid",
          flex: 1,
          gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
          gridTemplateRows: `auto repeat(${cells.length / 7}, minmax(0, 1fr))`,
          alignItems: "center",
          rowGap: u(fs * 0.28),
          fontFamily: resolveFont("sans-serif"),
          textAlign: "center",
        }}
      >
        {WEEKDAYS_MS.map((d, i) => (
          <span
            key={d}
            style={{
              fontSize: u(fs * 0.62),
              fontWeight: 700,
              letterSpacing: "0.04em",
              opacity: i === 6 ? 1 : 0.45,
              color: i === 6 ? accent : undefined,
            }}
          >
            {d.charAt(0)}
          </span>
        ))}
        {cells.map((c, i) => {
          const hol = c.inMonth ? holidayOn(year, month, c.day) : undefined;
          const red = c.inMonth && (c.weekday === 6 || !!hol);
          return (
            <span
              key={i}
              style={{
                fontSize: u(fs * 0.8),
                fontWeight: hol ? 800 : 500,
                color: red ? accent : undefined,
                opacity: c.inMonth ? 1 : 0,
                textDecoration: hol?.scope === "state" ? "underline" : undefined,
                textUnderlineOffset: u(2),
              }}
              className="tabular-nums"
            >
              {c.day}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const ThreeMonth: React.FC<{
  el: CanvasElement;
  year: number;
  month: number;
  accent: string;
}> = ({ el, year, month, accent }) => {
  const fs = el.fontSize;
  const months = [0, 1, 2].map((i) => shiftMonth(year, month, i));
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: u(fs * 1.1) }}>
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          columnGap: u(fs * 1.8),
        }}
      >
        {months.map((m) => (
          <MiniMonth
            key={`${m.year}-${m.month}`}
            {...m}
            accent={accent}
            fs={fs}
            weight={FONT_WEIGHTS[el.fontWeight] ?? 600}
            showYear={m.year !== year}
          />
        ))}
      </div>
      <div style={{ fontFamily: resolveFont("sans-serif") }}>
        <HolidayNotes
          months={months}
          accent={accent}
          fs={fs * 0.62}
          columns={3}
          showMonth
          note={el.subContent}
        />
      </div>
    </div>
  );
};

const YearAtAGlance: React.FC<{
  el: CanvasElement;
  year: number;
  accent: string;
}> = ({ el, year, accent }) => {
  const fs = el.fontSize;
  return (
    <div
      style={{
        height: "100%",
        display: "grid",
        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
        gridTemplateRows: "repeat(3, minmax(0, 1fr))",
        columnGap: u(fs * 1.6),
        rowGap: u(fs * 0.9),
      }}
    >
      {Array.from({ length: 12 }).map((_, m) => (
        <MiniMonth
          key={m}
          year={year}
          month={m}
          accent={accent}
          fs={fs}
          weight={FONT_WEIGHTS[el.fontWeight] ?? 600}
        />
      ))}
    </div>
  );
};
