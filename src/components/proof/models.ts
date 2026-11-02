/** Product models for the 3D proof. Every model is driven by a timeline
 * position `t` (seconds): update(t) poses the whole scene deterministically,
 * so autoplay, scrubbing and chapter jumps all share one code path. */
import * as THREE from "three";
import type { Page } from "@/lib/design-model";
import { makeFace, notesTexture, type Face } from "./faces";
import type { ImageCache } from "./paintPage";

export type Model = {
  root: THREE.Group;
  duration: number;
  chapters: { label: string; time: number }[];
  /** Timeline position that best shows each design page. */
  pageTime: Record<string, number>;
  /** Box the camera keeps in view, centred on `center`. Models may change it
   * over the timeline; the camera eases towards it. */
  frame: { center: THREE.Vector3; width: number; height: number };
  floorY: number;
  update(t: number): void;
  paint(pages: Record<string, Page>): void;
};
export type Kit = {
  anisotropy: number;
  images: ImageCache;
  grain: THREE.Texture;
  /** Registers anything disposable so the scene can release GPU memory. */
  track<T extends { dispose(): void }>(item: T): T;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/** Eased 0→1 progress of `t` through the window [a, b]. */
const span = (t: number, a: number, b: number) => ease(clamp01((t - a) / (b - a)));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

function paper(kit: Kit, map?: THREE.Texture, extra: THREE.MeshStandardMaterialParameters = {}) {
  return kit.track(
    new THREE.MeshStandardMaterial({
      map: map ?? null,
      color: map ? 0xffffff : 0xf3f0e9,
      roughness: 0.8,
      roughnessMap: kit.grain,
      bumpMap: kit.grain,
      bumpScale: 0.3,
      ...extra,
    }),
  );
}
function face(kit: Kit, w: number, h: number): Face {
  const f = makeFace(w, h, kit.anisotropy, kit.images);
  kit.track(f.texture);
  return f;
}
/** One texture view per panel of a folded sheet. */
function slices(kit: Kit, sheet: Face, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const tex = i === 0 ? sheet.texture : kit.track(sheet.texture.clone());
    tex.repeat.set(1 / count, 1);
    tex.offset.set(i / count, 0);
    return tex;
  });
}
function shadowed<T extends THREE.Object3D>(o: T) {
  o.traverse((x) => {
    if ((x as THREE.Mesh).isMesh) x.castShadow = x.receiveShadow = true;
  });
  return o;
}
function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}
/** ShapeGeometry UVs are in shape units; map them onto the 0–1 artwork. */
function normaliseUV(g: THREE.BufferGeometry, w: number, h: number) {
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  uv.needsUpdate = true;
  return g;
}

type Key = { t: number; p: [number, number, number]; r: [number, number, number] };
function keyframes(keys: Key[], t: number, target: THREE.Object3D) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  const k = span(t, a.t, b.t);
  target.position.set(mix(a.p[0], b.p[0], k), mix(a.p[1], b.p[1], k), mix(a.p[2], b.p[2], k));
  target.rotation.set(mix(a.r[0], b.r[0], k), mix(a.r[1], b.r[1], k), mix(a.r[2], b.r[2], k));
}

