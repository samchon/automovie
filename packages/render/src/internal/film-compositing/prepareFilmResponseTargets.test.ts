import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFilmOptics } from "@automovie/interface";
import * as THREE from "three";

import { createFilmResponseStage } from "./createFilmResponseStage";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { IFilmTargets } from "./IFilmTargets";
import { prepareFilmResponseTargets } from "./prepareFilmResponseTargets";

const PLAIN: IAutoMovieFilmOptics = { ev100: 0, toneMapping: "agx" };
const KERNELS: IAutoMovieFilmOptics.IGlareKernel[] = [
  { deviation: 0.002, weight: 0.6 },
  { deviation: 0.01, weight: 0.3 },
  { deviation: 0.05, weight: 0.1 },
];

describe("prepareFilmResponseTargets", (): void => {
  test("allocates the targets once per raster and points the final pass at them", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    const targets: IFilmTargets = prepareFilmResponseTargets(stage, 64, 32, PLAIN);
    assert.equal(stage.targets, targets);
    assert.deepEqual([targets.width, targets.height], [64, 32]);
    assert.equal(prepareFilmResponseTargets(stage, 64, 32, PLAIN), targets);
    const final: Record<string, THREE.IUniform> = stage.final.uniforms;
    assert.equal(final.tLinear?.value, targets.linear.texture);
    assert.equal(final.tDepth?.value, targets.linear.depthTexture);
    assert.equal(final.tGlare?.value, stage.blank);
    assert.deepEqual([targets.pyramid, targets.kernels, targets.spread], [[], [], null]);
  });

  test("adds the glare targets at the first second that glares and keeps them for the raster", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    const final: Record<string, THREE.IUniform> = stage.final.uniforms;
    const before: IFilmTargets = prepareFilmResponseTargets(stage, 64, 200, PLAIN);
    let released: number = 0;
    before.linear.addEventListener("dispose", (): void => {
      ++released;
    });
    const glaring: IFilmTargets = prepareFilmResponseTargets(stage, 64, 200, {
      ...PLAIN,
      glare: { strength: 0.1, kernels: KERNELS },
    });
    assert.equal(glaring.linear, before.linear);
    assert.equal(released, 0);
    // Deviations of 0.4, 2 and 10 pixels are blurred at levels 0, 0 and 2.
    assert.deepEqual([glaring.pyramid.length, glaring.kernels.length], [2, 3]);
    assert.equal(final.tGlare?.value, glaring.spread?.texture);
    assert.deepEqual([glaring.spread?.width, glaring.spread?.height], [64, 200]);
    // Each weight is divided by the sum of all, which rounds three times.
    const weights: number[] = glaring.kernels.map(({ plan }): number => plan.weight);
    assert.equal(weights.length, 3);
    for (const [index, weight] of [0.6, 0.3, 0.1].entries())
      assert.ok(Math.abs(weights[index]! - weight) <= Number.EPSILON);
    assert.equal(prepareFilmResponseTargets(stage, 64, 200, PLAIN), glaring);
    prepareFilmResponseTargets(stage, 64, 100, PLAIN);
    assert.equal(released, 1);
    assert.equal(stage.targets?.kernels.length, 0);
  });

  test("follows the kernels of each second, replacing the glare targets only at other levels", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    // On 200 rows a deviation of 0.05 is 10 pixels, blurred at level 2.
    const veil = (deviation: number): IAutoMovieFilmOptics => ({
      ...PLAIN,
      glare: { strength: 1, kernels: [{ deviation, weight: 4 }] },
    });
    const first: IFilmTargets = prepareFilmResponseTargets(stage, 64, 200, veil(0.05));
    assert.deepEqual([first.pyramid.length, first.kernels.length, first.kernels[0]?.plan.weight], [2, 1, 1]);
    const narrow: number = first.kernels[0]!.plan.blurs[0]!.weights[0]!;
    let released: number = 0;
    first.spread?.addEventListener("dispose", (): void => {
      ++released;
    });
    assert.equal(prepareFilmResponseTargets(stage, 64, 200, veil(0.06)), first);
    // A wider blur leaves less at its centre.
    assert.ok(first.kernels[0]!.plan.blurs[0]!.weights[0]! < narrow);
    assert.equal(released, 0);
    const wide: IFilmTargets = prepareFilmResponseTargets(stage, 64, 200, veil(0.2));
    assert.deepEqual([wide.linear === first.linear, wide.pyramid.length, released], [true, 4, 1]);
  });

  test("releases the old targets for another raster", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    const first: IFilmTargets = prepareFilmResponseTargets(stage, 16, 16, PLAIN);
    let released: number = 0;
    first.linear.addEventListener("dispose", (): void => {
      ++released;
    });
    const second: IFilmTargets = prepareFilmResponseTargets(stage, 16, 8, PLAIN);
    assert.notEqual(second, first);
    assert.equal(released, 1);
    assert.deepEqual([second.width, second.height], [16, 8]);
  });

  test("sets the curve, glare strength and grade from the optics, and keeps the last grade when none is given", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    const final: Record<string, THREE.IUniform> = stage.final.uniforms;
    prepareFilmResponseTargets(stage, 8, 8, {
      ev100: 0,
      toneMapping: "neutral",
      glare: { strength: 0.25, kernels: KERNELS },
      grade: {
        slope: { r: 1.1, g: 1.2, b: 1.3 },
        offset: { r: 0.01, g: 0.02, b: 0.03 },
        power: { r: 0.9, g: 0.8, b: 0.7 },
        saturation: 0.5,
      },
    });
    assert.deepEqual([final.uCurve?.value, final.uGlareStrength?.value, final.uGrade?.value, final.uSaturation?.value], [3, 0.25, 1, 0.5]);
    assert.deepEqual(stage.slope.toArray(), [1.1, 1.2, 1.3]);
    assert.deepEqual(stage.offset.toArray(), [0.01, 0.02, 0.03]);
    assert.deepEqual(stage.power.toArray(), [0.9, 0.8, 0.7]);
    prepareFilmResponseTargets(stage, 8, 8, PLAIN);
    assert.deepEqual([final.uCurve?.value, final.uGlareStrength?.value, final.uGrade?.value], [2, 0, 0]);
    assert.deepEqual(stage.slope.toArray(), [1.1, 1.2, 1.3]);
  });

  test("halves the whole response matrix for one more stop of EV100", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    prepareFilmResponseTargets(stage, 8, 8, { ev100: 1, toneMapping: "none" });
    const brighter: number[] = [...stage.response.elements];
    prepareFilmResponseTargets(stage, 8, 8, { ev100: 2, toneMapping: "none" });
    assert.ok(brighter.some((value: number): boolean => value !== 0));
    stage.response.elements.forEach((value: number, index: number): void => {
      assert.ok(Math.abs(2 * value - (brighter[index] ?? Number.NaN)) < 1e-12);
    });
  });
});
