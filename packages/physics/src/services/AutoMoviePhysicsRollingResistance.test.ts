import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsRollingResistance } from "../index";

describe("Rolling-resistance contact lever arm", (): void => {
  test("computes lever arm as coefficient times radius and rescales linearly with length", (): void => {
    const base: number = AutoMoviePhysicsRollingResistance.leverArm({
      coefficient: 0.015,
      radius: 0.35,
    });
    assert.ok(nclose(base, 0.015 * 0.35, 1e-12));

    const sL: number = 2.75;
    const scaled: number = AutoMoviePhysicsRollingResistance.leverArm({
      coefficient: 0.015,
      radius: 0.35 * sL,
    });
    assert.ok(nclose(scaled / base, sL, 1e-12));

    // Across unrelated coefficients and radii spanning orders of magnitude.
    for (const [coefficient, radius] of [
      [0.001, 0.005],
      [0.08, 0.22],
      [0.25, 2.5],
    ] as const) {
      const a: number = AutoMoviePhysicsRollingResistance.leverArm({ coefficient, radius });
      const b: number = AutoMoviePhysicsRollingResistance.leverArm({ coefficient, radius: radius * sL });
      assert.ok(nclose(a, coefficient * radius, 1e-12));
      assert.ok(nclose(b / a, sL, 1e-12));
    }
  });

  test("returns 0 on non-positive or non-finite coefficient or radius", (): void => {
    for (const props of [
      { coefficient: 0, radius: 0.35 },
      { coefficient: -0.02, radius: 0.35 },
      { coefficient: Number.NaN, radius: 0.35 },
      { coefficient: Number.POSITIVE_INFINITY, radius: 0.35 },
      { coefficient: 0.02, radius: 0 },
      { coefficient: 0.02, radius: -0.1 },
      { coefficient: 0.02, radius: Number.NaN },
    ]) {
      assert.equal(AutoMoviePhysicsRollingResistance.leverArm(props), 0);
    }
  });
});
