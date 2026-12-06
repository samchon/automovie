import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createReliefWeightShaderPatch } from "./createReliefWeightShaderPatch";
import { reliefWeightFragment } from "./reliefWeightFragment";
import { reliefWeightVertex } from "./reliefWeightVertex";

describe("createReliefWeightShaderPatch", (): void => {
  test("rewrites both stages with the relief transforms and leaves the uniforms alone", (): void => {
    const patch: ReturnType<typeof createReliefWeightShaderPatch> = createReliefWeightShaderPatch();
    const shader: IAutoMovieRenderMaterialShaderSource = {
      vertexShader: THREE.ShaderLib.physical.vertexShader,
      fragmentShader: THREE.ShaderLib.physical.fragmentShader,
      uniforms: {},
    };
    patch.apply(shader);
    assert.equal(patch.key, "automovie-relief-weights");
    assert.equal(shader.vertexShader, reliefWeightVertex(THREE.ShaderLib.physical.vertexShader));
    assert.equal(shader.fragmentShader, reliefWeightFragment(THREE.ShaderLib.physical.fragmentShader));
    assert.deepEqual(shader.uniforms, {});
  });
});
