import * as THREE from "three";

import { compileMaterialShaderSource } from "../../../../../tooling/test-runner/src/support/render/compileMaterialShaderSource";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applyDetailNormalShading } from "./applyDetailNormalShading";
import { detailNormalFragment } from "./detailNormalFragment";
import { detailNormalVertex } from "./detailNormalVertex";

describe("applyDetailNormalShading", (): void => {
  test("records the detail map and compiles the whiteout blend with its uniforms", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({ normalMap: new THREE.Texture() });
    const texture: THREE.Texture = new THREE.Texture();
    applyDetailNormalShading(material, texture, 0.5);
    assert.deepEqual(material.userData.detailNormal, { texture, scale: 0.5 });
    const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material);
    assert.equal(shader.vertexShader, detailNormalVertex(THREE.ShaderLib.physical.vertexShader));
    assert.equal(shader.fragmentShader, detailNormalFragment(THREE.ShaderLib.physical.fragmentShader));
    assert.equal(shader.uniforms.detailNormalMap?.value, texture);
    assert.equal(shader.uniforms.detailNormalScale?.value, 0.5);
  });

  test("replaces an earlier detail map rather than stacking a second blend", (): void => {
    const material: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({ normalMap: new THREE.Texture() });
    applyDetailNormalShading(material, new THREE.Texture(), 0.5);
    const second: THREE.Texture = new THREE.Texture();
    applyDetailNormalShading(material, second, 2);
    const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(material);
    assert.equal(shader.fragmentShader.split("uniform sampler2D detailNormalMap;").length, 2);
    assert.deepEqual([shader.uniforms.detailNormalMap?.value, shader.uniforms.detailNormalScale?.value], [second, 2]);
  });
});
