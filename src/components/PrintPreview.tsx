"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { LayeredArtwork, Page } from "@/lib/design-model";
import { paperGrain } from "./proof/faces";
import { models, type Kit } from "./proof/models";
import { ImageCache } from "./proof/paintPage";

type Props = {
  artwork: LayeredArtwork;
  /** The page being edited; the proof turns to show it. */
  pageId: string;
};
const byId = (a: LayeredArtwork) => Object.fromEntries(a.pages.map((p) => [p.id, p])) as Record<string, Page>;
type Engine = {
  play(on: boolean): void;
  seek(time: number, animate: boolean): void;
  orbit(yaw: number, pitch: number): void;
  zoom(factor: number): void;
  resetView(): void;
  paint(pages: Record<string, Page>): void;
};
const labels: Record<string, string> = {
  card: "business cards",
  brochure: "tri-fold brochure",
  calendar: "desk calendar",
  banner: "roll-up banner",
};
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function PrintPreview(props: Props) {
  const { artwork, pageId } = props;
  const product = artwork.product;
  const host = useRef<HTMLDivElement>(null);
  const scrub = useRef<HTMLInputElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const engine = useRef<Engine | null>(null);
  const latest = useRef(artwork);
  latest.current = artwork;
  const pageTimes = useRef<Record<string, number>>({});
  const [error, setError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [timeline, setTimeline] = useState<{ duration: number; chapters: { label: string; time: number }[] }>({ duration: 1, chapters: [] });

  useEffect(() => {
    const el = host.current;
    const build = models[product] ?? models.card;
    if (!el) return;
    setError(false);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setError(true);
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    // Neutral tone mapping keeps printed hues close to the artwork under studio light.
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-hidden", "true");
    el.appendChild(renderer.domElement);

    const disposables: { dispose(): void }[] = [];
    const images = new ImageCache();
    const kit: Kit = {
      images,
      anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
      grain: paperGrain(),
      track: (item) => {
        disposables.push(item);
        return item;
      },
    };
    disposables.push(kit.grain);
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04).texture;
    scene.environment = environment;
    scene.environmentIntensity = 0.45;
    room.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    const model = build(kit);
    model.paint(byId(latest.current));
    pageTimes.current = model.pageTime;
    setTimeline({ duration: model.duration, chapters: model.chapters });

    // Turntable: the product and its floor turn together under fixed studio lights.
    const viewer = new THREE.Group();
    const floorGeo = new THREE.PlaneGeometry(30, 30);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.2 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = model.floorY - 0.002;
    floor.receiveShadow = true;
    disposables.push(floorGeo, floorMat);
    viewer.add(model.root, floor);
    scene.add(viewer, new THREE.HemisphereLight(0xffffff, 0xd9d4ca, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(-3.5, 7, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = key.shadow.camera.bottom = -5;
    key.shadow.camera.right = key.shadow.camera.top = 5;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 25;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 6;
    const fill = new THREE.DirectionalLight(0xfff4e8, 0.55);
    fill.position.set(5, 2, 4);
    const rim = new THREE.DirectionalLight(0xffffff, 0.7);
    rim.position.set(0, 4, -6);
    scene.add(key, fill, rim);

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let t = reduced.matches ? (model.pageTime[pageId] ?? 0) : 0;
    let playingNow = !reduced.matches;
    let tween: { from: number; to: number; start: number } | null = null;
    let yaw = 0, pitch = 0.16, velocityYaw = 0, velocityPitch = 0;
    let zoom = 1, targetZoom = 1;
    const look = { center: model.frame.center.clone(), height: model.frame.height, width: model.frame.width };
    let frame = 0, previous = 0, visible = true, dragging = false;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    setPlaying(playingNow);
    model.update(t);

    const place = (snap: boolean) => {
      const k = snap ? 1 : 0.08;
      look.center.lerp(model.frame.center, k);
      look.height = THREE.MathUtils.lerp(look.height, model.frame.height, k);
      look.width = THREE.MathUtils.lerp(look.width, model.frame.width, k);
      const half = THREE.MathUtils.degToRad(camera.fov / 2);
      const distance = (Math.max(look.height, look.width / camera.aspect) / (2 * Math.tan(half))) * 1.15 * zoom;
      camera.position.set(look.center.x, look.center.y + Math.sin(pitch) * distance, look.center.z + Math.cos(pitch) * distance);
      camera.lookAt(look.center);
    };
    const syncScrub = () => {
      if (scrub.current) {
        scrub.current.value = String(t);
        scrub.current.setAttribute("aria-valuetext", `${fmt(t)} of ${fmt(model.duration)}`);
      }
      if (clock.current) clock.current.textContent = fmt(t);
    };
    const settled = () =>
      !playingNow && !tween && !dragging && Math.abs(velocityYaw) < 1e-4 && Math.abs(velocityPitch) < 1e-4 &&
      Math.abs(zoom - targetZoom) < 1e-3 && look.center.distanceTo(model.frame.center) < 1e-3 && Math.abs(look.height - model.frame.height) < 1e-3;
    const tick = (now: number) => {
      frame = 0;
      if (!visible || document.hidden) return;
      const dt = previous ? Math.min(now - previous, 50) / 1000 : 0;
      previous = now;
      if (tween) {
        const k = Math.min(1, (now - tween.start) / 650);
        t = tween.from + (tween.to - tween.from) * (1 - Math.pow(1 - k, 3));
        if (k >= 1) tween = null;
      } else if (playingNow) t = (t + dt) % model.duration;
      model.update(t);
      if (!dragging && !reduced.matches) {
        yaw += velocityYaw;
        pitch = THREE.MathUtils.clamp(pitch + velocityPitch, -0.2, 0.75);
        velocityYaw *= 0.92;
        velocityPitch *= 0.88;
      }
      viewer.rotation.y = yaw;
      zoom = THREE.MathUtils.lerp(zoom, targetZoom, 0.18);
      place(false);
      renderer.render(scene, camera);
      syncScrub();
      if (settled()) previous = 0;
      else frame = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const resize = () => {
      const width = Math.max(el.clientWidth, 1), height = Math.max(el.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      place(true);
      renderer.render(scene, camera);
    };
    const play = (on: boolean) => {
      playingNow = on;
      tween = null;
      setPlaying(on);
      previous = 0;
      kick();
    };
    engine.current = {
      play,
      seek(time, animate) {
        playingNow = false;
        setPlaying(false);
        const to = Math.max(0, Math.min(model.duration, time));
        if (animate && !reduced.matches) tween = { from: t, to, start: performance.now() };
        else {
          tween = null;
          t = to;
        }
        kick();
      },
      orbit(dYaw, dPitch) {
        yaw += dYaw;
        pitch = THREE.MathUtils.clamp(pitch + dPitch, -0.2, 0.75);
        kick();
      },
      zoom(factor) {
        targetZoom = THREE.MathUtils.clamp(targetZoom * factor, 0.55, 1.8);
        kick();
      },
      resetView() {
        yaw = velocityYaw = velocityPitch = 0;
        pitch = 0.16;
        targetZoom = 1;
        kick();
      },
      paint(pages) {
        model.paint(pages);
        kick();
      },
    };

    const down = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId);
      dragging = true;
      velocityYaw = velocityPitch = 0;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
      kick();
    };
    const move = (e: PointerEvent) => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) targetZoom = THREE.MathUtils.clamp(targetZoom * (pinch / distance), 0.55, 1.8);
        pinch = distance;
        return;
      }
      velocityYaw = (e.clientX - last.x) * 0.006;
      velocityPitch = (e.clientY - last.y) * 0.003;
      yaw += velocityYaw;
      pitch = THREE.MathUtils.clamp(pitch + velocityPitch, -0.2, 0.75);
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      pinch = 0;
      dragging = pointers.size > 0;
      kick();
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      targetZoom = THREE.MathUtils.clamp(targetZoom * Math.exp(e.deltaY * 0.0012), 0.55, 1.8);
      kick();
    };
    const dblclick = () => engine.current?.resetView();
    const visibility = () => {
      previous = 0;
      kick();
    };
    const contextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frame);
      frame = 0;
      setError(true);
    };
    const motionChanged = () => {
      if (reduced.matches) play(false);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("dblclick", dblclick);
    renderer.domElement.addEventListener("webglcontextlost", contextLost);
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", motionChanged);
    // Stop drawing while the proof is scrolled out of view.
    // Photos arrive after the first paint; repaint the faces as each one loads.
    const stopImages = images.onLoad(() => {
      model.paint(byId(latest.current));
      kick();
    });
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      previous = 0;
      kick();
    });
    seen.observe(el);
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    kick();
    return () => {
      cancelAnimationFrame(frame);
      stopImages();
      observer.disconnect();
      seen.disconnect();
      engine.current = null;
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("dblclick", dblclick);
      renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", motionChanged);
      disposables.forEach((d) => d.dispose());
      environment.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [product]);

  // Edits repaint the printed faces in place (debounced); the motion carries on.
  useEffect(() => {
    const timer = setTimeout(() => engine.current?.paint(byId(artwork)), 120);
    return () => clearTimeout(timer);
  }, [artwork]);

  // Choosing a page in the editor turns the proof to that page.
  const firstPage = useRef(true);
  useEffect(() => {
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    const time = pageTimes.current[pageId];
    if (time !== undefined) engine.current?.seek(time, true);
  }, [pageId]);

  const name = labels[product] ?? "print";
  return (
    <div className="proof-scene">
      <div
        ref={host}
        className="three-preview"
        role="group"
        tabIndex={0}
        aria-roledescription="3D proof"
        aria-label={`Interactive 3D proof of your ${name}`}
        aria-describedby={error ? undefined : "proof-instructions"}
        onKeyDown={(e) => {
          const e3 = engine.current;
          if (!e3) return;
          const keys: Record<string, () => void> = {
            ArrowLeft: () => e3.orbit(-0.15, 0),
            ArrowRight: () => e3.orbit(0.15, 0),
            ArrowUp: () => e3.orbit(0, -0.08),
            ArrowDown: () => e3.orbit(0, 0.08),
            "+": () => e3.zoom(0.9),
            "=": () => e3.zoom(0.9),
            "-": () => e3.zoom(1.1),
            Home: () => e3.resetView(),
            " ": () => e3.play(!playing),
          };
          if (keys[e.key]) {
            e.preventDefault();
            keys[e.key]();
          }
        }}
      />
      {error ? (
        <div className="proof-fallback" role="status">
          <strong>Your 2D proof is ready.</strong>
          <p>This device can’t display the 3D preview. Choose 2D editor above to continue.</p>
        </div>
      ) : (
        <div className="proof-dock">
          <div className="proof-row">
            <button
              type="button"
              className="icon-button proof-play"
              aria-label={playing ? "Pause animation" : "Play animation"}
              title={playing ? "Pause (Space)" : "Play (Space)"}
              onClick={() => engine.current?.play(!playing)}
            >
              {playing ? <Pause size={17} /> : <Play size={17} />}
            </button>
            <input
              ref={scrub}
              type="range"
              className="proof-scrub"
              min={0}
              max={timeline.duration}
              step={0.01}
              defaultValue={0}
              aria-label="Animation position"
              onInput={(e) => engine.current?.seek(Number(e.currentTarget.value), false)}
            />
            <span className="proof-clock" ref={clock} aria-hidden="true">0:00</span>
            <button type="button" className="icon-button" aria-label="Zoom out" title="Zoom out (−)" onClick={() => engine.current?.zoom(1.15)}>
              <ZoomOut size={17} />
            </button>
            <button type="button" className="icon-button" aria-label="Zoom in" title="Zoom in (+)" onClick={() => engine.current?.zoom(0.87)}>
              <ZoomIn size={17} />
            </button>
            <button type="button" className="icon-button" aria-label="Reset view" title="Reset view (Home)" onClick={() => engine.current?.resetView()}>
              <RotateCcw size={17} />
            </button>
          </div>
          <div className="proof-row proof-chapters" role="group" aria-label="Jump to">
            {timeline.chapters.map((c) => (
              <button type="button" key={c.label} className="chip" onClick={() => engine.current?.seek(c.time, true)}>
                {c.label}
              </button>
            ))}
            <span id="proof-instructions" className="proof-hint">Drag to turn · scroll or pinch to zoom · double-click to reset</span>
          </div>
        </div>
      )}
    </div>
  );
}
