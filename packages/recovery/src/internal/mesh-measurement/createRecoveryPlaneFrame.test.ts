import { nrows } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { createRecoveryPlaneFrame } from "./createRecoveryPlaneFrame";

/**
 * Rounding of `u`, the product of two normalized components. One rounding is at
 * most `Number.EPSILON / 2` of the value. Normalizing rounds a square, which the
 * root halves, the root, a reciprocal and a product: 3.5 roundings. Two of them
 * and the product of both are 8 roundings.
 */
const ROUNDING: number = 4 * Number.EPSILON;

describe("createRecoveryPlaneFrame", (): void => {
  /** Compare the frame of a plane through `origin` with its expected axes. */
  function expectFrame(
    origin: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
    reference: AutoMovieVector3Tuple,
    axes: readonly [n: AutoMovieVector3Tuple, u: AutoMovieVector3Tuple, v: AutoMovieVector3Tuple],
  ): void {
    const { origin: placed, n, u, v } = requireRecoveryValue(createRecoveryPlaneFrame(origin, normal, reference));
    assert.deepEqual(placed, origin);
    assert.ok(nrows([n, u, v], axes, ROUNDING), JSON.stringify({ n, u, v }));
  }

  test("creates a right-handed normalized plane from a tilted reference", (): void => {
    expectFrame([5, 7, 11], [0, 0, 4], [0, 2, 6], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]);
  });

  test("takes v from the reference's in-plane part and u as v x n", (): void => {
    // The reference [1, 0, 1] keeps [1, 0, 0] in the plane z = const, and [1, 0, 0] x [0, 0, 1] = [0, -1, 0].
    expectFrame([1, 2, 3], [0, 0, 2], [1, 0, 1], [[0, 0, 1], [0, -1, 0], [1, 0, 0]]);
  });

  test("reads only the direction of the reference and the normal", (): void => {
    for (const length of [1e-9, 1, 1e9])
      expectFrame([0, 0, 0], [0, 0, length], [0, length, 0], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]);
    // A reference 1e-9 radians away from the normal still has a direction in the plane.
    expectFrame([0, 0, 0], [0, 0, 1], [0, 1e-9, 1], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]);
  });

  test("refuses a zero normal and a reference parallel to the normal", (): void => {
    const cases = [
      [createRecoveryPlaneFrame([0, 0, 0], [0, 0, 0], [0, 1, 0]), /Cutting plane normal is zero/u],
      [createRecoveryPlaneFrame([0, 0, 0], [0, 0, 1], [0, 0, -2]), /Plane reference is parallel to its normal/u],
      [createRecoveryPlaneFrame([0, 0, 0], [0, 0, 1], [0, 0, 3]), /Plane reference is parallel to its normal/u],
    ] as const;
    for (const [refused, diagnostic] of cases) {
      assert.equal(refused.success, false);
      assert.match(refused.errors[0]!.reason, diagnostic);
      assert.equal(refused.value, null);
    }
  });
});