/** Business cards: the top card lifts off a stack, turns to show both sides, and settles back. */
export function businessCard(kit: Kit): Model {
  const w = 3.2, h = w / 1.75, depth = 0.03, floorY = -1.25, count = 9;
  const shape = roundedRect(w, h, 0.09);
  const body = kit.track(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 }));
  body.translate(0, 0, -depth / 2);
  const plate = kit.track(normaliseUV(new THREE.ShapeGeometry(shape, 8), w, h));
  const front = face(kit, 1400, 800), back = face(kit, 1400, 800);
  const edge = paper(kit, undefined, { color: 0xf1ede4 });
  // Matte-laminated faces: a little smoother than raw board.
  const frontMat = paper(kit, front.texture, { roughness: 0.62, bumpScale: 0.12 });
  const backMat = paper(kit, back.texture, { roughness: 0.62, bumpScale: 0.12 });
  const card = () => {
    const g = new THREE.Group();
    const f = new THREE.Mesh(plate, frontMat), b = new THREE.Mesh(plate, backMat);
    f.position.z = depth / 2 + 0.0006;
    b.position.z = -depth / 2 - 0.0006;
    b.rotation.y = Math.PI;
    g.add(new THREE.Mesh(body, edge), f, b);
    return shadowed(g);
  };
  const root = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const c = card();
    c.rotation.set(-Math.PI / 2, 0, Math.sin(i * 12.9) * 0.025);
    c.position.set(Math.sin(i * 7.1) * 0.012, floorY + depth / 2 + i * depth, Math.cos(i * 3.7) * 0.012);
    root.add(c);
  }
  const hero = card();
  hero.rotation.order = "YXZ";
  root.add(hero);
  const top = floorY + depth / 2 + count * depth;
  const flat: [number, number, number] = [-Math.PI / 2, 0.05, 0];
  const keys: Key[] = [
    { t: 0, p: [0, top, 0], r: flat },
    { t: 0.6, p: [0, top, 0], r: flat },
    { t: 2.0, p: [0, 0.3, 0.7], r: [-0.12, -0.32, 0.02] },
    { t: 3.6, p: [0.05, 0.36, 0.7], r: [-0.08, 0.28, -0.02] },
    { t: 4.8, p: [0, 0.52, 0.7], r: [-0.14, Math.PI - 0.28, 0] },
    { t: 6.4, p: [-0.05, 0.36, 0.7], r: [-0.08, Math.PI + 0.3, 0.02] },
    { t: 7.6, p: [0, 0.3, 0.7], r: [-0.12, Math.PI * 2 - 0.32, 0] },
    { t: 9.0, p: [0, top, 0], r: [flat[0], Math.PI * 2 + 0.05, 0] },
    { t: 9.8, p: [0, top, 0], r: [flat[0], Math.PI * 2 + 0.05, 0] },
  ];
  return {
    root,
    duration: 9.8,
    chapters: [{ label: "Stack", time: 0.3 }, { label: "Front", time: 2.8 }, { label: "Back", time: 5.6 }],
    pageTime: { front: 2.8, back: 5.6 },
    frame: { center: new THREE.Vector3(0, -0.15, 0), width: 4.4, height: 3.3 },
    floorY,
    update(t) {
      keyframes(keys, t, hero);
      // A held card never sits perfectly still.
      const lifted = clamp01((hero.position.y - top) / (0.3 - top));
      hero.position.y += Math.sin(t * 2.1) * 0.022 * lifted;
      hero.rotation.z += Math.sin(t * 1.3) * 0.014 * lifted;
    },
    paint(pages) {
      front.paint(pages.front);
      back.paint(pages.back);
    },
  };
}

