import assert from "node:assert/strict";
import { PerspectiveCamera, Scene, type WebGLRenderTarget, NoToneMapping } from "three";
import { test } from "vitest";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import { createFilmIndirectStage } from "./createFilmIndirectStage";
import { disposeFilmIndirectStage } from "./disposeFilmIndirectStage";
import { occludeFilmIndirectStage } from "./occludeFilmIndirectStage";

test("reduces horizon searches only when every raster cell has a sample", (): void => {
  const stage = createFilmIndirectStage();
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera();
  const pixels: number[] = [];
  let target: WebGLRenderTarget | null = null;
  const renderer: IAutoMovieRenderFilmIndirectRenderer = {
    autoClear: false,
    toneMapping: NoToneMapping,
    toneMappingExposure: 1,
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => target,
    setRenderTarget: (next): void => { target = next; },
    render: (): void => {
      assert.ok(target);
      pixels.push(target.width * target.height);
    },
  };
  try {
    for (const samples of [3, 4, 3]) {
      occludeFilmIndirectStage(stage, renderer, scene, camera, { radius: 0.4 }, {
        width: 960, height: 540, supersample: 2, sample: 0, samples,
      });
      assert.equal(renderer.getRenderTarget(), null);
      assert.equal(renderer.autoClear, false);
    }
    assert.deepEqual(pixels, [
      518400, 518400, 518400,
      518400, 129600, 518400,
      518400, 518400, 518400,
    ]);
  } finally {
    disposeFilmIndirectStage(stage);
  }
});
