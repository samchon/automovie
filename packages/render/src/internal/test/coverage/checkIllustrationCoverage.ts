import { AutoMovieFilmLighting } from "@automovie/film";
import type {
  IAutoMovieColor,
  IAutoMovieLight,
  IAutoMovieMaterial,
  IAutoMovieRenderStyleIllustration,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderMaterial } from "../../../scene/material/AutoMovieRenderMaterial";
import { AutoMovieRenderStyle } from "../../../scene/material/AutoMovieRenderStyle";
import { buildLight } from "../../environment-lighting/buildLight";
import { drawBeautyScene } from "../../film-compositing/drawBeautyScene";

/**
 * Inspect raw linear RGBA on a labelled hemisphere and a sheet. Keep the
 * same projection for the full and cropped prints, including a partial cell.
 */
export function checkIllustrationCoverage(
  renderer: THREE.WebGLRenderer,
  errors: string[],
): void {
  const size: number = 128;
  const full: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(size, size);
  const crop: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(61, 53);
  const before: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const clear: THREE.Color = renderer.getClearColor(new THREE.Color());
  const alpha: number = renderer.getClearAlpha();
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 3;
  const sphere: THREE.SphereGeometry = new THREE.SphereGeometry(1, 96, 48);
  const sheet: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 2);
  const white: IAutoMovieColor = { r: 1, g: 1, b: 1, a: null, hex: null };
  const grey: IAutoMovieColor = { ...white, r: 0.5, g: 0.5, b: 0.5 };
  const black: IAutoMovieColor = { ...white, r: 0, g: 0, b: 0 };
  const base: IAutoMovieMaterial = {
    id: "paint", name: null, baseColor: white, baseColorTexture: null,
    metallic: 0, roughness: 1, opacity: 1, emissive: null,
  };
  const key: IAutoMovieLight = {
    type: "directional", id: "key", color: white, intensity: Math.PI,
    transform: {
      translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const rig: IAutoMovieLight[] = [
    key,
    AutoMovieFilmLighting.override({ ...key, id: "fill" }, {
      intensity: Math.PI / 4, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
    }),
    AutoMovieFilmLighting.override({ ...key, id: "back" }, {
      intensity: Math.PI / 2, rotation: { x: 0, y: 1, z: 0, w: 0 },
    }),
  ];
  const lights: THREE.Light[] = rig.map((light) => buildLight(light));
  scene.add(...lights);
  const labels: Uint8Array = new Uint8Array(4 * 5 * 5);
  // Distinct cardinal directions, a half-sRGB centre and zero MatCap alpha.
  labels.set([255, 0, 0, 0], 4 * 2);
  labels.set([0, 255, 0, 0], 4 * 22);
  labels.set([0, 0, 255, 0], 4 * 10);
  labels.set([255, 255, 0, 0], 4 * 14);
  labels.set([128, 128, 128, 0], 4 * 12);
  const capture: THREE.DataTexture = new THREE.DataTexture(labels, 5, 5);
  const solid: THREE.DataTexture = new THREE.DataTexture(new Uint8Array([255, 255, 255, 128]), 1, 1);
  const pattern: IAutoMovieRenderStyleIllustration.IPattern = {
    spacing: 1 / 8, angleDeg: 0, coverage: 0.5,
  };
  function read(
    illustration: IAutoMovieRenderStyleIllustration,
    geometry: THREE.BufferGeometry = sheet,
    override: Partial<IAutoMovieMaterial> = {},
    target: THREE.WebGLRenderTarget = full,
  ): Uint8Array {
    const material: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(
      { ...base, ...override, illustration },
      ({ asset }) => asset === "disc" ? capture : solid,
    );
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    const pixels: Uint8Array = new Uint8Array(4 * target.width * target.height);
    try {
      renderer.setRenderTarget(target);
      drawBeautyScene(renderer, scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, pixels);
    } finally {
      scene.remove(mesh);
      material.dispose();
    }
    return pixels;
  }
  function check(label: string, bytes: Uint8Array, x: number, y: number, rgba: number[]): void {
    const start: number = 4 * (x + size * y);
    const actual: Uint8Array = bytes.subarray(start, start + rgba.length);
    // One encoded step for device colour conversion and one for RGBA8 rounding.
    if (actual.some((value, i) => Math.abs(value - rgba[i]!) > 2))
      errors.push(`${label}: [${actual}] expected [${rgba}]`);
  }
  try {
    renderer.setClearColor(0, 0);
    AutoMovieRenderStyle.bind(scene, { type: "cartoon", steps: 2, shadow: grey, line: null });
    const ball: Uint8Array = read({ matcap: "disc" }, sphere);
    check("MatCap top", ball, 64, 110, [255, 0, 0, 255]);
    check("MatCap bottom", ball, 64, 17, [0, 255, 0, 255]);
    check("MatCap left", ball, 17, 64, [0, 0, 255, 255]);
    check("MatCap right", ball, 110, 64, [255, 255, 0, 255]);
    check("sRGB 128 to linear", ball, 64, 64, [55, 55, 55, 255]);
    const palette: IAutoMovieColor[] = [black, white];
    const printed: IAutoMovieRenderStyleIllustration = { matcap: "disc", levels: 3, palette };
    // Centre luminance 0.216 plus 0.1 emission rounds to 0.5 at three
    // levels and enters the upper palette band on that boundary.
    const bright: IAutoMovieColor = { ...white, r: 0.1, g: 0.1, b: 0.1 };
    check("tone below", read(printed), 64, 64, [0, 0, 0, 255]);
    check("tone boundary", read(printed, sheet, { emissive: bright }), 64, 64, [255, 255, 255, 255]);
    const wash: Partial<IAutoMovieMaterial> = { opacity: 0.5, baseColorTexture: "wash" };
    check("constant filtered paint", read({ detail: 2, matcap: "disc" }, sheet, wash),
      64, 64, [14, 14, 14, 64]);
    const crossed: Uint8Array = read({ palette: [grey], hatch: { ...pattern, coverage: 1 } });
    check("vertical stroke", crossed, 8, 2, [0]);
    check("horizontal stroke", crossed, 2, 8, [0]);
    check("stroke gap", crossed, 2, 2, [128]);
    for (const coverage of [0, 0.25, 0.5, 0.75, 0.9, 1]) {
      const dots: Uint8Array = read({ palette: [white], dots: { ...pattern, coverage } });
      let red: number = 0;
      for (let i: number = 0; i < dots.length; i += 4) red += dots[i]!;
      // One step for edge filtering averaged across complete cells, one for RGBA8.
      if (Math.abs(red / (size * size) - 255 * (1 - coverage)) > 2)
        errors.push(`dot coverage ${coverage}: mean red ${red / (size * size)}`);
    }
    const small: Uint8Array = read({
      palette: [white], dots: { ...pattern, spacing: 1 / size, coverage: 0.75 },
    });
    if (small.some((value, i) => i % 4 === 0 && Math.abs(value - 64) > 1))
      errors.push("Subpixel dots did not converge to their mean.");
    const screen: IAutoMovieRenderStyleIllustration = {
      ...printed, palette: [grey], hatch: pattern, dots: { ...pattern, angleDeg: 30 },
    };
    const all: Uint8Array = read(screen);
    camera.setViewOffset(size, size, 13, 29, crop.width, crop.height);
    const part: Uint8Array = read(screen, sheet, {}, crop);
    for (let y: number = 0; y < crop.height; y++) {
      const row: number = 4 * y * crop.width;
      const start: number = 4 * ((size - 29 - crop.height + y) * size + 13);
      if (part.subarray(row, row + 4 * crop.width).some((v, i) => Math.abs(v - all[start + i]!) > 1)) {
        errors.push(`Shifted print in crop row ${y}`);
        break;
      }
    }
    camera.clearViewOffset();
    const lit: Uint8Array = read({});
    scene.remove(lights[1]!, lights[2]!);
    const keyOnly: Uint8Array = read({});
    if (lit.every((value, i) => value === keyOnly[i]))
      errors.push("A lit surface ignored the change of light rig.");
    const relit: Uint8Array = read({ matcap: "disc" }, sphere);
    if (ball.some((value, i) => value !== relit[i]))
      errors.push("Changing the fill and back lights changed a MatCap.");
  } finally {
    AutoMovieRenderStyle.bind(scene, null);
    renderer.setRenderTarget(before);
    renderer.setClearColor(clear, alpha);
    for (const item of [full, crop, sphere, sheet, solid, capture, ...lights]) item.dispose();
  }
}
