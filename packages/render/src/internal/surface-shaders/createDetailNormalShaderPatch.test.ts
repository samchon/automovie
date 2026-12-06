import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDetailNormalShaderPatch } from "./createDetailNormalShaderPatch";

describe("createDetailNormalShaderPatch", (): void => {
  test("registers the UV transform as of creation and borrows the texture", (): void => {
    const texture: THREE.Texture = new THREE.Texture();
    texture.offset.set(0.25, 0.5);
    texture.repeat.set(2, 3);
    const patch = createDetailNormalShaderPatch(texture, 0.75);
    // Later edits to the texture's transform leave the registered one alone.
    texture.offset.set(0.75, 0.125);
    texture.repeat.set(4, 5);
    texture.updateMatrix();
    const shader: Parameters<typeof patch.apply>[0] = {
      vertexShader: THREE.ShaderLib.physical.vertexShader,
      fragmentShader: THREE.ShaderLib.physical.fragmentShader,
      uniforms: {},
    };
    patch.apply(shader);
    const transform: unknown = shader.uniforms.detailNormalTransform?.value;
    assert.ok(transform instanceof THREE.Matrix3);
    // Column-major scale by repeat, then translation by offset; adding zero
    // folds the -0 of an unrotated sine term.
    assert.deepEqual(
      transform.elements.map((value: number): number => value + 0),
      [2, 0, 0, 0, 3, 0, 0.25, 0.5, 1],
    );
    assert.notEqual(transform, texture.matrix);
    assert.equal(shader.uniforms.detailNormalMap?.value, texture);
    assert.equal(shader.uniforms.detailNormalScale?.value, 0.75);
    assert.match(shader.vertexShader, /vDetailNormalUv = \( detailNormalTransform \* vec3\( uv, 1\.0 \) \)\.xy;/u);
    texture.dispose();
  });
});