/** Tri-fold brochure: the cover and flap unfold to the inside spread, fold shut, then it turns to the back cover. */
export function brochure(kit: Kit): Model {
  const h = 2.9, pw = (h * 99) / 210, floorY = -1.85;
  const plane = kit.track(new THREE.PlaneGeometry(pw, h));
  // Each flat sheet is one canvas; panels show their third of it.
  const outsideSheet = face(kit, 2100, 1485), insideSheet = face(kit, 2100, 1485);
  const outside = slices(kit, outsideSheet, 3), inside = slices(kit, insideSheet, 3);
  const coated = { roughness: 0.55, bumpScale: 0.1 };
  const panel = (inside: THREE.Texture, outside: THREE.Texture) => {
    const g = new THREE.Group();
    const a = new THREE.Mesh(plane, paper(kit, inside, coated)), b = new THREE.Mesh(plane, paper(kit, outside, coated));
    a.position.z = 0.0008;
    b.position.z = -0.0008;
    b.rotation.y = Math.PI;
    g.add(a, b);
    return shadowed(g);
  };
  const root = new THREE.Group();
  // Seen from outside, the sheet reads flap | back cover | front cover.
  const middle = panel(inside[1], outside[1]);
  const left = new THREE.Group(), right = new THREE.Group();
  const l = panel(inside[0], outside[2]), r = panel(inside[2], outside[0]);
  l.position.x = -pw / 2;
  r.position.x = pw / 2;
  left.position.x = -pw / 2;
  right.position.x = pw / 2;
  left.add(l);
  right.add(r);
  root.add(middle, left, right);
  root.rotation.x = -0.05;
  return {
    root,
    duration: 13.8,
    chapters: [{ label: "Cover", time: 0.7 }, { label: "Flap", time: 3.3 }, { label: "Inside", time: 6.4 }, { label: "Back", time: 11.9 }],
    pageTime: { outside: 0.7, inside: 6.4 },
    frame: { center: new THREE.Vector3(0, 0, 0), width: pw * 3.3, height: h * 1.12 },
    floorY,
    update(t) {
      const openLeft = span(t, 1.4, 2.8) - span(t, 8.8, 10.0);
      const openRight = span(t, 3.8, 5.2) - span(t, 7.6, 8.8);
      // A real tri-fold never lies dead flat; the creases keep a slight angle.
      left.rotation.y = mix(Math.PI, 0.16, openLeft);
      right.rotation.y = mix(-Math.PI, -0.16, openRight);
      // Folded panels stack in front of the middle panel without touching it.
      left.position.z = 0.014 * (1 - openLeft);
      right.position.z = 0.007 * (1 - openRight);
      root.rotation.y = -0.22 + 0.07 * Math.sin(t * 0.6) + Math.PI * span(t, 10, 11.2) + Math.PI * span(t, 12.6, 13.8);
      root.position.y = 0.035 * Math.sin(t * 1.1);
    },
    paint(pages) {
      outsideSheet.paint(pages.outside);
      insideSheet.paint(pages.inside);
      [...outside, ...inside].forEach((s) => (s.needsUpdate = true));
    },
  };
}

