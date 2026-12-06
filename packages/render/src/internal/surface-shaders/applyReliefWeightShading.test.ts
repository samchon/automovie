import * as THREE from "three";

import { compileMaterialShaderSource } from "../../../../../tooling/test-runner/src/support/render/compileMaterialShaderSource";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applyReliefWeightShading } from "./applyReliefWeightShading";
import { reliefWeightFragment } from "./reliefWeightFragment";
import { reliefWeightVertex } from "./reliefWeightVertex";

describe("applyReliefWeightShading", (): void => {
  test("registers the relief patch so the material compiles with interpolated relief", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    applyReliefWeightShading(material);
    const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material);
    assert.equal(shader.vertexShader, reliefWeightVertex(THREE.ShaderLib.physical.vertexShader));
    assert.equal(shader.fragmentShader, reliefWeightFragment(THREE.ShaderLib.physical.fragmentShader));
    assert.equal(material.customProgramCacheKey(), "automovie-relief-weights");
  });
});
