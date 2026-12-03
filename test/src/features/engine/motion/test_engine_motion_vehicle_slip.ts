import { AutoMovieEngineMotionVehicle } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Reads free and locked tyres, checks Ackermann continuity and the grip limit.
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
