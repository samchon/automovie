import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { AutoMovieRenderFilmDisplay } from "../../scene/lighting/AutoMovieRenderFilmDisplay";
import type { IDisplayReduction } from "./IDisplayReduction";
import { createDisplayReduction } from "./createDisplayReduction";
import { disposeDisplayReduction } from "./disposeDisplayReduction";
import { reduceDisplay } from "./reduceDisplay";

interface IRecorded {
  readonly renderer: AutoMovieRenderFilmDisplay.IReduceProps["renderer"];
  readonly steps: string[];
  readonly viewport: THREE.Vector4;
}

/** A renderer whose canvas has `drawn` pixels at `ratio` of them per page pixel. */
function record(drawn: readonly [number, number], ratio: number): IRecorded {
  const steps: string[] = [];
  const viewport: THREE.Vector4 = new THREE.Vector4(
    0,
    0,
    drawn[0] / ratio,
    drawn[1] / ratio,
  );
  let scissor: boolean = false;
  const renderer = {
    autoClear: true,
    getDrawingBufferSize: (size: THREE.Vector2): THREE.Vector2 =>
      size.set(...drawn),
    getPixelRatio: (): number => ratio,
    getRenderTarget: (): null => null,
    getActiveCubeFace: (): number => 0,
    getActiveMipmapLevel: (): number => 0,
    getViewport: (into: THREE.Vector4): THREE.Vector4 => into.copy(viewport),
    getCurrentViewport: (into: THREE.Vector4): THREE.Vector4 =>
      into.copy(viewport),
    getScissor: (into: THREE.Vector4): THREE.Vector4 => into.copy(viewport),
    getScissorTest: (): boolean => scissor,
    setViewport: (
      x: number | THREE.Vector4,
      y: number = 0,
      width: number = 0,
      height: number = 0,
    ): void => {
      if (typeof x === "number") viewport.set(x, y, width, height);
      else viewport.copy(x);
    },
    setScissor: (): void => {},
    setScissorTest: (test: boolean): void => {
      scissor = test;
    },
    setRenderTarget: (): void => {},
    resetState: (): void => {},
    getContext: () => ({
      SCISSOR_BOX: 1,
      SCISSOR_TEST: 2,
      getParameter: (): number[] => [0, 0, ...drawn],
      isEnabled: (): boolean => scissor,
    }),
    copyFramebufferToTexture: (texture: THREE.FramebufferTexture): void => {
      steps.push(`copy ${texture.image.width}x${texture.image.height}`);
    },
    render: (): void => {
      steps.push(`draw ${viewport.z * ratio}x${viewport.w * ratio}`);
      assert.equal(renderer.autoClear, false);
    },
  };
  return {
    renderer:
      renderer as unknown as AutoMovieRenderFilmDisplay.IReduceProps["renderer"],
    steps,
    viewport,
  };
}

test("averages the whole canvas into its corner and restores the renderer", (): void => {
  const reduction: IDisplayReduction = createDisplayReduction();
  const { renderer, steps, viewport }: IRecorded = record([1280, 720], 2);
  reduceDisplay(reduction, { renderer, factor: 2, width: 640, height: 360 });
  assert.deepEqual(steps, ["copy 1280x720", "draw 640x360"]);
  assert.equal(reduction.quad.material.uniforms.factor!.value, 2);
  assert.equal(reduction.quad.material.uniforms.source!.value, reduction.source);
  assert.deepEqual(viewport.toArray(), [0, 0, 640, 360]);
  assert.equal(renderer.autoClear, true);

  // A canvas of the same size keeps its copy, and another size gets a new one.
  const kept: THREE.FramebufferTexture = reduction.source!;
  reduceDisplay(reduction, { renderer, factor: 1, width: 1280, height: 720 });
  assert.equal(reduction.source, kept);
  let released: boolean = false;
  kept.addEventListener("dispose", (): void => {
    released = true;
  });
  reduceDisplay(reduction, {
    ...{ renderer: record([1281, 720], 1).renderer },
    ...{ factor: 2, width: 640, height: 360 },
  });
  assert.ok(released);
  disposeDisplayReduction(reduction);
  assert.equal(reduction.source, null);
});

test("refuses a picture the canvas does not hold", (): void => {
  const reduction: IDisplayReduction = createDisplayReduction();
  const { renderer, steps }: IRecorded = record([640, 360], 1);
  for (const [factor, width] of [
    [2, 640],
    [1.5, 320],
    [0, 640],
  ] as const)
    assert.throws(
      (): void => reduceDisplay(reduction, { renderer, factor, width, height: 180 }),
      RangeError,
    );
  assert.deepEqual(steps, []);
  disposeDisplayReduction(reduction);
});
