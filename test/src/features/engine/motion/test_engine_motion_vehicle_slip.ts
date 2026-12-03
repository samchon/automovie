import { AutoMovieEngineMotionVehicle } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Reads free and locked tyres, checks Ackermann continuity and the grip limit.
 *
 * Scenarios:
 * 1. Sliding on a straight projects the wheel speed, or locks the rear tyres.
 * 2. A quarter-turned chassis reversing on a bend steers each wheel along its
 *    own contact velocity.
 * 3. A zero slide angle gives Ackermann steering in both directions.
 * 4. An impossible radius, insufficient grip and reversed axle velocity refuse.
 */
export function test_engine_motion_vehicle_slip(): void {
  const vehicle = {
    wheelbase: 3,
    rear: 1,
    track: 2,
    front: 1.5,
    friction: 1,
    peak: 10,
  };
  const slip = AutoMovieEngineMotionVehicle.prepareSlip(vehicle);
  const ackermann = AutoMovieEngineMotionVehicle.prepareAckermann(vehicle);
  const straight = {
    curvature: 0,
    angle: 30,
    speed: 4,
    acceleration: 0,
    handbrake: false,
  };
  const free = slip(straight);
  const locked = slip({ ...straight, handbrake: true });
  if (!free.success || !locked.success)
    throw new Error("straight slide refused");
  TestValidator.equals(
    "countersteer",
    nclose(free.value.steer.mean, -30, 1e-12),
    true,
  );
  TestValidator.equals(
    "rolling projection",
    nclose(free.value.wheel, 2 * Math.sqrt(3), 1e-12),
    true,
  );
  TestValidator.equals("locked", locked.value.wheel, 0);

  const bent = slip({
    ...straight,
    curvature: 0.6,
    speed: 2,
    angle: -90,
    reverse: true,
  });
  if (!bent.success) throw new Error("reverse slide on a bend refused");
  // The quarter turn projects the centre velocity to (0.8, 0.9). The rear
  // axle's lateral velocity is 1.7 and the front axle's is -0.1. The two
  // front wheels have longitudinal velocities 1.5 and 0.3.
  const degrees: number = 180 / Math.PI;
  TestValidator.predicate(
    "reverse countersteer and turning radius",
    nclose(bent.value.steer.left, -degrees * Math.atan(1 / 15), 1e-12) &&
      nclose(bent.value.steer.right, -degrees * Math.atan(1 / 3), 1e-12) &&
      nclose(bent.value.steer.mean, -degrees * Math.atan(1 / 9), 1e-12) &&
      nclose(bent.value.steer.radius, Math.sqrt(370) / 6, 1e-12),
  );
  TestValidator.predicate(
    "reverse rolling and rear slip",
    nclose(bent.value.wheel, -1.8, 1e-12) &&
      nclose(bent.value.rear, degrees * Math.atan(17 / 9), 1e-12) &&
      !bent.value.held,
  );

  for (const reverse of [false, true]) {
    const path = { ...straight, angle: 0, curvature: 0.1, reverse };
    const ideal = ackermann(path);
    const actual = slip(path);
    if (!ideal.success || !actual.success)
      throw new Error("steady turn refused");
    TestValidator.equals("zero slip steering", actual.value.steer, ideal.value);
  }
  for (const [path, expected] of [
    [{ ...straight, curvature: 2 }, "radius"],
    [{ ...straight, curvature: 0.1, speed: 20 }, "friction"],
    [{ ...straight, angle: 91 }, "angle"],
  ] as const) {
    const result = slip(path);
    TestValidator.equals(
      expected,
      result.success ? null : result.type,
      expected,
    );
  }
}
