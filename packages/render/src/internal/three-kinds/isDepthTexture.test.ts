import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isDepthTexture } from "./isDepthTexture";

describe("isDepthTexture", (): void => {
  test("recognizes a depth texture", (): void => {
    assert.equal(isDepthTexture(new THREE.DepthTexture(4, 4)), true);
  });

  test("rejects a framebuffer copy and a render target's colour texture", (): void => {
    for (const texture of [new THREE.FramebufferTexture(4, 4), new THREE.WebGLRenderTarget(4, 4).texture])
      assert.equal(isDepthTexture(texture), false, texture.constructor.name);
  });
});