/** Desk calendar: tent stand, wire-O binding and pages that curl over the top through the year. */
export function deskCalendar(kit: Kit): Model {
  const w = 3.0, h = 2.5, lean = 0.32, apex = 1.15, board = h + 0.16;
  const floorY = apex - board * Math.cos(lean);
  const pageIds = ["cover", ...Array.from({ length: 12 }, (_, m) => `m${m}`)];
  const pageFaces = pageIds.map(() => face(kit, 1024, 853));
  const notes = kit.track(notesTexture(kit.anisotropy));
  const backPrint = face(kit, 1024, 853);
  const root = new THREE.Group();
  // Tent stand: two boards meeting at the binding.
  const boardGeo = kit.track(new THREE.BoxGeometry(w + 0.14, board, 0.035));
  boardGeo.translate(0, -board / 2, 0);
  const boardMat = kit.track(new THREE.MeshStandardMaterial({ color: 0x2c2c2e, roughness: 0.92, bumpMap: kit.grain, bumpScale: 0.4 }));
  const frontBoard = new THREE.Group(), backBoard = new THREE.Group();
  frontBoard.position.y = backBoard.position.y = apex;
  frontBoard.rotation.x = -lean;
  backBoard.rotation.x = lean;
  const fb = new THREE.Mesh(boardGeo, boardMat), bb = new THREE.Mesh(boardGeo, boardMat);
  fb.position.z = -0.025;
  bb.position.z = 0.025;
  const printGeo = kit.track(new THREE.PlaneGeometry(w, h));
  printGeo.translate(0, -h / 2 - 0.07, 0);
  const print = new THREE.Mesh(printGeo, paper(kit, backPrint.texture, { roughness: 0.6 }));
  print.position.z = 0.006;
  print.rotation.y = Math.PI;
  frontBoard.add(fb);
  backBoard.add(bb, print);
  // Wire-O loops along the top edge.
  const ringGeo = kit.track(new THREE.TorusGeometry(0.08, 0.009, 8, 28, Math.PI * 1.75));
  const metal = kit.track(new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: 0.95, roughness: 0.28 }));
  for (let i = 0; i < 17; i++) {
    const holder = new THREE.Group(), ring = new THREE.Mesh(ringGeo, metal);
    ring.rotation.z = -0.375 * Math.PI;
    holder.rotation.y = Math.PI / 2;
    holder.position.set(-w * 0.45 + (w * 0.9 * i) / 16, apex - 0.015, 0);
    holder.add(ring);
    root.add(holder);
  }
  // Pages hang from the binding; each has its own geometry so the turning page can curl.
  const pages = pageFaces.map((f) => {
    const geo = kit.track(new THREE.PlaneGeometry(w, h, 1, 18));
    geo.translate(0, -h / 2 - 0.07, 0);
    const base = Float32Array.from(geo.attributes.position.array as Float32Array);
    const pivot = new THREE.Group(), leaf = new THREE.Group();
    pivot.position.y = apex;
    leaf.add(new THREE.Mesh(geo, paper(kit, f.texture, { roughness: 0.7 })), new THREE.Mesh(geo, paper(kit, notes, { side: THREE.BackSide })));
    pivot.add(leaf);
    root.add(shadowed(pivot));
    return { geo, base, pivot, leaf, curl: 0 };
  });
  root.add(shadowed(frontBoard), shadowed(backBoard));
  const flips = pages.length - 1;
  const flipAt = (i: number) => 1.6 + i * 2.1;
  const backAt = (i: number) => 27.6 + (flips - 1 - i) * 0.2;
  const bend = (p: (typeof pages)[number], curl: number) => {
    if (Math.abs(curl - p.curl) < 1e-4) return;
    p.curl = curl;
    const pos = p.geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const s = clamp01(-p.base[i * 3 + 1] / (h + 0.07));
      pos.setZ(i, curl * 0.5 * s * s);
    }
    pos.needsUpdate = true;
    p.geo.computeVertexNormals();
  };
  const rest = { y: -0.12, height: apex - floorY + 0.5 };
  const frame = { center: new THREE.Vector3(0, rest.y, 0), width: w * 1.35, height: rest.height };
  return {
    root,
    duration: 36.5,
    chapters: [{ label: "Cover", time: 0.8 }, { label: "January", time: 3.2 }, { label: "June", time: 13.7 }, { label: "December", time: 26.3 }, { label: "Back", time: 33.4 }],
    pageTime: {
      cover: 0.8,
      back: 33.4,
      ...Object.fromEntries(pageIds.slice(1).map((id, m) => [id, flipAt(m) + 1.6])),
    },
    frame,
    floorY,
    update(t) {
      let lift = 0;
      pages.forEach((p, i) => {
        let angle = -lean, curl = 0, turned = 0;
        if (i < flips) {
          const forward = clamp01((t - flipAt(i)) / 1.1), reverse = clamp01((t - backAt(i)) / 0.7);
          if (reverse > 0) {
            angle = mix(lean - Math.PI * 2, -lean, ease(reverse));
            curl = Math.sin(reverse * Math.PI);
            turned = 1 - ease(reverse);
          } else {
            angle = mix(-lean, lean - Math.PI * 2, ease(forward));
            // The free edge trails the turn.
            curl = -Math.sin(forward * Math.PI);
            turned = ease(forward);
          }
        }
        p.pivot.rotation.x = angle;
        // Unturned pages stack outward on the front board, turned ones on the back.
        p.leaf.position.z = mix(0.002 + 0.003 * (pages.length - i), -(0.002 + 0.003 * (i + 1)), turned);
        bend(p, curl);
        // How far the page's free edge rises above the binding (0–1).
        lift = Math.max(lift, clamp01(-Math.cos(angle)));
      });
      // A turning page rises a full page above the binding; pull back to keep it in view.
      frame.center.y = mix(rest.y, 0.85, lift);
      frame.height = mix(rest.height, apex + h + 0.3 - floorY, lift);
      root.rotation.y = -0.32 + 0.1 * Math.sin(t * 0.4) + Math.PI * span(t, 31.3, 32.6) + Math.PI * span(t, 34.4, 35.7);
    },
    paint(pages) {
      pageFaces.forEach((f, i) => f.paint(pages[pageIds[i]]));
      backPrint.paint(pages.back);
    },
  };
}

