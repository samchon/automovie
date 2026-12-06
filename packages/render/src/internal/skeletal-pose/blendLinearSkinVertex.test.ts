import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { blendLinearSkinVertex } from "./blendLinearSkinVertex";

/** Column-major joint matrices packed back to back, sixteen numbers each. */
function joints(...matrices: THREE.Matrix4[]): Float64Array {
  return Float64Array.from(matrices.flatMap((matrix: THREE.Matrix4): number[] => matrix.elements));
}

/** Identity, a 10 m shift along +X, a uniform scale of 2 and a quarter turn about +Z, at offsets 0, 16, 32 and 48. */
const T: Float64Array = joints(
  new THREE.Matrix4(),
  new THREE.Matrix4().makeTranslation(10, 0, 0),
  new THREE.Matrix4().makeScale(2, 2, 2),
  new THREE.Matrix4().makeRotationZ(Math.PI / 2),
);

function blend(weights: [number, number, number, number], point: [number, number, number]): number[] {
  const out: Float32Array = new Float32Array(6).fill(-1);
  blendLinearSkinVertex(T, 0, 16, 32, 48, ...weights, ...point, out, 3);
  return [...out];
}

describe("blendLinearSkinVertex", (): void => {
  test("moves the point by one joint with its whole weight, writing three numbers at the offset", (): void => {
    assert.deepEqual(blend([1, 0, 0, 0], [1, 2, 3]), [-1, -1, -1, 1, 2, 3]);
    assert.deepEqual(blend([0, 1, 0, 0], [1, 2, 3]), [-1, -1, -1, 11, 2, 3]);
    assert.deepEqual(blend([0, 0, 1, 0], [1, 2, 3]), [-1, -1, -1, 2, 4, 6]);
  });

  test("sums each joint's transformed point times its weight", (): void => {
    // Half identity, half shifted: (1 + 11) / 2 along X.
    assert.deepEqual(blend([0.5, 0.5, 0, 0], [1, 2, 3]), [-1, -1, -1, 6, 2, 3]);
    // A quarter each of (1, 0, 0), (11, 0, 0), (2, 0, 0) and the turned (0, 1, 0).
    const quarter: number[] = blend([0.25, 0.25, 0.25, 0.25], [1, 0, 0]).slice(3);
    assert.ok(Math.abs((quarter[0] ?? NaN) - 3.5) < 1e-6);
    assert.ok(Math.abs((quarter[1] ?? NaN) - 0.25) < 1e-6);
    assert.equal(quarter[2], 0);
  });

  test("reads one joint at any offset, as many slots may name it", (): void => {
    const out: Float32Array = new Float32Array(3);
    blendLinearSkinVertex(T, 16, 16, 16, 16, 0.25, 0.25, 0.25, 0.25, 0, 0, 0, out, 0);
    assert.deepEqual([...out], [10, 0, 0]);
  });
});
