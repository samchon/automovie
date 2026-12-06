import * as THREE from "three";

import { compileMaterialShaderSource } from "../../../../../tooling/test-runner/src/support/render/compileMaterialShaderSource";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applySubsurfaceShading } from "./applySubsurfaceShading";
import { getSubsurfaceTexture } from "./getSubsurfaceTexture";
import type { IApplySubsurfaceShadingImplementationRadius } from "./IApplySubsurfaceShadingImplementationRadius";
import { SUBSURFACE_TARGET } from "./SUBSURFACE_TARGET";

describe("applySubsurfaceShading", (): void => {
  test("binds the per-channel radius and the shared table, and replaces the direct diffuse line", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    const radius: IApplySubsurfaceShadingImplementationRadius = { r: 0.004, g: 0.002, b: 0.001 };
    applySubsurfaceShading(material, radius);
    const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material);
    assert.deepEqual(shader.uniforms.subsurfaceRadius.value.toArray(), [0.004, 0.002, 0.001]);
    assert.equal(shader.uniforms.subsurfaceTable.value, getSubsurfaceTexture());
    assert.match(shader.fragmentShader, /vec3 subsurfaceDiffuse\( const in float dotNL \)/u);
    assert.equal(shader.fragmentShader.includes(SUBSURFACE_TARGET), false);
    assert.equal(material.userData.autoMovieSubsurfaceTexture, getSubsurfaceTexture());
  });

  test("keeps a copy of the radius, so later edits to the declaration do not move the material", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    const radius: IApplySubsurfaceShadingImplementationRadius = { r: 1, g: 2, b: 3 };
    applySubsurfaceShading(material, radius);
    radius.r = 9;
    assert.deepEqual(material.userData.subsurfaceRadius, { r: 1, g: 2, b: 3 });
    assert.deepEqual(compileMaterialShaderSource(material).uniforms.subsurfaceRadius.value.toArray(), [1, 2, 3]);
  });

  test("replaces its own patch when applied again instead of stacking a second one", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    applySubsurfaceShading(material, { r: 1, g: 1, b: 1 });
    applySubsurfaceShading(material, { r: 2, g: 2, b: 2 });
    const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material);
    assert.equal(shader.fragmentShader.split("vec3 subsurfaceDiffuse(").length, 2);
    assert.deepEqual(shader.uniforms.subsurfaceRadius.value.toArray(), [2, 2, 2]);
  });
});
