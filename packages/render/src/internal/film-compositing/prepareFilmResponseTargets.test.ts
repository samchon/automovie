import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFilmOptics } from "@automovie/interface";
import * as THREE from "three";

import { createFilmResponseStage } from "./createFilmResponseStage";
import type { IFilmKernelTargets } from "./IFilmKernelTargets";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { IFilmTargets } from "./IFilmTargets";
import { prepareFilmResponseTargets } from "./prepareFilmResponseTargets";

const PLAIN: IAutoMovieFilmOptics = { ev100: 0, toneMapping: "agx" };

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
    for (const index of [0, 1, 2])
      assert.equal(final[`tGlare${index}`]?.value, stage.blank);
    assert.deepEqual([targets.pyramid, targets.kernels], [[], []]);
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
      glare: { strength: 0.1 },
    });
    assert.equal(glaring.linear, before.linear);
    assert.equal(released, 0);
    // Deviations of 0.4, 2 and 10 pixels are blurred at levels 0, 0 and 2.
    assert.deepEqual([glaring.pyramid.length, glaring.kernels.length], [2, 3]);
    glaring.kernels.forEach((kernel: IFilmKernelTargets, index: number): void => {
      assert.equal(final[`tGlare${index}`]?.value, kernel.output.texture);
    });
    assert.deepEqual(stage.glareWeights.toArray(), [0.6, 0.3, 0.1]);
    assert.equal(prepareFilmResponseTargets(stage, 64, 200, PLAIN), glaring);
    prepareFilmResponseTargets(stage, 64, 100, PLAIN);
    assert.equal(released, 1);
    assert.equal(stage.targets?.kernels.length, 0);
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
      glare: { strength: 0.25 },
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
