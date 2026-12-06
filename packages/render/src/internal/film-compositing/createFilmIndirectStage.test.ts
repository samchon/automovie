import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFilmIndirectStage } from "./createFilmIndirectStage";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";

describe("createFilmIndirectStage", (): void => {
  test("shares its raster and probe vectors with the patched materials' uniforms, both terms off", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    assert.equal(stage.uniforms.uFilmResolution?.value, stage.filmResolution);
    assert.equal(stage.uniforms.uFilmProbeMin?.value, stage.probeMin);
    assert.equal(stage.uniforms.uFilmProbeCounts?.value, stage.probeCounts);
    assert.deepEqual(
      [stage.uniforms.uFilmOcclusionOn?.value, stage.uniforms.uFilmProbesOn?.value],
      [0, 0],
    );
    assert.deepEqual([stage.uniforms.uFilmOcclusion?.value, stage.uniforms.uFilmProbes?.value], [null, null]);
    assert.deepEqual(stage.filmResolution.toArray(), [1, 1]);
    assert.deepEqual(stage.probeCounts.toArray(), [1, 1, 1]);
  });

  test("shares the horizon search's and the blur's own matrices and rasters with their programs", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const o: Record<string, THREE.IUniform> = stage.occlusion.uniforms;
    const b: Record<string, THREE.IUniform> = stage.blur.uniforms;
    assert.equal(o.uProjection?.value, stage.projection);
    assert.equal(o.uInverseProjection?.value, stage.inverseProjection);
    assert.equal(o.uResolution?.value, stage.resolution);
    assert.equal(b.uInverseProjection?.value, stage.blurInverseProjection);
    assert.equal(b.uResolution?.value, stage.blurResolution);
    assert.notEqual(stage.inverseProjection, stage.blurInverseProjection);
    for (const program of [stage.occlusion, stage.blur])
      assert.deepEqual([program.depthTest, program.depthWrite, program.glslVersion], [false, false, THREE.GLSL3]);
  });

  test("allocates no target or bake, and puts the unculled quad alone in its scene", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    assert.deepEqual([stage.targets, stage.probes], [null, null]);
    assert.deepEqual(stage.frame.children, [stage.quad]);
    assert.equal(stage.quad.frustumCulled, false);
    assert.equal(stage.normal.side, THREE.DoubleSide);
  });
});
