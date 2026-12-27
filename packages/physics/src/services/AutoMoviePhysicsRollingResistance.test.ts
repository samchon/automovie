import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsRollingResistance } from "../index";
import { acceptedProperty } from "../internal/test/acceptedProperty";

describe("Rolling-resistance contact lever arm", (): void => {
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
