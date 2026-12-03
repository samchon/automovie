import { AutoMovieEngineMotionHop } from "@automovie/engine";
import type { IAutoMovieMotionFrameSample } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * The coupled hop sample keeps the displayed body and spring on one clock.
 *
 * Scenarios:
 *
 * 1. Read stance, flight, exact events and out-of-plan rest in mixed order.
 * 2. Check that both separate channels and a repeated read agree with the sample.
 * 3. Refuse non-finite and overflowing inputs before exposing a plan.
 * 4. Read the ground once at preparation and refuse a non-finite height.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names stance, flight, boundary and support-admission behavior.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the public hop with a counted ground reader and checks both sampling channels and typed refusals.
 * @evidence contracts/development/testing.md#independent-expectations With stiffness per mass equal to gravity and apex of 1/2 metre, quarter-period stance shortens by 2 m and flight halfway to the apex gains 3/8 m by constant acceleration.
 */
export function test_engine_motion_hop_sample(): void {
  const gravity: number = 9.80665;
  const speed: number = Math.sqrt(gravity);
  const rise: number = 1 / speed;
  const stance: number = (3 * Math.PI * rise) / 2;
  const period: number = stance + 2 * rise;
  const tolerance: number = 1e-12;
  let groundReads: number = 0;
  const props: AutoMovieEngineMotionHop.IProps = {
    mass: 2,
    stiffness: 2 * gravity,
    leg: 3,
    apex: 0.5,
    distance: 0,
    count: 2,
    origin: { x: 2, y: 90, z: 5 },
    direction: { x: 1, y: 0, z: 0 },
    ground: (x: number, z: number): number => {
      ++groundReads;
      return z - x - 6;
    },
  };
  const prepared: ReturnType<typeof AutoMovieEngineMotionHop.prepare> =
    AutoMovieEngineMotionHop.prepare(props);
  if (!prepared.success) throw new Error(prepared.fix);
  const plan: AutoMovieEngineMotionHop.IPlan = prepared.value;
  const second: AutoMovieEngineMotionHop.IHop = plan.hops[1]!;
  const quarterSpring: number = (Math.PI * rise) / 2;
  const samples: readonly [
    time: number,
    height: number,
    velocity: number,
    acceleration: number,
    length: number,
  ][] = [
    [period + quarterSpring, -2, -speed, gravity, 1],
    [second.apex.time, 0.5, 0, -gravity, 3],
    [0, 0, -speed, -gravity, 3],
    [second.stance.end + rise / 2, 0.375, speed / 2, -gravity, 3],
    [plan.end, 0, -speed, -gravity, 3],
    [plan.end + 1, 0, 0, 0, 3],
    [second.stance.start, 0, -speed, -gravity, 3],
    [-1, 0, 0, 0, 3],
    [second.stance.end, 0, speed, -gravity, 3],
    [Number.NaN, 0, 0, 0, 3],
    [period + quarterSpring, -2, -speed, gravity, 1],
  ];
  for (const [time, height, velocity, acceleration, length] of samples) {
    const sample: AutoMovieEngineMotionHop.ISample = plan.sample(time);
    const frame: IAutoMovieMotionFrameSample = plan.at(time);
    TestValidator.predicate(
      `closed-form frame and leg at ${time} seconds`,
      vclose(
        sample.frame.transform.position,
        { x: 2, y: height, z: 5 },
        tolerance,
      ) &&
        vclose(sample.frame.velocity, { x: 0, y: velocity, z: 0 }, tolerance) &&
        vclose(
          sample.frame.acceleration,
          { x: 0, y: acceleration, z: 0 },
          tolerance,
        ) &&
        nclose(sample.leg, length, tolerance),
    );
    TestValidator.predicate(
      `separate channels agree at ${time} seconds`,
      vclose(
        sample.frame.transform.position,
        frame.transform.position,
        tolerance,
      ) &&
        qclose(
          sample.frame.transform.rotation,
          frame.transform.rotation,
          tolerance,
        ) &&
        vclose(sample.frame.velocity, frame.velocity, tolerance) &&
        vclose(sample.frame.angularVelocity, frame.angularVelocity, tolerance) &&
        vclose(sample.frame.acceleration, frame.acceleration, tolerance) &&
        nclose(sample.leg, plan.leg(time), tolerance),
    );
  }
  const invalid: readonly [
    patch: Partial<AutoMovieEngineMotionHop.IProps>,
    type: AutoMovieEngineMotionHop.RefusalKind,
    axis: string,
  ][] = [
    [{ mass: Number.NaN }, "mass", "mass"],
    [{ stiffness: Number.POSITIVE_INFINITY }, "stiffness", "stiffness"],
    [{ leg: Number.POSITIVE_INFINITY }, "leg", "leg"],
    [{ apex: Number.NaN }, "apex", "apex"],
    [{ count: Number.MAX_SAFE_INTEGER + 1 }, "count", "count"],
    [{ origin: { ...props.origin, x: Number.NaN } }, "origin", "origin.x"],
    [
      { origin: { ...props.origin, z: Number.POSITIVE_INFINITY } },
      "origin",
      "origin.z",
    ],
    [
      { origin: { ...props.origin, y: Number.NaN }, ground: undefined },
      "origin",
      "origin.y",
    ],
    [{ mass: Number.MIN_VALUE }, "range", "stiffness / mass"],
    [{ leg: 1e200, apex: Number.MAX_VALUE }, "range", "apex"],
    [{ leg: 1e200, mass: 1e100, stiffness: 1e-100 }, "collapse", "compression"],
    [{ leg: 1e200, mass: 1e308, stiffness: 1e308 }, "range", "force"],
    [
      {
        leg: Number.MAX_VALUE,
        origin: { ...props.origin, y: Number.MAX_VALUE },
        ground: undefined,
      },
      "range",
      "height",
    ],
  ];
  for (const [patch, type, axis] of invalid) {
    const refused: ReturnType<typeof AutoMovieEngineMotionHop.prepare> =
      AutoMovieEngineMotionHop.prepare({ ...props, ...patch });
    TestValidator.predicate(
      `refuse ${axis}`,
      !refused.success && refused.type === type && refused.axis === axis,
    );
  }
  TestValidator.equals("only preparation reads the terrain", 1, groundReads);
  let invalidGroundReads: number = 0;
  const badGround: ReturnType<typeof AutoMovieEngineMotionHop.prepare> =
    AutoMovieEngineMotionHop.prepare({
      ...props,
      ground: (): number => {
        ++invalidGroundReads;
        return Number.NaN;
      },
    });
  TestValidator.predicate(
    "refuse the first non-finite terrain height",
    !badGround.success &&
      badGround.type === "ground" &&
      invalidGroundReads === 1,
  );
}
