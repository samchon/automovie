import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsRollingResistance } from "../index";
import { acceptedProperty } from "../internal/test/acceptedProperty";

test("rolling traction balances linear and angular acceleration under a push or a torque", () => {
  const traction = AutoMoviePhysicsRollingResistance.traction;
  const given = { mass: 2, inertia: 0.008, radius: 0.1, force: 0.56, moment: 0 };
  const first = traction(given);
  assert.ok(first.success);
  assert.ok(Math.abs(first.value + 0.16) < 1e-15);
  for (const [length, mass, time] of [[1, 1, 1], [8, 0.25, 2], [0.25, 4, 0.5]] as const) {
    const scale = mass * length / (time * time);
    for (const [force, moment] of [[0.56, 0], [0, 0.028], [-0.56, -0.028]] as const) {
      const input = {
        mass: given.mass * mass, inertia: given.inertia * mass * length * length,
        radius: given.radius * length, force: force * scale, moment: moment * scale * length,
      };
      const result = traction(input);
      assert.ok(result.success);
      const acceleration = (input.force + result.value) / input.mass;
      const angular = (input.moment - result.value * input.radius) / input.inertia;
      assert.ok(Math.abs(acceleration - input.radius * angular) <= 1e-14);
    }
  }
  for (const invalid of [{ mass: 0 }, { inertia: -1 }, { radius: 0 }, { force: Infinity }, { moment: NaN }])
    assert.equal(traction({ ...given, ...invalid }).success, false);
  assert.deepEqual(traction(given), first);
});

test("a finite rolling reaction survives an underflowing share or overflowing torque per radius", () => {
  const small = AutoMovieGeometryMath.pow(2, -600);
  // T = m M r / (m r² + I). The smaller denominator term is below half an ulp in both cases.
  for (const sign of [1, -1, 1]) {
    for (const [mass, inertia, radius, torque, expected] of [
      [small, 1 / small, 1, 1 / small, small],
      [1, 1, AutoMovieGeometryMath.pow(2, -500), 1 / small, AutoMovieGeometryMath.pow(2, 100)],
    ] as const) {
      const result = AutoMoviePhysicsRollingResistance.traction({ mass, inertia, radius, force: 0, moment: sign * torque });
      assert.ok(result.success);
      assert.equal(result.value, sign * expected);
    }
  }
});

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
