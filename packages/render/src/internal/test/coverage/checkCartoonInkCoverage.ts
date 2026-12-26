import type {
  IAutoMovieRenderStyleCartoon,
  IAutoMovieRenderStyleInk,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderStyle } from "../../../scene/material/AutoMovieRenderStyle";
import { disposeCartoonStage } from "../../cartoon-drawing/disposeCartoonStage";
import { drawBeautyScene } from "../../film-compositing/drawBeautyScene";

/**
 * Compare linear target pixels against solid swatches and an analytic fold.
 * Both halves are one sheet. The fold turns twice the angle of either half.
 */
export function checkCartoonInkCoverage(): string[] {
  const errors: string[] = [];
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(256, 256);
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(1, 1, 1);
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 3;
  const style: IAutoMovieRenderStyleCartoon = {
    type: "cartoon",
    steps: 2,
    shadow: { r: 0.5, g: 0.5, b: 0.5, a: null, hex: null },
    line: { width: 1 / 64, stroke: 1, color: { r: 0, g: 0, b: 0, a: null, hex: null } },
  };
  const left: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const right: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const red: IAutoMovieRenderStyleInk = {
    color: { r: 1, g: 0, b: 0, a: null, hex: null }, widthScale: 0.5,
  };
  const blue: IAutoMovieRenderStyleInk = {
    color: { r: 0, g: 0, b: 1, a: null, hex: null },
  };
  left.userData.automovieCartoonInk = red;
  right.userData.automovieCartoonInk = blue;
  const sheet: THREE.PlaneGeometry = new THREE.PlaneGeometry(1, 1, 2, 1);
  sheet.addGroup(0, 6, 0);
  sheet.addGroup(6, 6, 1);
  const card: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> =
    new THREE.Mesh(new THREE.PlaneGeometry(1, 1), right);
  const mask: THREE.DataTexture = new THREE.DataTexture(Uint8Array.of(255, 255, 255, 128), 1, 1);
  const ball: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial> =
    new THREE.Mesh(new THREE.SphereGeometry(0.375, 48, 32), new THREE.MeshBasicMaterial());
  ball.position.x = -0.5;
  mask.needsUpdate = true;
  scene.add(new THREE.Mesh(sheet, [left, right]));
  AutoMovieRenderStyle.bind(scene, style);

  function draw(size: number = 256): Uint8Array {
    target.setSize(size, size);
    renderer.setRenderTarget(target);
    drawBeautyScene(renderer, scene, camera);
    const pixels: Uint8Array = new Uint8Array(4 * size);
    renderer.readRenderTargetPixels(target, 0, size / 2, size, 1, pixels);
    return pixels;
  }

  function check(name: string, row: Uint8Array, x: number, swatch: number): void {
    const found: number = ((row[4 * x]! * 256 + row[4 * x + 1]!) * 256) + row[4 * x + 2]!;
    if (swatch !== found)
      errors.push(`${name} at ${x}: expected ${swatch.toString(16)}, found ${found.toString(16)}`);
  }

  try {
    for (const size of [256, 512]) {
      const pixels: Uint8Array = draw(size);
      check("left edge", pixels, size / 4, 0xff0000);
      check("right edge", pixels, 3 * size / 4 - 1, 0x0000ff);
      check("flat seam", pixels, size / 2, 0xffffff);
      // Both inks absorb green. Integrate its loss across the line. Each of
      // the two subpixel endpoints admits at most half a pixel of rounding.
      for (const half of [0, 1]) {
        let coverage: number = 0;
        for (let x: number = half * size / 2; x < (half + 1) * size / 2; ++x)
          coverage += 1 - pixels[4 * x + 1]! / 255;
        const expected: number = size / (half === 0 ? 128 : 64);
        if (Math.abs(coverage - expected) > 1)
          errors.push(`width at ${size} on side ${half}: expected ${expected}, found ${coverage}`);
      }
    }
    red.silhouette = false;
    check("disabled silhouette", draw(), 64, 0xffffff);
    delete red.silhouette;
    right.transparent = true;
    check("opaque neighbour", draw(), 64, 0xff0000);
    right.transparent = false;
    left.map = mask;
    left.needsUpdate = true;
    for (const cut of [0.2, 0.8, 0.2]) {
      left.alphaTest = cut;
      check(`cut at ${cut}`, draw(), 64, cut < 0.5 ? 0xff0000 : 0xffffff);
    }
    left.map = null;
    left.alphaTest = 0;
    left.needsUpdate = true;

    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      sheet.getAttribute("position");
    // Half-spans of 0.5 with falls of 0.25 and 0.5 turn through 53 and
    // 90 degrees, on opposite sides of the default 70 degree threshold.
    for (const fall of [0.25, 0.5, 0]) {
      for (const vertex of [0, 2, 3, 5]) position.setZ(vertex, -fall);
      position.needsUpdate = true;
      const row: Uint8Array = draw();
      if (fall !== 0.5) check("shallow fold", row, 128, 0xffffff);
      else {
        if (row[4 * 128 + 1] !== 0) errors.push("no line on a right-angle fold");
        red.crease = blue.crease = false;
        check("disabled crease", draw(), 128, 0xffffff);
        delete red.crease;
        delete blue.crease;
      }
    }
    scene.add(card);
    check("last coincident face", draw(), 64, 0x0000ff);
    card.position.set(0.5, 0, 0.1);
    check("foreground step", draw(), 128, 0x0000ff);
    blue.depth = false;
    check("disabled step", draw(), 128, 0xffffff);
    scene.background = null;
    const clear: Uint8Array = draw();
    if (clear[4 * 63 + 3] !== 0 || clear[4 * 64 + 3] !== 255)
      errors.push("ink changed background alpha");

    // A curved contour continues beyond the crop. Compare every channel,
    // including the first and last columns, with the same full-gate samples.
    scene.clear();
    scene.add(ball);
    scene.background = new THREE.Color(1, 1, 1);
    for (const size of [256, 512])
      for (const ink of [undefined, red]) {
        ball.material.userData.automovieCartoonInk = ink;
        const x: number = 7 * size / 32;
        const y: number = size / 8;
        const side: number = 3 * size / 4;
        const gate: Uint8Array = new Uint8Array(4 * side * side);
        const tile: Uint8Array = new Uint8Array(gate.length);
        camera.clearViewOffset();
        target.setSize(size, size);
        renderer.setRenderTarget(target);
        drawBeautyScene(renderer, scene, camera);
        renderer.readRenderTargetPixels(target, x, size - y - side, side, side, gate);
        camera.setViewOffset(size, size, x, y, side, side);
        target.setSize(side, side);
        renderer.setRenderTarget(target);
        drawBeautyScene(renderer, scene, camera);
        renderer.readRenderTargetPixels(target, 0, 0, side, side, tile);
        const first: number = tile.findIndex((channel, index) => channel !== gate[index]);
        if (first !== -1)
          errors.push(`crop at ${size}, scale ${ink?.widthScale ?? 1}: byte ${first} differs`);
      }
  } finally {
    disposeCartoonStage(renderer);
    ball.geometry.dispose();
    ball.material.dispose();
    for (const object of [target, sheet, card.geometry, left, right, mask]) object.dispose();
    renderer.dispose();
  }
  return errors;
}
