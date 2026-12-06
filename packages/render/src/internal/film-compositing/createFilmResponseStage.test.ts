import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFilmResponseStage } from "./createFilmResponseStage";
import type { IFilmResponseStage } from "./IFilmResponseStage";

describe("createFilmResponseStage", (): void => {
  test("shares the blur's step and weights and the final pass's vectors with their programs", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    const blur: Record<string, THREE.IUniform> = stage.blur.uniforms;
    const final: Record<string, THREE.IUniform> = stage.final.uniforms;
    assert.equal(blur.uStep?.value, stage.step);
    assert.equal(blur.uWeights?.value, stage.weights);
    assert.equal(final.uGlareWeights?.value, stage.glareWeights);
    assert.equal(final.uResponse?.value, stage.response);
    assert.equal(final.uSlope?.value, stage.slope);
    assert.equal(final.uOffset?.value, stage.offset);
    assert.equal(final.uPower?.value, stage.power);
  });

  test("starts at an identity grade, no glare, an opaque picture and 32 zero blur weights", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    const final: Record<string, THREE.IUniform> = stage.final.uniforms;
    assert.deepEqual(stage.weights, new Array<number>(32).fill(0));
    assert.deepEqual([stage.slope.toArray(), stage.offset.toArray(), stage.power.toArray()], [[1, 1, 1], [0, 0, 0], [1, 1, 1]]);
    assert.deepEqual(
      [final.uGrade?.value, final.uGlareStrength?.value, final.uAlpha?.value, final.uSaturation?.value, final.toneMappingExposure?.value],
      [0, 0, 0, 1, 1],
    );
    assert.equal(stage.targets, null);
  });

  test("lets only the final pass test and write depth, always passing", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    assert.deepEqual([stage.final.depthTest, stage.final.depthWrite], [true, true]);
    for (const program of [stage.downsample, stage.blur])
      assert.deepEqual([program.depthTest, program.depthWrite], [false, false]);
    for (const program of [stage.downsample, stage.blur, stage.final])
      assert.deepEqual([program.depthFunc, program.glslVersion], [THREE.AlwaysDepth, THREE.GLSL3]);
  });

  test("puts the unculled quad carrying the final program alone in its scene", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    assert.deepEqual(stage.frame.children, [stage.quad]);
    assert.equal(stage.quad.material, stage.final);
    assert.equal(stage.quad.frustumCulled, false);
  });
});
