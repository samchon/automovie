import * as THREE from "three";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderDetailNormalShading } from "../index";

test("detail-normal registration snapshots the UV transform while borrowing the texture", (): void => {
  const texture: THREE.Texture = new THREE.Texture();
  texture.offset.set(0.25, 0.5);
  texture.repeat.set(2, 3);
  const patch: ReturnType<typeof AutoMovieRenderDetailNormalShading.createShaderPatch> =
    AutoMovieRenderDetailNormalShading.createShaderPatch(texture, 0.75);
  texture.offset.set(0.75, 0.125);
  texture.repeat.set(4, 5);
  texture.updateMatrix();
  const shader: Parameters<typeof patch.apply>[0] = {
    vertexShader: THREE.ShaderLib.physical.vertexShader,
    fragmentShader: THREE.ShaderLib.physical.fragmentShader,
    uniforms: {} as Record<string, THREE.IUniform>,
  };
  patch.apply(shader);
  const captured: THREE.Matrix3 = shader.uniforms.detailNormalTransform!.value;
  const expected: number[] = [2, 0, 0, 0, 3, 0, 0.25, 0.5, 1];
  assert.equal(
    captured.elements.every((value: number, index: number): boolean =>
      nclose(value, expected[index]!, 0),
    ),
    true,
    "the captured affine transform retains its registration values",
  );
  assert.equal(
    captured !== texture.matrix && !captured.equals(texture.matrix),
    true,
    "the matrix is separately owned",
  );
  assert.equal(
    shader.uniforms.detailNormalMap!.value === texture,
    true,
    "the texture stays borrowed",
  );
  assert.equal(
    nclose(shader.uniforms.detailNormalScale!.value, 0.75, 0),
    true,
    "strength stays the registered value",
  );
  texture.dispose();
});
