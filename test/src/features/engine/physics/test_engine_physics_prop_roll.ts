import { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Pins the contact impulse and the no-slip roll that follows it.
 *
 * Scenarios:
 * 1. A translating solid ball skids, rolls and stops at the calculated seconds.
 * 2. An axle-constrained wheel starts rolling immediately and keeps its lane.
 * 3. An incline splits gravity between rolling translation and rotation.
 * 4. A larger contact gap, departing speed, axle-aligned speed and inadequate
 *    rolling traction are refused.
 */
export function test_engine_physics_prop_roll(): void {
  const gravity: number = 9.80665;
  const props: AutoMovieEnginePhysicalProp.IRoll = {
    radius: 0.25,
    gyration: 0.4,
    from: {
      position: { x: 0, y: 0.25, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    velocity: { x: 2.4, y: 0, z: 0 },
    spin: { x: 0, y: 0, z: 0 },
    surface: {
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 7, z: 0 },
      friction: 0.3,
      resistance: 0.04,
    },
    start: 4,
    end: 20,
  };
  const result: ReturnType<typeof AutoMovieEnginePhysicalProp.roll> =
    AutoMovieEnginePhysicalProp.roll(props);
  if (!result.success) throw new Error(result.fix);
  const plan: AutoMovieEnginePhysicalProp.IRollPlan = result.value;
  const initial: number = 2.4;
  const skidBrake: number = 0.3 * gravity;
  const spinUp: number = skidBrake / (0.4 * 0.25);
  const lockDelay: number = initial / (skidBrake + 0.25 * spinUp);
  const joined: number = initial - skidBrake * lockDelay;
  const rollingBrake: number = 0.04 * gravity / 1.4;
  TestValidator.predicate(
    "skid-to-roll second",
    nclose(plan.rolling, 4 + lockDelay, 1e-10),
  );
  TestValidator.predicate(
    "rest second",
    nclose(plan.rest, 4 + lockDelay + joined / rollingBrake, 1e-10),
  );
  TestValidator.equals(
    "event labels",
    plan.instants.map((event): string => event.label),
    ["rolling", "rest"],
  );
  for (const delta of [1.3, 0.1, 2.4, lockDelay, 0.1]) {
    const sample: ReturnType<typeof plan.at> = plan.at(plan.start + delta);
    const rollingTime: number = delta - lockDelay;
    const expected: number =
      rollingTime < 0
        ? initial - skidBrake * delta
        : joined - rollingBrake * rollingTime;
    const contact: number = sample.velocity.x + 0.25 * sample.angularVelocity.z;
    TestValidator.predicate(
      "centre speed",
      nclose(sample.velocity.x, expected, 1e-9),
    );
    TestValidator.predicate(
      "slip speed",
      nclose(
        contact,
        Math.max(0, initial - (skidBrake + 0.25 * spinUp) * delta),
        1e-9,
      ),
    );
    TestValidator.predicate(
      "contact height",
      nclose(sample.transform.position.y, 0.25, 1e-9),
    );
    const angle: number = rollingTime < 0
      ? spinUp * delta ** 2 / 2
      : spinUp * lockDelay ** 2 / 2 + (joined - rollingBrake * rollingTime / 2) * rollingTime / 0.25;
    TestValidator.predicate(
      "material rotation",
      nclose(sample.transform.rotation.z, -Math.sin(angle / 2), 1e-9),
    );
  }
  const final: ReturnType<typeof plan.at> = plan.at(plan.rest + 1);
  TestValidator.predicate(
    "stopping distance",
    nclose(
      final.transform.position.x,
      (initial + joined) * lockDelay / 2 + joined ** 2 / (2 * rollingBrake),
      1e-9,
    ),
  );
  TestValidator.predicate(
    "held final rate",
    nclose(final.angularVelocity.z, 0, 1e-9),
  );

  const wheel: AutoMovieEnginePhysicalProp.IRoll = {
    ...props,
    axis: { x: 0, y: 0, z: 3 },
    spin: undefined,
    surface: { ...props.surface, resistance: 0 },
  };
  const wheeled: ReturnType<typeof AutoMovieEnginePhysicalProp.roll> =
    AutoMovieEnginePhysicalProp.roll(wheel);
  if (!wheeled.success) throw new Error(wheeled.fix);
  TestValidator.predicate(
    "wheel rolls at release",
    wheeled.value.rolling === props.start,
  );
  TestValidator.predicate("unresisted wheel keeps its speed and lane",
    nclose(wheeled.value.at(5).velocity.x, 2.4, 1e-9) &&
    nclose(wheeled.value.at(5).transform.position.z, 0, 1e-9) &&
    wheeled.value.rest === Infinity);

  const slope: AutoMovieEnginePhysicalProp.IRoll = {
    ...props,
    from: {
      ...props.from,
      position: { x: 0.15, y: 0.2, z: 0 },
    },
    velocity: { x: 0, y: 0, z: 0 },
    spin: undefined,
    surface: { ...props.surface, normal: { x: 3, y: 4, z: 0 } },
  };
  const incline: ReturnType<typeof AutoMovieEnginePhysicalProp.roll> =
    AutoMovieEnginePhysicalProp.roll(slope);
  if (!incline.success) throw new Error(incline.fix);
  const downhill: number = gravity * (0.6 - 0.04 * 0.8) / 1.4;
  const onSlope: ReturnType<typeof plan.at> = incline.value.at(4.7);
  TestValidator.predicate(
    "incline shares gravity between translation and rotation",
    nclose(onSlope.acceleration.x, downhill * 0.8, 1e-9) &&
      nclose(onSlope.acceleration.y, -downhill * 0.6, 1e-9) &&
      nclose(onSlope.angularVelocity.z, -downhill * 0.7 / 0.25, 1e-9),
  );
  const slippery: ReturnType<typeof AutoMovieEnginePhysicalProp.roll> =
    AutoMovieEnginePhysicalProp.roll({
      ...slope,
      surface: { ...slope.surface, friction: 0.24 },
    });
  TestValidator.predicate(
    "rolling traction refusal",
    !slippery.success &&
      slippery.type === "surface" &&
      slippery.axis === "surface.friction",
  );

  const gap: ReturnType<typeof AutoMovieEnginePhysicalProp.roll> =
    AutoMovieEnginePhysicalProp.roll({
      ...props,
      from: {
        ...props.from,
        position: { ...props.from.position, y: 0.25101 },
      },
    });
  TestValidator.predicate(
    "contact gap refusal",
    !gap.success && gap.type === "apart" && gap.axis === "from",
  );
  const leaving: ReturnType<typeof AutoMovieEnginePhysicalProp.roll> =
    AutoMovieEnginePhysicalProp.roll({
      ...props,
      velocity: { ...props.velocity, y: 0.00101 / 16 },
    });
  TestValidator.predicate(
    "departing velocity refusal",
    !leaving.success && leaving.type === "leaving" && leaving.axis === "velocity",
  );
  const sideways: ReturnType<typeof AutoMovieEnginePhysicalProp.roll> =
    AutoMovieEnginePhysicalProp.roll({
      ...wheel,
      velocity: { ...props.velocity, z: 0.00101 / 16 },
    });
  TestValidator.predicate(
    "axle-aligned velocity refusal",
    !sideways.success && sideways.type === "leaving" && sideways.axis === "velocity",
  );
}