/** Roll-up banner: the graphic pulls up out of the cassette, settles, turns, and retracts. */
export function rollUpBanner(kit: Kit): Model {
  const w = 1.7, h = w / 0.55, floorY = -1.72, baseTop = floorY + 0.16;
  const art = face(kit, 1000, 1818);
  art.texture.wrapT = THREE.ClampToEdgeWrapping;
  const root = new THREE.Group();
  const metal = kit.track(new THREE.MeshStandardMaterial({ color: 0xd4d6db, metalness: 0.9, roughness: 0.32 }));
  const dark = kit.track(new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.6 }));
  const cassette = new THREE.Mesh(kit.track(new THREE.CapsuleGeometry(0.075, w + 0.06, 6, 16)), metal);
  cassette.rotation.z = Math.PI / 2;
  cassette.position.y = floorY + 0.085;
  const capGeo = kit.track(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 20));
  const caps = [-1, 1].map((s) => {
    const c = new THREE.Mesh(capGeo, dark);
    c.rotation.z = Math.PI / 2;
    c.position.set(s * (w / 2 + 0.09), floorY + 0.085, 0);
    return c;
  });
  const footGeo = kit.track(new THREE.BoxGeometry(0.05, 0.02, 0.55));
  const feet = [-1, 1].map((s) => {
    const f = new THREE.Mesh(footGeo, metal);
    f.position.set(s * (w / 2 - 0.1), floorY + 0.01, 0);
    return f;
  });
  const poleGeo = kit.track(new THREE.CylinderGeometry(0.012, 0.012, 1, 12));
  poleGeo.translate(0, 0.5, 0);
  const pole = new THREE.Mesh(poleGeo, metal);
  pole.position.set(0, baseTop, -0.07);
  const rail = new THREE.Mesh(kit.track(new THREE.BoxGeometry(w + 0.04, 0.045, 0.045)), metal);
  const graphicGeo = kit.track(new THREE.PlaneGeometry(w, h));
  graphicGeo.translate(0, h / 2, 0);
  const graphic = new THREE.Group();
  graphic.position.y = baseTop;
  graphic.add(
    new THREE.Mesh(graphicGeo, paper(kit, art.texture, { roughness: 0.55, bumpScale: 0.08 })),
    new THREE.Mesh(graphicGeo, paper(kit, undefined, { side: THREE.BackSide, color: 0xe9e7e1 })),
  );
  root.add(shadowed(graphic), shadowed(cassette), ...caps.map(shadowed), ...feet.map(shadowed), shadowed(pole), shadowed(rail));
  return {
    root,
    duration: 12,
    chapters: [{ label: "Rolled", time: 0.3 }, { label: "Unrolled", time: 5.0 }],
    pageTime: { front: 5.0 },
    frame: { center: new THREE.Vector3(0, 0, 0), width: 2.7, height: h + 0.5 },
    floorY,
    update(t) {
      const p = Math.max(0.015, span(t, 0.8, 3.2) - span(t, 9.5, 11.3));
      // Only the pulled-out part shows, and it shows the top of the artwork first.
      graphic.scale.y = p;
      art.texture.repeat.y = p;
      art.texture.offset.y = 1 - p;
      pole.scale.y = h * p + 0.01;
      rail.position.y = baseTop + h * p + 0.02;
      // The rail settles with a small damped wobble once it locks onto the pole.
      const since = t - 3.2;
      graphic.rotation.x = since > 0 && since < 3 ? Math.exp(-since * 2.2) * Math.sin(since * 13) * 0.025 : 0;
      rail.rotation.x = graphic.rotation.x;
      root.rotation.y = mix(-0.4, 0.4, span(t, 3.4, 9.3)) + 0.03 * Math.sin(t * 0.9);
    },
    paint(pages) {
      art.paint(pages.front);
    },
  };
}

export const models: Record<string, (kit: Kit) => Model> = {
  card: businessCard,
  brochure,
  calendar: deskCalendar,
  banner: rollUpBanner,
};
