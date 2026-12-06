import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryMapTangent } from "./createRecoveryMapTangent";

describe("createRecoveryMapTangent", (): void => {
  test("takes tangent directions orthogonal to a unit seed", (): void => {
    assert.deepEqual(createRecoveryMapTangent([1, 0, 0]), [[0, 1, 0], [0, 0, 1]]);
    assert.throws(() => createRecoveryMapTangent([2, 0, 0]), /unit seed translation/u);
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
    assert.throws(() => createRecoveryMapTangent([0, 0, 2]), /unit seed translation/u);
  });
});
