/** Printed faces of the 3D proofs. Each face keeps its canvas so edits repaint
 * in place without rebuilding the scene. */
import * as THREE from "three";
import type { Page } from "@/lib/design-model";
import { paintPage, watermark, type ImageCache } from "./paintPage";

export type Face = { texture: THREE.CanvasTexture; paint: (page: Page) => void };

export function makeFace(width: number, height: number, anisotropy: number, images: ImageCache): Face {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return {
    texture,
    paint: (page) => {
      ctx.clearRect(0, 0, width, height);
      paintPage(ctx, page, images);
      watermark(ctx, width, height);
      texture.needsUpdate = true;
    },
  };
}

/** Tileable paper fibre noise used as a roughness and bump map. */
export function paperGrain() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < size * size; i++) {
    const v = 200 + random() * 55;
    image.data.set([v, v, v, 255], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  // Short fibres give the grain a direction, like uncoated stock.
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = "#000";
  for (let i = 0; i < 260; i++) {
    const x = random() * size, y = random() * size, l = 4 + random() * 10;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + l, y + (random() - 0.5) * 3);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

/** Reverse of each calendar page: unprinted stock with a faint notes ruling. */
export function notesTexture(anisotropy: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 500;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f7f5f0";
  ctx.fillRect(0, 0, 600, 500);
  ctx.strokeStyle = "#00000014";
  ctx.lineWidth = 2;
  for (let y = 100; y < 460; y += 35) {
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(552, y);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}
