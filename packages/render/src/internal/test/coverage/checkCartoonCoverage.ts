import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderStyle } from "../../../scene/material/AutoMovieRenderStyle";
import type { IAutoMovieRenderCartoonForm } from "../../../scene/mesh/IAutoMovieRenderCartoonForm";
import { CARTOON_TONES } from "../../cartoon-drawing/CARTOON_TONES";
import { disposeCartoonStage } from "../../cartoon-drawing/disposeCartoonStage";
import { drawBeautyScene } from "../../film-compositing/drawBeautyScene";
import { checkCartoonBands } from "./checkCartoonBands";
import { checkCartoonInkCoverage } from "./checkCartoonInkCoverage";
import { checkIllustrationCoverage } from "./checkIllustrationCoverage";

/**
 * Draw one lit ball in each form of a cartoon and compare its tones with the
 * cosines of its normals to the lamp.
 *
 * The ball is white and the lamp's intensity is pi, so the lit tone is the mean
 * cosine over a lit disc, two thirds, and the shaded one that times the style's
 * shadow. A pixel nearer to a step than `MARGIN` is left out.
 *
 * @returns What differs, one line each; empty when all agree.
 */
export function checkCartoonCoverage(): string[] {
  const errors: string[] = checkCartoonBands();
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setSize(SIZE, SIZE, false);
  renderer.shadowMap.enabled = true;
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(SIZE, SIZE);
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.z = 4;
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(1, 1, 1);

  const geometry: THREE.SphereGeometry = new THREE.SphereGeometry(RADIUS, 128, 64);
  const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, metalness: 0, roughness: 1,
  });
  // The lamp stands to the side, so its blocker is out of the picture.
  const toward: THREE.Vector3 = new THREE.Vector3(2, 0, 1).normalize();
  const lamp: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, Math.PI);
  lamp.position.copy(toward).multiplyScalar(6);
  lamp.shadow.mapSize.set(512, 512);
  lamp.shadow.bias = -0.001;
  Object.assign(lamp.shadow.camera, { left: -2, right: 2, bottom: -2, top: 2, near: 0.1, far: 10 });
  const blocker: THREE.Mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2),
    new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }),
  );
  blocker.position.copy(toward).multiplyScalar(4).setY(1);
  blocker.lookAt(0, 1, 0);
  scene.add(lamp, blocker);

  function draw(
    form: IAutoMovieRenderCartoonForm,
    style: Partial<IAutoMovieRenderStyleCartoon>,
    shadow: boolean,
  ): (x: number, y: number) => number {
    const ball: THREE.Mesh = new THREE.Mesh(geometry, material);
    ball.receiveShadow = shadow;
    lamp.castShadow = blocker.castShadow = shadow;
    AutoMovieRenderStyle.describe(ball, form);
    AutoMovieRenderStyle.bind(scene, { ...STYLE, ...style });
    scene.add(ball);
    scene.updateMatrixWorld(true);
    try {
      renderer.setRenderTarget(target);
      drawBeautyScene(renderer, scene, camera);
    } finally {
      scene.remove(ball);
      AutoMovieRenderStyle.bind(scene, null);
    }
    const pixels: Uint8Array = new Uint8Array(4 * SIZE * SIZE);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels);
    return (x: number, y: number): number => pixels[4 * (y * SIZE + x)]!;
  }

  /** Compare the pixels inside the ball with a tone told from the cosine and the height. */
  function compare(
    label: string,
    read: (x: number, y: number) => number,
    expected: (cosine: number, height: number) => number | null,
  ): void {
    let compared: number = 0;
    for (let j: number = 4; j < SIZE; j += 8)
      for (let i: number = 4; i < SIZE; i += 8) {
        const x: number = (2 * (i + 0.5)) / SIZE - 1;
        const y: number = (2 * (j + 0.5)) / SIZE - 1;
        const flat: number = AutoMovieGeometryMath.hypot(x, y) / RADIUS;
        if (flat > 0.9) continue;
        const cosine: number =
          (toward.x * x) / RADIUS + toward.z * Math.sqrt(1 - flat * flat);
        const tone: number | null = expected(cosine, y);
        if (tone === null) continue;
        ++compared;
        const found: number = read(i, j) / 255;
        if (Math.abs(found - tone) > 0.02)
          errors.push(`${label} at ${i},${j}: ${found.toFixed(3)}, not ${tone.toFixed(3)}`);
      }
    if (compared < 100) errors.push(`${label}: only ${compared} pixels were compared`);
  }

  function stepped(edge: number): (cosine: number) => number | null {
    return (cosine: number): number | null =>
      Math.abs(cosine - edge) < MARGIN ? null : cosine > edge ? LIT : SHADED;
  }

  try {
    checkIllustrationCoverage(renderer, errors);
    for (const form of ["surface", "mass"] as const)
      for (const edge of [CARTOON_TONES.edge, 0.4])
        compare(`${form}, edge ${edge}`, draw({ form }, { edge }, false), stepped(edge));
    compare("three steps", draw({ form: "surface" }, { steps: 3 }, false), (cosine) => {
      const { edge, bright, steps }: typeof CARTOON_TONES = CARTOON_TONES;
      if (Math.abs(cosine - edge) < MARGIN || Math.abs(cosine - bright) < MARGIN) return null;
      return cosine < edge ? SHADED : LIT * steps[cosine < bright ? 0 : 1];
    });
    compare("flat", draw({ form: "flat" }, {}, false), () => LIT);
    compare("ink", draw({ form: "ink" }, {}, false), () => CARTOON_TONES.ink * LIT);
    compare("omit", draw({ form: "omit" }, {}, false), () => 1);
    compare("cast shadow", draw({ form: "surface" }, {}, true), (cosine, height) =>
      Math.abs(height) < 0.15 ? null : height > 0 ? SHADED : stepped(CARTOON_TONES.edge)(cosine));

    // The rim of a surface and of a mass is a black line; flat bodies and marks have none.
    const line: IAutoMovieRenderStyleCartoon["line"] = {
      width: 0.02, stroke: 1, color: { r: 0, g: 0, b: 0, a: null, hex: null },
    };
    const rim: number = Math.round(((1 - RADIUS) / 2) * SIZE);
    for (const form of ["surface", "mass", "flat", "ink"] as const) {
      const bare: (x: number, y: number) => number = draw({ form }, {}, false);
      const lined: (x: number, y: number) => number = draw({ form }, { line }, false);
      let darkest: number = 255;
      let changed: number = 0;
      for (let x: number = rim - 6; x <= rim + 6; ++x) {
        darkest = Math.min(darkest, lined(x, SIZE / 2));
        changed = Math.max(changed, Math.abs(lined(x, SIZE / 2) - bare(x, SIZE / 2)));
      }
      const outlined: boolean = form === "surface" || form === "mass";
      if (outlined ? darkest > 25 : changed > 0)
        errors.push(`${form}: its rim ${outlined ? `is ${darkest}, not black` : `changed by ${changed}`}`);
      if (lined(SIZE / 2, SIZE / 2) !== bare(SIZE / 2, SIZE / 2))
        errors.push(`${form}: a line crosses its middle`);
    }
  } finally {
    disposeCartoonStage(renderer);
    for (const one of [geometry, material, target, blocker.geometry, blocker.material as THREE.Material])
      one.dispose();
    renderer.dispose();
  }
  return [...errors, ...checkCartoonInkCoverage()];
}

const SIZE: number = 256;

/** Radius of the ball, where the picture reaches from -1 to 1. */
const RADIUS: number = 0.8;

/** Cosine around a step whose pixels may be of either tone. */
const MARGIN: number = 0.05;

/** The mean cosine over a lit disc, times the white of the ball. */
const LIT: number = 2 / 3;

const SHADOW: number = 0.5;

const SHADED: number = LIT * SHADOW;

const STYLE: IAutoMovieRenderStyleCartoon = {
  type: "cartoon",
  steps: 2,
  shadow: { r: SHADOW, g: SHADOW, b: SHADOW, a: null, hex: null },
  line: null,
};
