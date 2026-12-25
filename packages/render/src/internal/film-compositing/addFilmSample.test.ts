import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import { addFilmSample } from "./addFilmSample";
import { createFilmSampleSum } from "./createFilmSampleSum";
import type { IFilmSampleSum } from "./IFilmSampleSum";

interface IDraw {
  scene: THREE.Object3D;
  target: THREE.WebGLRenderTarget | null;
  autoClear: boolean;
  toneMapping: THREE.ToneMapping;
  exposure: number;
  overlayMask: number;
  tSum: unknown;
  tSample: unknown;
  uFirst: number;
  uScale: number;
}

function stage(sum: IFilmSampleSum, overlay: THREE.Mesh, fail: boolean = false): {
  renderer: IAutoMovieRenderFilmResponseRenderer;
  draws: IDraw[];
  prior: THREE.WebGLRenderTarget;
} {
  const draws: IDraw[] = [];
  const prior: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(1, 1);
  let current: THREE.WebGLRenderTarget | null = prior;
  const uniforms: Record<string, THREE.IUniform> = sum.material.uniforms;
  const renderer: IAutoMovieRenderFilmResponseRenderer = {
    render: (scene: THREE.Object3D): void => {
      draws.push({
        scene,
        target: current,
        autoClear: renderer.autoClear,
        toneMapping: renderer.toneMapping,
        exposure: renderer.toneMappingExposure,
        overlayMask: overlay.layers.mask,
        tSum: uniforms.tSum?.value,
        tSample: uniforms.tSample?.value,
        uFirst: uniforms.uFirst?.value,
        uScale: uniforms.uScale?.value,
      });
      if (fail) throw new Error("lost context");
    },
    getRenderTarget: (): THREE.WebGLRenderTarget | null => current,
    setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => {
      current = target;
    },
    toneMapping: THREE.ACESFilmicToneMapping,
    toneMappingExposure: 1.5,
    autoClear: false,
    shadowMap: { autoUpdate: true },
  };
  return { renderer, draws, prior };
}

function scene(): { scene: THREE.Scene; overlay: THREE.Mesh } {
  const root: THREE.Scene = new THREE.Scene();
  const overlay: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ toneMapped: false }));
  overlay.layers.mask = 5;
  root.add(overlay, new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
  return { scene: root, overlay };
}

describe("addFilmSample", (): void => {
  test("renders the scene's linear light with overlays hidden, then adds it reading one sum target and writing the other", (): void => {
    const sum: IFilmSampleSum = createFilmSampleSum();
    const { scene: root, overlay } = scene();
    const { renderer, draws, prior } = stage(sum, overlay);
    const linear: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 2);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    const marched: number[] = [];
    addFilmSample(sum, { renderer, scene: root, camera, linear, index: 0, count: 3, march: (): null => { marched.push(draws.length); return null; } });
    const sums: IFilmSampleSum["sums"] = sum.sums;
    assert.ok(sums !== null);
    const [first, second] = sums;
    assert.deepEqual(marched, [1]);
    assert.equal(draws.length, 2);
    const light: IDraw | undefined = draws[0];
    assert.ok(light !== undefined);
    assert.deepEqual(
      [light.scene, light.target, light.autoClear, light.toneMapping, light.exposure, light.overlayMask],
      [root, linear, true, THREE.NoToneMapping, 1, 0],
    );
    assert.equal(draws[1]?.scene, sum.frame);
    assert.equal(draws[1]?.target, second);
    assert.equal(draws[1]?.tSum, first.texture);
    assert.equal(draws[1]?.tSample, linear.texture);
    assert.deepEqual([draws[1]?.uFirst, draws[1]?.uScale], [1, 1]);
    assert.equal(renderer.getRenderTarget(), prior);
    assert.deepEqual([renderer.toneMapping, renderer.toneMappingExposure, renderer.autoClear], [THREE.ACESFilmicToneMapping, 1.5, false]);
    assert.equal(overlay.layers.mask, 5);
  });

  test("continues the sum on a later sample and writes the average over the linear colour after the last", (): void => {
    const sum: IFilmSampleSum = createFilmSampleSum();
    const { scene: root, overlay } = scene();
    const { renderer, draws } = stage(sum, overlay);
    const linear: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 2);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    addFilmSample(sum, { renderer, scene: root, camera, linear, index: 0, count: 4 });
    const sums: IFilmSampleSum["sums"] = sum.sums;
    assert.ok(sums !== null);
    const [even, odd] = sums;
    draws.length = 0;
    addFilmSample(sum, { renderer, scene: root, camera, linear, index: 3, count: 4 });
    assert.equal(sum.sums?.[0], even);
    assert.equal(draws.length, 3);
    assert.equal(draws[1]?.target, even);
    assert.equal(draws[1]?.tSum, odd.texture);
    assert.equal(draws[1]?.uFirst, 0);
    assert.deepEqual(
      [draws[2]?.scene, draws[2]?.target, draws[2]?.autoClear, draws[2]?.tSample, draws[2]?.uFirst, draws[2]?.uScale],
      [sum.frame, linear, false, even.texture, 1, 0.25],
    );
  });

  test("restores the renderer and every overlay's layer mask when a draw throws", (): void => {
    const sum: IFilmSampleSum = createFilmSampleSum();
    const { scene: root, overlay } = scene();
    const { renderer, prior } = stage(sum, overlay, true);
    assert.throws(
      () =>
        addFilmSample(sum, {
          renderer,
          scene: root,
          camera: new THREE.PerspectiveCamera(),
          linear: new THREE.WebGLRenderTarget(2, 2),
          index: 0,
          count: 2,
        }),
      /lost context/,
    );
    assert.equal(renderer.getRenderTarget(), prior);
    assert.deepEqual([renderer.toneMapping, renderer.toneMappingExposure, renderer.autoClear], [THREE.ACESFilmicToneMapping, 1.5, false]);
    assert.equal(overlay.layers.mask, 5);
  });
});
