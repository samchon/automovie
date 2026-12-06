import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isWebGLCubeRenderTarget } from "./isWebGLCubeRenderTarget";

describe("isWebGLCubeRenderTarget", (): void => {
  test("recognizes a target whose texture is a cube texture", (): void => {
    assert.equal(isWebGLCubeRenderTarget(new THREE.WebGLCubeRenderTarget(4)), true);
  });

  test("rejects flat, array and volume targets", (): void => {
    for (const target of [
      new THREE.WebGLRenderTarget(4, 4),
      new THREE.WebGLArrayRenderTarget(4, 4, 2),
      new THREE.WebGL3DRenderTarget(4, 4, 4),
      new THREE.RenderTarget(4, 4),
    ])
      assert.equal(isWebGLCubeRenderTarget(target), false, target.constructor.name);
  });
});
