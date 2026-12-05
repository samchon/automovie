import { AutoMovieRenderDetailNormalShading } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderDetailNormalShading", (): void => {
  test("registers a detail-normal patch through the package entry", (): void => {
    const texture: THREE.Texture = new THREE.Texture();
    const patch = AutoMovieRenderDetailNormalShading.createShaderPatch(texture, 0.75);
    const shader: Parameters<typeof patch.apply>[0] = {
      vertexShader: THREE.ShaderLib.physical.vertexShader,
      fragmentShader: THREE.ShaderLib.physical.fragmentShader,
      uniforms: {},
    };
    patch.apply(shader);
    assert.equal(patch.key, "automovie-detail-normal");
    assert.equal(shader.uniforms.detailNormalMap!.value, texture);
    assert.equal(shader.uniforms.detailNormalScale!.value, 0.75);
    texture.dispose();
  });
});
