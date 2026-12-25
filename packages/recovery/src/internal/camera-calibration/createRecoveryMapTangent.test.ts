import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createRecoveryMapTangent } from "./createRecoveryMapTangent";

describe("createRecoveryMapTangent", (): void => {
  test("takes tangent directions orthogonal to a unit seed", (): void => {
    assert.deepEqual(createRecoveryMapTangent([1, 0, 0]), [[0, 1, 0], [0, 0, 1]]);
  });

  test("reads a direction of any length and refuses only the zero vector", (): void => {
    assert.deepEqual(createRecoveryMapTangent([2, 0, 0]), createRecoveryMapTangent([1, 0, 0]));
    // A unit vector that was saved with six digits.
    const saved: [number, number, number][] = createRecoveryMapTangent([0.267261, 0.534522, 0.801784]);
    for (const row of saved) assert.ok(Math.abs(Math.hypot(...row) - 1) <= 1e-15, "unit directions");
    assert.throws(() => createRecoveryMapTangent([0, 0, 0]), { termination: "singular" });
    assert.throws(() => createRecoveryMapTangent([Number.NaN, 0, 1]), { termination: "singular" });
    assert.throws(() => createRecoveryMapTangent([Infinity, 0, 1]), { termination: "singular" });
  });

  test("builds an oriented tangent basis for a unit translation", (): void => {
    // At positive z, the least-aligned axis is x and its oriented companion
    // is y. These values are exact.
    assert.deepEqual(createRecoveryMapTangent([0, 0, 1]), [[1, 0, 0], [0, 1, 0]]);
    const t: [number, number, number] = [0.6, 0, 0.8];
    const tangent: [number, number, number][] = createRecoveryMapTangent(t);
    const a: [number, number, number] = tangent[0]!;
    const b: [number, number, number] = tangent[1]!;
    function dot(p: readonly number[], q: readonly number[]): number {
      return p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!;
    }
    for (const [value, expected] of [
      [dot(a, a), 1],
      [dot(b, b), 1],
      [dot(a, t), 0],
      [dot(b, t), 0],
      [dot(a, b), 0],
    ] as const)
      assert.ok(Math.abs(value - expected) <= 1e-15, "an orthonormal tangent basis");
  });
});
