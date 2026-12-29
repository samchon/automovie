import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsRollingResistance } from "../index";
import { acceptedProperty } from "../internal/test/acceptedProperty";

describe("Rolling-resistance contact lever arm", (): void => {
  test("recalculates a wheel after each edit and restores the lever and ordered findings", () => {
    const lever = AutoMoviePhysicsRollingResistance.leverArm;
    const wheel = { coefficient: 1 / 32, radius: 0.5 };
    const original = lever(wheel);
    assert.deepEqual(original, { success: true, value: 1 / 64 });
    for (const [coefficient, radius, expected] of [
      [1 / 16, 0.5, 1 / 32],
      [1 / 16, 2, 1 / 8],
      [-1, -2, null],
      [Number.MIN_VALUE, 0.5, null],
      [Number.MAX_VALUE, 2, null],
      [0, 2, 0],
      [1 / 32, 0.5, 1 / 64],
    ] as const) {
      wheel.coefficient = coefficient;
      wheel.radius = radius;
      const measured = lever(wheel);
      assert.deepEqual(measured, lever({ coefficient, radius }));
      if (expected === null) {
        assert.ok(!measured.success);
        assert.equal(measured.value, null);
        assert.deepEqual(measured.errors.map(({ value }) => value), coefficient < 0 ? [-1, -2] : [null]);
      } else assert.equal(acceptedProperty(measured), expected);
    }
    assert.deepEqual(lever(wheel), original);
  });

  test("reads each wheel measurement once per positive calculation", () => {
    for (const count of [8, 16]) {
      let coefficients = 0;
      let radii = 0;
      const wheel = {
        get coefficient() { ++coefficients; return 1 / 16; },
        get radius() { return ++radii / 4; },
      };
      for (let i = 1; i <= count; ++i)
        assert.equal(acceptedProperty(AutoMoviePhysicsRollingResistance.leverArm(wheel)), i / 64);
      assert.deepEqual([coefficients, radii], [count, count]);
    }
  });

  test("rolls without resistance at a coefficient of zero, and refuses what no wheel has", (): void => {
    assert.equal(acceptedProperty(AutoMoviePhysicsRollingResistance.leverArm({ coefficient: 0, radius: 0.35 })), 0);
    for (const [coefficient, radius, values] of [
      [-0.02, 0.35, [-0.02]],
      [0.02, 0, [0]],
      [-0.02, -0.1, [-0.02, -0.1]],
    ] as const) {
      const result = AutoMoviePhysicsRollingResistance.leverArm({ coefficient, radius });
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.deepEqual(result.errors.map((error) => [error.kind, error.value]), values.map((wrong) => ["range", wrong]));
    }
  });
});
