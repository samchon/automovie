import {
  AutoMovieRenderPass,
  AutoMovieRenderSceneRenderMode,
  AutoMovieRenderWindBend,
} from "@automovie/render";
import * as THREE from "three";

const modes = ["beauty", "mask", "normal", "depth", "clay"] as const;
type Mode = typeof modes[number];
type Frame = Map<Mode, Uint8Array>;
const size = 256;

/** Look through the left half of a moving card at a second, darker clay surface. */
export function checkCutout(): void {
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setSize(size, size);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 2;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0);
  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(0, 0, 1);
  const map = new THREE.DataTexture(Uint8Array.of(255, 255, 255, 127, 255, 255, 255, 128), 2, 1);
  map.needsUpdate = true;
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.75),
    new THREE.MeshBasicMaterial({ color: 0xff0000, map, alphaTest: 0.5 }));
  front.name = "card";
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({ color: 0x00ff00 }));
  back.name = "wall";
  back.position.z = -1;
  const normals = back.geometry.getAttribute("normal");
  for (let i = 0; i < normals.count; ++i) normals.setXYZ(i, 0, 0.8, 0.6);
  scene.add(front, back, light);
  const wind = AutoMovieRenderWindBend.prepare({
    wind: { mean: { x: 4, y: 0, z: 0 }, gusts: { intensity: 0.25, length: 3, seed: "crown" } },
    plates: [{ mesh: front, beam: {
      length: 0.75, radius: 0.02, tip: 0.02, stiffness: 2e7, density: 900,
      area: 0.375, damping: 0.3, drag: 1,
    } }],
  });
  try {
    const colors = AutoMovieRenderPass.list().find((pass) => pass.id === "mask")
      ?.report?.(scene, {}).maskColors;
    function mask(name: string): number {
      const hex = colors?.find(({ address }) => address === name)?.color;
      if (!hex) throw new Error("Missing mask for " + name);
      return Number.parseInt(hex.slice(1), 16);
    }
    const card = mask(front.name);
    const wall = mask(back.name);
    if (!card || !wall || card === wall) throw new Error("Mask must distinguish both surfaces and clear");
    const gl = renderer.getContext();
    const frames = new Map<number, Frame>();
    for (const second of [0, 1.25, 0.6, 1.25, 0, 0.6]) {
      wind.apply(second);
      const prior = frames.get(second);
      const frame: Frame = new Map();
      for (const mode of prior ? [...modes].reverse() : modes) {
        const pass = AutoMovieRenderSceneRenderMode.apply(scene, mode, { depthRange: 4 });
        try {
          renderer.render(scene, camera);
          const pixels = new Uint8Array(size * size * 4);
          gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          if (gl.getError() !== gl.NO_ERROR) throw new Error("Read failed for " + mode);
          if (prior && !equal(pixels, prior.get(mode)!))
            throw new Error(`${mode} changed after seeking back to ${second} s`);
          frame.set(mode, pixels);
        } finally {
          pass.restore();
        }
      }
      checkSurfaces(frame, second, card, wall);
      frames.set(second, frame);
    }
    for (const mode of modes)
      if ([...frames.values()].every((frame) => equal(frame.get(mode)!, frames.get(0)!.get(mode)!)))
        throw new Error("The gust never moved the card in " + mode);
  } finally {
    wind.dispose();
    front.material.dispose();
    back.material.dispose();
    front.geometry.dispose();
    back.geometry.dispose();
    map.dispose();
    renderer.dispose();
  }
}

function equal(a: Uint8Array, b: Uint8Array): boolean {
  return a.every((value, index) => value === b[index]);
}

function checkSurfaces(frame: Frame, second: number, card: number, wall: number): void {
  // The wind turns the card in the image plane about (128, 80). Clay draws
  // the whole 64 by 96 rectangle. Its centre gives the direction to the tip.
  const clay = frame.get("clay")!;
  const rear = clay[4 * (32 * size + 32)]!;
  if (!rear || clay[0]) throw new Error("Expected a lit wall and black background in clay");
  let count = 0;
  let xSum = 0;
  let ySum = 0;
  for (let i = 0; i < size * size; ++i)
    if (clay[4 * i]! > rear + 1) {
      ++count;
      xSum += i % size + 0.5 - 128;
      ySum += Math.floor(i / size) + 0.5 - 80;
    }
  // A strip one pixel wide along the perimeter covers raster rounding.
  if (Math.abs(count - 64 * 96) > 2 * (64 + 96))
    throw new Error(`Clay drew ${count} card pixels at ${second} s`);
  const length = Math.hypot(xSum, ySum);
  if (Math.abs(length / count - 48) > 1) throw new Error("Clay lost the anchored card centre");
  const sin = xSum / length;
  const cos = ySum / length;
  for (let y = 0; y < size; ++y)
    for (let x = 0; x < size; ++x) {
      const offset = 4 * (y * size + x);
      const dx = x + 0.5 - 128;
      const dy = y + 0.5 - 80;
      const u = dx * cos - dy * sin;
      const v = dx * sin + dy * cos;
      // Exclude the two-pixel strip around projected edges and the texel seam.
      if (Math.abs(Math.abs(u) - 32) < 2 || Math.abs(v) < 2 || Math.abs(v - 96) < 2 || Math.abs(u) < 2)
        continue;
      const inside = Math.abs(u) < 32 && v > 0 && v < 96;
      const clear = x < 16 || x >= 240 || y < 16 || y >= 240;
      const front = inside && u > 0;
      const shade = clay[offset]!;
      if (clear ? shade !== 0 : inside ? shade <= rear + 1 : Math.abs(shade - rear) > 1)
        throw new Error(`Wrong clay surface at (${x}, ${y}) at ${second} s`);
      check("beauty", front ? 0xff0000 : 0x00ff00);
      check("mask", front ? card : wall);
      // View-space normals map from [-1, 1] to [0, 1]. Depth is 1 - metres / 4.
      check("normal", front ? 0x8080ff : 0x80e6cc);
      check("depth", front ? 0x808080 : 0x404040);
      function check(mode: Mode, rgb: number): void {
        const pixels = frame.get(mode)!;
        for (let i = 0; i < 3; ++i) {
          const value = clear ? 0 : (rgb >> (16 - 8 * i)) & 255;
          // The drawing buffer rounds each normalized channel to one byte.
          if (Math.abs(pixels[offset + i]! - value) > 1)
            throw new Error(`${mode} at (${x}, ${y}) at ${second} s, channel ${i} expected ${value}, got ${pixels[offset + i]}`);
        }
      }
    }
}
