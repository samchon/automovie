import { AutoMovieEngineMotionVehicle } from "@automovie/engine";
import type { IAutoMovieMotionVehicle } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * `AutoMovieEngineMotionVehicle.ackermann`, `rate`, `lean` and `fork` give a
 * vehicle's steering, wheel path rates and two-wheeler lean in closed form.
 *
 * Scenarios:
 *
 * 1. Ackermann angles at a 5 m radius on a 2.7 m wheelbase and a 1.6 m track, with
 *    the trajectory point on the rear axle and then half a wheelbase ahead of it,
 *    match `atan(L / (R ∓ w/2))` worked from the rear axle's radius `sqrt(ρ² −
 *    rear²)`, and the outer and inner wheels keep the Ackermann identity `cot
 *    δ_out − cot δ_in = w / L` over a curvature grid.
 * 2. A straight gives exact zeros and an infinite radius; a curve whose radius
 *    squared overflows binary64 steers by `L κ` to 1e-12 relative; a mirrored
 *    curve swaps and negates the wheels; reversing negates them; scaling every
 *    length by `c` and the curvature by `1 / c` keeps every angle; repeated
 *    calls agree bitwise.
 * 3. A trajectory radius shorter than the trajectory point's distance to the rear axle is
 *    refused.
 * 4. Wheel path rates are the wheels' distances to the turn centre over the trajectory
 *    point's, 1 for the trajectory point itself and on a straight, and mirror with
 *    the wheel and the curve.
 * 5. Lean at 10 m/s on a 20 m radius is `atan(v² / gR)` = 27.0°, negated on a
 *    mirrored turn, unchanged at the same `v² κ` (Froude scaling), and
 *    increased by `asin(t sin φ₀ / (h − t))` for a tyre of crown `t`.
 * 6. Fork steer is `atan(L κ cos φ / cos ε)`, the bicycle model's `atan(L κ)` with
 *    no caster and no lean.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each steering, rate, lean and fork closed form, the refusal and the mirror, reverse, scale and determinism properties checked.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the four owner functions directly on literal geometry, curvature grids and their mirrored, reversed and scaled variants.
 * @evidence contracts/development/testing.md#independent-expectations Expectations are worked from the turn-centre geometry with `1 / κ` radii, the Ackermann cotangent identity, the 27.0° lean A4 gives for 10 m/s on 20 m, and the cited tyre and fork relations, each to 1e-12 degrees or tighter than any plausible defect.
 */
export function test_engine_motion_vehicle_steering(): void {
  const DEG: number = 180 / Math.PI;
  const wheelbase: number = 2.7;
  const track: number = 1.6;

  // 1. Hand-worked angles at a 5 m trajectory radius.
  for (const rear of [0, wheelbase / 2]) {
    const radius: number = Math.sqrt(25 - rear * rear);
    const steer: IAutoMovieMotionVehicle.ISteer = steered({
      wheelbase,
      track,
      rear,
      curvature: 0.2,
    });
    TestValidator.predicate(
      `left (inner) wheel with the trajectory point ${rear} m ahead`,
      nclose(
        steer.left,
        Math.atan(wheelbase / (radius - track / 2)) * DEG,
        1e-12,
      ),
    );
    TestValidator.predicate(
      `right (outer) wheel with the trajectory point ${rear} m ahead`,
      nclose(
        steer.right,
        Math.atan(wheelbase / (radius + track / 2)) * DEG,
        1e-12,
      ),
    );
    TestValidator.predicate(
      `bicycle-model wheel with the trajectory point ${rear} m ahead`,
      nclose(steer.mean, Math.atan(wheelbase / radius) * DEG, 1e-12),
    );
    TestValidator.predicate(
      `rear axle radius with the trajectory point ${rear} m ahead`,
      nclose(steer.radius, radius, 1e-12),
    );
  }
  for (const curvature of [0.01, 0.05, 0.1, 0.2, 0.3]) {
    const steer: IAutoMovieMotionVehicle.ISteer = steered({
      wheelbase,
      track,
      rear: wheelbase / 2,
      curvature,
    });
    TestValidator.predicate(
      `Ackermann identity at curvature ${curvature}`,
      nclose(
        1 / Math.tan(steer.right / DEG) - 1 / Math.tan(steer.left / DEG),
        track / wheelbase,
        1e-12,
      ),
    );

    // 2. Mirror, reverse, scale and determinism.
    const mirrored: IAutoMovieMotionVehicle.ISteer = steered({
      wheelbase,
      track,
      rear: wheelbase / 2,
      curvature: -curvature,
    });
    TestValidator.predicate(
      `mirrored curve at ${curvature}`,
      mirrored.left === -steer.right &&
        mirrored.right === -steer.left &&
        mirrored.mean === -steer.mean,
    );
    const reversed: IAutoMovieMotionVehicle.ISteer = steered({
      wheelbase,
      track,
      rear: wheelbase / 2,
      curvature,
      reverse: true,
    });
    TestValidator.predicate(
      `reversed curve at ${curvature}`,
      reversed.left === mirrored.left && reversed.right === mirrored.right,
    );
    const scaled: IAutoMovieMotionVehicle.ISteer = steered({
      wheelbase: wheelbase * 3,
      track: track * 3,
      rear: wheelbase * 1.5,
      curvature: curvature / 3,
    });
    TestValidator.predicate(
      `scaled vehicle at ${curvature}`,
      nclose(scaled.left, steer.left, 1e-12) &&
        nclose(scaled.right, steer.right, 1e-12) &&
        nclose(scaled.radius, steer.radius * 3, 1e-9),
    );
    const again: IAutoMovieMotionVehicle.ISteer = steered({
      wheelbase,
      track,
      rear: wheelbase / 2,
      curvature,
    });
    TestValidator.predicate(
      `bitwise repeat at ${curvature}`,
      JSON.stringify(again) === JSON.stringify(steer),
    );
  }
  const straight: IAutoMovieMotionVehicle.ISteer = steered({
    wheelbase,
    track,
    rear: wheelbase / 2,
    curvature: 0,
  });
  TestValidator.predicate(
    "a straight steers nothing",
    straight.left === 0 &&
      straight.right === 0 &&
      straight.mean === 0 &&
      straight.radius === Infinity,
  );
  // A curve so gentle that its radius squared overflows binary64 still steers
  // by its small-angle limit, the bicycle model's `L κ` radians, with a finite
  // radius `1 / κ`.
  const gentle: number = 1e-200;
  const faint: IAutoMovieMotionVehicle.ISteer = steered({
    wheelbase,
    track,
    rear: wheelbase / 2,
    curvature: gentle,
  });
  // Relative to the expected value, since every angle is near 1e-198 degrees.
  const limit: number = wheelbase * gentle * DEG;
  TestValidator.predicate(
    "a curve whose radius squared overflows keeps its digits",
    (1 / gentle) ** 2 === Infinity &&
      nclose(faint.mean / limit, 1, 1e-12) &&
      nclose(faint.left / limit, 1, 1e-12) &&
      nclose(faint.right / limit, 1, 1e-12) &&
      nclose(faint.radius * gentle, 1, 1e-12),
  );

  // 3. A radius shorter than the rear offset.
  TestValidator.predicate(
    "a trajectory radius below the rear offset is refused",
    AutoMovieEngineMotionVehicle.ackermann({
      wheelbase,
      track,
      rear: 1.35,
      curvature: 1 / 1.3,
    }).success === false,
  );

  // 4. Wheel path rates against turn-centre distances.
  const rear: number = 1.35;
  const radius: number = Math.sqrt(25 - rear * rear);
  for (const [name, x, z, distance] of [
    ["inner rear", 0.8, -rear, radius - 0.8],
    ["outer rear", -0.8, -rear, radius + 0.8],
    ["inner front", 0.8, rear, Math.hypot(radius - 0.8, wheelbase)],
    ["outer front", -0.8, rear, Math.hypot(radius + 0.8, wheelbase)],
    ["trajectory point", 0, 0, 5],
  ] as const) {
    const ratio: number = AutoMovieEngineMotionVehicle.rate({
      rear,
      curvature: 0.2,
      position: { x, y: 0.3, z },
    });
    TestValidator.predicate(
      `${name} wheel rate`,
      nclose(ratio, distance / 5, 1e-12),
    );
    TestValidator.predicate(
      `${name} wheel rate mirrored`,
      AutoMovieEngineMotionVehicle.rate({
        rear,
        curvature: -0.2,
        position: { x: -x, y: 0.3, z },
      }) === ratio,
    );
    TestValidator.predicate(
      `${name} wheel rate on a straight`,
      AutoMovieEngineMotionVehicle.rate({
        rear,
        curvature: 0,
        position: { x, y: 0, z },
      }) === 1,
    );
  }

  // 5. Lean.
  const ideal: number = AutoMovieEngineMotionVehicle.lean({
    speed: 10,
    curvature: 1 / 20,
  });
  TestValidator.predicate(
    "lean at 10 m/s on 20 m",
    nclose(ideal, Math.atan(100 / (20 * 9.80665)) * DEG, 1e-12) &&
      nclose(ideal, 27.0, 0.05),
  );
  TestValidator.predicate(
    "lean on a mirrored turn",
    AutoMovieEngineMotionVehicle.lean({ speed: 10, curvature: -1 / 20 }) ===
      -ideal,
  );
  TestValidator.predicate(
    "lean at the same v² κ",
    nclose(
      AutoMovieEngineMotionVehicle.lean({ speed: 20, curvature: 1 / 80 }),
      ideal,
      1e-12,
    ),
  );
  const tyred: number = AutoMovieEngineMotionVehicle.lean({
    speed: 10,
    curvature: 1 / 20,
    tyre: { crown: 0.06, height: 0.6 },
  });
  TestValidator.predicate(
    "lean with a tyre crown",
    nclose(
      tyred,
      ideal + Math.asin((0.06 * Math.sin(ideal / DEG)) / 0.54) * DEG,
      1e-12,
    ) && tyred > ideal,
  );

  // 6. Fork steer.
  TestValidator.predicate(
    "fork steer with caster and lean",
    nclose(
      AutoMovieEngineMotionVehicle.fork({
        wheelbase: 1.4,
        caster: 25,
        curvature: 0.05,
        lean: 30,
      }),
      Math.atan((1.4 * 0.05 * Math.cos(30 / DEG)) / Math.cos(25 / DEG)) * DEG,
      1e-12,
    ),
  );
  TestValidator.predicate(
    "fork steer reduces to the bicycle model",
    nclose(
      AutoMovieEngineMotionVehicle.fork({
        wheelbase: 1.4,
        caster: 0,
        curvature: 0.05,
      }),
      Math.atan(1.4 * 0.05) * DEG,
      1e-12,
    ),
  );
}

/*
 * The steer angles of an admitted curve.
 */
function steered(
  props: IAutoMovieMotionVehicle.IAckermann,
): IAutoMovieMotionVehicle.ISteer {
  const result:
    | IAutoMovieMotionVehicle.ISuccess
    | IAutoMovieMotionVehicle.IFailure =
    AutoMovieEngineMotionVehicle.ackermann(props);
  if (result.success === false) throw new Error(result.reason);
  return result.value;
}
