import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsRollingResistance } from "../index";
import { acceptedProperty } from "../internal/test/acceptedProperty";

describe("Rolling-resistance contact lever arm", (): void => {
  test("computes lever arm as coefficient times radius and rescales linearly with length", (): void => {
    const base: number = acceptedProperty(AutoMoviePhysicsRollingResistance.leverArm({
      coefficient: 0.015,
      radius: 0.35,
    }));
    assert.ok(nclose(base, 0.015 * 0.35, 1e-12));

    const sL: number = 2.75;
    const scaled: number = acceptedProperty(AutoMoviePhysicsRollingResistance.leverArm({
      coefficient: 0.015,
      radius: 0.35 * sL,
    }));
    assert.ok(nclose(scaled / base, sL, 1e-12));

    // Across unrelated coefficients and radii spanning orders of magnitude.
    for (const [coefficient, radius] of [
      [0.001, 0.005],
      [0.08, 0.22],
      [0.25, 2.5],
    ] as const) {
      const a: number = acceptedProperty(AutoMoviePhysicsRollingResistance.leverArm({ coefficient, radius }));
      const b: number = acceptedProperty(AutoMoviePhysicsRollingResistance.leverArm({ coefficient, radius: radius * sL }));
      assert.ok(nclose(a, coefficient * radius, 1e-12));
      assert.ok(nclose(b / a, sL, 1e-12));
    }
  });

  test("reports invalid rolling measurements separately from zero resistance", (): void => {
    assert.equal(acceptedProperty(AutoMoviePhysicsRollingResistance.leverArm({ coefficient: 0, radius: 0.35 })), 0);
    for (const [coefficient, radius, values] of [
      [-0.02, 0.35, [-0.02]],
      [Number.NaN, 0.35, [Number.NaN]],
      [Infinity, 0.35, [Infinity]],
      [0.02, 0, [0]],
      [0.02, -0.1, [-0.1]],
      [0.02, Number.NaN, [Number.NaN]],
      [-1, -2, [-1, -2]],
      [Number.MAX_VALUE, 2, [null]],
      [1e-300, 1e-200, [null]],
    ] as const) {
      const result = AutoMoviePhysicsRollingResistance.leverArm({ coefficient, radius });
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.deepEqual(
        result.errors.map(({ kind, severity, value }) => [kind, severity, value]),
        values.map((value) => ["range", "error", value]),
      );
    }
  });
});
