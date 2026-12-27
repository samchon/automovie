import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { createSkinRest } from "../scene-assembly/createSkinRest";
import type { ISkinInfluences } from "./ISkinInfluences";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { listSkinInfluences } from "./listSkinInfluences";
import { prepareSkinInfluenceVisit } from "./prepareSkinInfluenceVisit";

function skin(joints: Uint16Array, weights: Float32Array): THREE.BufferGeometry {
  return new THREE.BufferGeometry()
    .setAttribute("skinIndex", new THREE.BufferAttribute(joints, 4))
    .setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4));
}

function used(joints: THREE.BufferAttribute, weights: THREE.BufferAttribute): number[] {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry()
    .setAttribute("skinIndex", joints)
    .setAttribute("skinWeight", weights);
  return [...listSkinInfluences(prepareSkinInfluenceVisit(geometry)!, joints.count).used];
}

describe("listSkinInfluences", (): void => {
  test("lists each joint some vertex weights, ascending and once", (): void => {
    const indices: THREE.BufferAttribute = new THREE.BufferAttribute(Uint16Array.of(7, 2, 9, 0, 2, 5, 7, 1), 4);
    const weights: THREE.BufferAttribute = new THREE.BufferAttribute(Float32Array.of(0.5, 0.5, 0, 0, 0.25, 0.25, 0.25, 0.25), 4);
    assert.deepEqual(used(indices, weights), [1, 2, 5, 7]);
  });

  test("ignores the slot of a zero weight, even joint 0, and lists nothing for no vertices", (): void => {
    const indices: THREE.BufferAttribute = new THREE.BufferAttribute(Uint16Array.of(0, 3, 0, 0), 4);
    const weights: THREE.BufferAttribute = new THREE.BufferAttribute(Float32Array.of(0, 1, 0, 0), 4);
    assert.deepEqual(used(indices, weights), [3]);
    const empty: THREE.BufferAttribute = new THREE.BufferAttribute(new Uint16Array(0), 4);
    assert.deepEqual(used(empty, new THREE.BufferAttribute(new Float32Array(0), 4)), []);
  });

  test("reads normalized weights through three's accessors", (): void => {
    const indices: THREE.BufferAttribute = new THREE.BufferAttribute(Uint8Array.of(4, 6, 8, 10), 4);
    const weights: THREE.BufferAttribute = new THREE.BufferAttribute(Uint8Array.of(255, 0, 1, 0), 4, true);
    assert.deepEqual(used(indices, weights), [4, 8]);
  });

  test("lists the influences beyond four after those of the attributes", (): void => {
    const geometry: THREE.BufferGeometry = skin(Uint16Array.of(300, 2, 0, 0, 1, 0, 0, 0), Float32Array.of(0.25, 0.5, 0, 0, 1, 0, 0, 0));
    geometry.setAttribute("skinRest", new THREE.BufferAttribute(Float32Array.of(0, 2, 2, 0), 2));
    geometry.userData.automovieSkinRest = createSkinRest([12, 0.125, 400, 0.125]);
    const list: ISkinInfluences = listSkinInfluences(prepareSkinInfluenceVisit(geometry)!, 2);
    assert.deepEqual([...list.firsts], [0, 4, 5]);
    assert.deepEqual([...list.joints], [300, 2, 12, 400, 1].map((joint: number): number => joint * SKIN_JOINT_STRIDE));
    assert.deepEqual([...list.weights], [0.25, 0.5, 0.125, 0.125, 1]);
    assert.deepEqual([...list.used], [1, 2, 12, 300, 400]);
    assert.equal(list.widest, 4);
    // Joint 1 moves its vertex alone.
    assert.deepEqual([...list.pairs], [2, 12, 2, 300, 2, 400, 12, 300, 12, 400, 300, 400]);
  });

  test("reads Float16BufferAttribute indices and weights through Three's half-float accessors", (): void => {
    // IEEE-754 half-float bit patterns: 1.0 -> 0x3c00 (15360), 3.0 -> 0x4200 (16896),
    // -0.0 -> 0x8000 (32768, nonzero raw bits but numerically zero via getX/Y/Z/W).
    const halfIndices: THREE.Float16BufferAttribute = new THREE.Float16BufferAttribute(
      new Uint16Array([
        THREE.DataUtils.toHalfFloat(1),
        THREE.DataUtils.toHalfFloat(3),
        THREE.DataUtils.toHalfFloat(5),
        THREE.DataUtils.toHalfFloat(7),
      ]),
      4,
    );
    const halfWeights: THREE.Float16BufferAttribute = new THREE.Float16BufferAttribute(
      new Uint16Array([
        THREE.DataUtils.toHalfFloat(1),
        0x8000,
        THREE.DataUtils.toHalfFloat(0.25),
        THREE.DataUtils.toHalfFloat(0),
      ]),
      4,
    );
    // Accessor-equivalent result must decode joints [1, 5], never raw uint16 codes
    // [15360, 16896, ...] and must treat -0.0 (0x8000) as zero weight.
    assert.deepEqual(used(halfIndices, halfWeights), [1, 5]);
  });
});
