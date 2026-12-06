import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compareTotalQuaternion } from "./compareTotalQuaternion";

describe("compareTotalQuaternion", () => {
  const q = (x: number, y: number, z: number, w: number): IAutoMovieQuaternion => ({
    x,
    y,
    z,
    w,
  });

  test("orders by x, then y, then z, then w", () => {
    assert.equal(compareTotalQuaternion(q(0, 9, 9, 9), q(1, 0, 0, 0)), -1);
    assert.equal(compareTotalQuaternion(q(1, 0, 9, 9), q(1, 1, 0, 0)), -1);
    assert.equal(compareTotalQuaternion(q(1, 1, 0, 9), q(1, 1, 1, 0)), -1);
    assert.equal(compareTotalQuaternion(q(1, 1, 1, 0), q(1, 1, 1, 1)), -1);
    assert.equal(compareTotalQuaternion(q(1, 1, 1, 1), q(1, 1, 1, 1)), 0);
  });

  test("keeps a rotation and its negation apart, the same turn as two records", () => {
    const half: number = Math.SQRT1_2;
    assert.deepStrictEqual(
      [
        compareTotalQuaternion(q(0, half, 0, half), q(-0, -half, -0, -half)),
        compareTotalQuaternion(q(-0, -half, -0, -half), q(0, half, 0, half)),
      ],
      [1, -1],
    );
  });

  test("tells the mirror's negated identity components apart", () => {
    // The mirror turn (x, -y, -z, w) of the identity flips zeros to negative zeros.
    assert.equal(compareTotalQuaternion(q(0, -0, -0, 1), q(0, 0, 0, 1)), -1);
  });
});
