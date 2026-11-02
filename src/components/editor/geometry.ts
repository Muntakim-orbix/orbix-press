/** Shape outlines as SVG path data in a w × h box. The HTML editor draws them
 * with <path>, and the 3D proof feeds the same strings to canvas Path2D. */
import type { ShapeKind } from "@/lib/design-model";
import { buildMonthGrid, holidayOn } from "@/data/holidays";

const f = (n: number) => Math.round(n * 100) / 100;
function polygon(points: [number, number][]) {
  return "M" + points.map(([x, y]) => `${f(x)} ${f(y)}`).join(" L") + " Z";
}
export function shapePath(shape: ShapeKind, w: number, h: number, radius = 0) {
  switch (shape) {
    case "rect":
    case "line": {
      const r = Math.min(radius, w / 2, h / 2);
      if (!r) return `M0 0 H${f(w)} V${f(h)} H0 Z`;
      return `M${f(r)} 0 H${f(w - r)} A${f(r)} ${f(r)} 0 0 1 ${f(w)} ${f(r)} V${f(h - r)} A${f(r)} ${f(r)} 0 0 1 ${f(w - r)} ${f(h)} H${f(r)} A${f(r)} ${f(r)} 0 0 1 0 ${f(h - r)} V${f(r)} A${f(r)} ${f(r)} 0 0 1 ${f(r)} 0 Z`;
    }
    case "ellipse":
      return `M0 ${f(h / 2)} A${f(w / 2)} ${f(h / 2)} 0 1 0 ${f(w)} ${f(h / 2)} A${f(w / 2)} ${f(h / 2)} 0 1 0 0 ${f(h / 2)} Z`;
    case "triangle":
      return polygon([[w / 2, 0], [w, h], [0, h]]);
    case "hexagon":
      return polygon([[w * 0.25, 0], [w * 0.75, 0], [w, h / 2], [w * 0.75, h], [w * 0.25, h], [0, h / 2]]);
    case "star": {
      const pts: [number, number][] = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.4 : 1;
        pts.push([w / 2 + (Math.cos(a) * r * w) / 2, h / 2 + (Math.sin(a) * r * h) / 2 + h * 0.05]);
      }
      return polygon(pts);
    }
    case "arrow":
      return polygon([[0, h * 0.35], [w * 0.68, h * 0.35], [w * 0.68, 0], [w, h / 2], [w * 0.68, h], [w * 0.68, h * 0.65], [0, h * 0.65]]);
    case "heart":
      return `M${f(w / 2)} ${f(h)} C${f(w * -0.15)} ${f(h * 0.55)} ${f(w * 0.05)} ${f(h * -0.12)} ${f(w / 2)} ${f(h * 0.22)} C${f(w * 0.95)} ${f(h * -0.12)} ${f(w * 1.15)} ${f(h * 0.55)} ${f(w / 2)} ${f(h)} Z`;
  }
}

/** Month grid cells laid out in a w × h box: a weekday row, then the weeks. */
export function monthCells(year: number, month: number, w: number, h: number) {
  const cells = buildMonthGrid(year, month);
  const rows = cells.length / 7 + 0.7;
  const cw = w / 7, ch = h / rows;
  return {
    cw,
    ch,
    header: ["M", "T", "W", "T", "F", "S", "S"].map((label, i) => ({ label, x: cw * (i + 0.5), y: ch * 0.35, sunday: i === 6 })),
    days: cells.map((c, i) => ({
      ...c,
      x: cw * (c.weekday + 0.5),
      y: ch * (Math.floor(i / 7) + 1.2),
      holiday: c.inMonth ? holidayOn(year, month, c.day) : undefined,
    })),
  };
}
