import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";

describe("createSurfaceGraphicQuad", (): void => {
  test("places the box by face fractions from the top-left, with -Z toward the top", (): void => {
    const quad: THREE.BufferGeometry = createSurfaceGraphicQuad(2, 1, { x: 0.25, y: 0.5, width: 0.5, height: 0.25 });
    // left (0.25 - 0.5)·2, right (0.75 - 0.5)·2, top (0.5 - 0.5)·1, bottom (0.75 - 0.5)·1.
    assert.deepEqual(Array.from(quad.getAttribute("position").array), [-0.5, 0, 0, -0.5, 0, 0.25, 0.5, 0, 0.25, 0.5, 0, 0]);
    assert.deepEqual(Array.from(quad.getAttribute("uv").array), [0, 0, 0, 1, 1, 1, 1, 0]);
    assert.deepEqual(Array.from(quad.getIndex()?.array ?? []), [0, 1, 2, 0, 2, 3]);
  });

  test("winds both triangles toward +Y, the normal it carries", (): void => {
    const quad: THREE.BufferGeometry = createSurfaceGraphicQuad(1, 1, { x: 0, y: 0, width: 1, height: 1 });
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = quad.getAttribute("position");
    const index: number[] = Array.from(quad.getIndex()?.array ?? []);
    for (let t: number = 0; t < index.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(position, index[t + k]));
      const normal: THREE.Vector3 = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      assert.deepEqual(normal.toArray().map((value: number): number => value + 0), [0, 1, 0]);
    }
    assert.deepEqual(Array.from(quad.getAttribute("normal").array), [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]);
  });

  test("shows the requested image window", (): void => {
    const quad: THREE.BufferGeometry = createSurfaceGraphicQuad(1, 1, { x: 0, y: 0, width: 1, height: 1 }, { u0: 0.25, v0: 1, u1: 0.75, v1: 0 });
    assert.deepEqual(Array.from(quad.getAttribute("uv").array), [0.25, 1, 0.25, 0, 0.75, 0, 0.75, 1]);
  });
});
