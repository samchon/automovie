import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isFramebufferTexture } from "./isFramebufferTexture";

describe("isFramebufferTexture", (): void => {
  test("recognizes a texture copied from the framebuffer", (): void => {
    assert.equal(isFramebufferTexture(new THREE.FramebufferTexture(4, 4)), true);
  });

  test("rejects a depth texture and a render target's colour texture", (): void => {
    for (const texture of [new THREE.DepthTexture(4, 4), new THREE.WebGLRenderTarget(4, 4).texture])
      assert.equal(isFramebufferTexture(texture), false, texture.constructor.name);
  });
});
