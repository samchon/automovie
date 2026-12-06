import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createTransitionDisplays } from "./createTransitionDisplays";
import type { ITransitionDisplays } from "./ITransitionDisplays";

describe("createTransitionDisplays", (): void => {
  test("puts one unculled replay quad in its own scene, with an empty overlay and no held copy", (): void => {
    const displays: ITransitionDisplays = createTransitionDisplays();
    assert.deepEqual(displays.frame.children, [displays.quad]);
    assert.equal(displays.quad.material, displays.material);
    assert.equal(displays.quad.frustumCulled, false);
    assert.equal(displays.overlay.children.length, 0);
    assert.notEqual(displays.overlay, displays.frame);
    assert.equal(displays.copies.length, 0);
  });

  test("replays raw bytes: no depth, no blending and an empty source", (): void => {
    const { material }: ITransitionDisplays = createTransitionDisplays();
    assert.equal(material.depthTest, false);
    assert.equal(material.depthWrite, false);
    assert.equal(material.blending, THREE.NoBlending);
    assert.equal(material.glslVersion, THREE.GLSL3);
    assert.equal(material.uniforms.tSource?.value, null);
  });

  test("opens separate fade and dissolve compositors at 1 × 1 until the first composite", (): void => {
    const displays: ITransitionDisplays = createTransitionDisplays();
    assert.notEqual(displays.fade, displays.dissolve);
    for (const compositor of [displays.fade, displays.dissolve])
      assert.deepEqual([compositor.width, compositor.height, compositor.disposed], [1, 1, false]);
  });

  test("gives the replay camera the unit clip box", (): void => {
    const { camera }: ITransitionDisplays = createTransitionDisplays();
    assert.deepEqual(
      [camera.left, camera.right, camera.top, camera.bottom, camera.near, camera.far],
      [-1, 1, 1, -1, 0, 1],
    );
  });
});
