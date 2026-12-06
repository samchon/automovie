import * as THREE from "three";

import { FILM_RESPONSE_SHADERS } from "./FILM_RESPONSE_SHADERS";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFilmSampleSum } from "./createFilmSampleSum";
import type { IFilmSampleSum } from "./IFilmSampleSum";

describe("createFilmSampleSum", (): void => {
  test("puts an unculled full-frame quad drawing the accumulation program alone in its scene", (): void => {
    const sum: IFilmSampleSum = createFilmSampleSum();
    assert.deepEqual(sum.frame.children, [sum.quad]);
    assert.equal(sum.quad.material, sum.material);
    assert.equal(sum.quad.frustumCulled, false);
    assert.equal(sum.material.fragmentShader, FILM_RESPONSE_SHADERS.accumulate);
    assert.equal(sum.material.glslVersion, THREE.GLSL3);
    assert.deepEqual(
      Object.fromEntries(Object.entries(sum.material.uniforms).map(([name, uniform]) => [name, uniform.value])),
      { tSum: null, tSample: null, uFirst: 1, uScale: 1 },
    );
    assert.equal(sum.material.depthTest, false);
    assert.equal(sum.material.depthWrite, false);
  });

  test("allocates no float target until a sample arrives", (): void => {
    assert.equal(createFilmSampleSum().sums, null);
  });
});
