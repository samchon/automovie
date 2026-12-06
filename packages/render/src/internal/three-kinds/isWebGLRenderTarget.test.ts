import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isWebGLRenderTarget } from "./isWebGLRenderTarget";

describe("isWebGLRenderTarget", (): void => {
  test("recognizes WebGL targets, cube and 3D ones included", (): void => {
    for (const target of [new THREE.WebGLRenderTarget(4, 4), new THREE.WebGLCubeRenderTarget(4), new THREE.WebGL3DRenderTarget(4, 4, 4)])
      assert.equal(isWebGLRenderTarget(target), true, target.constructor.name);
  });

  test("rejects the renderer-neutral base target", (): void => {
    assert.equal(isWebGLRenderTarget(new THREE.RenderTarget(4, 4)), false);
  });
});
