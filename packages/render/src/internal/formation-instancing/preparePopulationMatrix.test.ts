import type { IAutoMoviePopulationSlot } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { preparePopulationMatrix } from "./preparePopulationMatrix";

const POINTS: readonly THREE.Vector3[] = [new THREE.Vector3(), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0.5, 2, -3)];

/** A member turned a quarter about +Y, whose X axis is mirrored and twice as long. */
const MEMBER = {
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, scale3: { x: -2, y: 1, z: 1 },
} as unknown as IAutoMoviePopulationSlot;

describe("preparePopulationMatrix", (): void => {
  test("carries a mirrored member after its own cue, to where its batch mirrors it back", (): void => {
    const matrix = preparePopulationMatrix();
    // What carries the member turns it a quarter about +X and lifts it by five.
    const carry: THREE.Matrix4 = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 5, 0, 1, 0, 0, 0, 0, 0, 1);
    const state = { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 90 };
    const place: THREE.Vector3 = new THREE.Vector3(3, 1, 4);
    for (const mirrored of [false, true]) {
      const placed: THREE.Matrix4 = matrix(MEMBER, null, place, mirrored, state, carry);
      for (const point of POINTS) {
        // Both quarter turns make a half turn, which takes (x, z) to (-x, -z).
        const [x, y, z] = [3 + 2 * point.x, 1 + point.y, 4 - point.z];
        const drawn: THREE.Vector3 = point.clone().applyMatrix4(placed);
        if (mirrored) drawn.x *= -1;
        assert.ok(drawn.distanceTo(new THREE.Vector3(x, 5 - z, y)) < 1e-12, drawn.toArray().join());
      }
    }
  });

  test("draws nothing of a member that is out of the picture, carried or not", (): void => {
    const matrix = preparePopulationMatrix();
    const gone = { present: false, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 };
    for (const carry of [undefined, new THREE.Matrix4().makeTranslation(1, 2, 3)])
      assert.equal(Math.abs(matrix(MEMBER, null, new THREE.Vector3(), false, gone, carry).determinant()), 0);
  });
});
