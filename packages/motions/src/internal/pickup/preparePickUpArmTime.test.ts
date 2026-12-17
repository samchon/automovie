import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareEncodeHumanArm } from "../arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmSetup } from "../arm-trajectory/kinematics/prepareHumanArmSetup";
import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { HUMAN_ARM_COORDINATE_RATES } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparePickUpArmTime } from "./preparePickUpArmTime";

/**
 * The least time of an arm's joint-space stroke under the arm planner's
 * coordinate rates and accelerations.
 */
describe("preparePickUpArmTime", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanArmClearance.IArm = prepareHumanArmAnglesAngles(
    "right",
  )(motionActionContext(body, {}).entry.pose);
  const time: ReturnType<typeof preparePickUpArmTime> = preparePickUpArmTime(
    body,
    "right",
  );
  const encode: ReturnType<typeof prepareEncodeHumanArm> = prepareEncodeHumanArm(
    prepareHumanArmSetup(body, "right"),
  );

  test("an arm that stays takes no time", () => {
    assert.equal(time(rest, rest), 0);
  });

  /**
   * The elbow bent alone: its change is the flexion, and the stroke takes the
   * longer of `15 d / (8 v)` and `sqrt(10 d / (sqrt(3) a))`.
   */
  test("times an elbow bent alone by the minimum-jerk profile's peaks", () => {
    const bent: IAutoMovieMotionHumanArmClearance.IArm = {
      ...rest,
      lower: [rest.lower[0] + 60, rest.lower[1], rest.lower[2]],
    };
    const change: readonly number[] = encode(bent).map(
      (value: number, axis: number): number => value - encode(rest)[axis]!,
    );
    assert.ok(Math.abs(change[3]! - 60) < 1e-9, "the elbow's coordinate is its flexion");
    assert.ok(
      change.every((value: number, axis: number): boolean => axis === 3 || value === 0),
      "no other coordinate moves",
    );
    const expected: number = Math.max(
      (15 * 60) / (8 * HUMAN_ARM_COORDINATE_RATES[3]!),
      Math.sqrt((10 * 60) / (Math.sqrt(3) * HUMAN_ARM_COORDINATE_ACCELERATIONS[3]!)),
    );
    assert.ok(Math.abs(time(rest, bent) - expected) < 1e-12);
  });

  /**
   * The stroke from the entry to a reaching arm, laid on the minimum-jerk
   * profile over the time read, differentiated by central differences: no
   * coordinate passes its rate or acceleration, and the slowest meets one.
   */
  test("a stroke of the time read keeps every coordinate within its limits and brings the slowest to one", () => {
    const reaching: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [70, 25, -45],
      lower: [50, 0, 40],
      hand: [15, 5, 0],
    };
    const duration: number = time(rest, reaching);
    assert.ok(duration > 0);
    const from: number[] = encode(rest);
    const to: number[] = encode(reaching);
    const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
      AutoMovieCoreMotionSampling.prepareMinimumJerk();
    const steps: number = 2000;
    const h: number = duration / steps;
    let worst: number = 0;
    for (let axis: number = 0; axis < from.length; ++axis) {
      const at = (t: number): number =>
        from[axis]! + (to[axis]! - from[axis]!) * share(t / duration);
      for (let i: number = 1; i < steps; ++i) {
        const t: number = i * h;
        const velocity: number = (at(t + h) - at(t - h)) / (2 * h);
        const acceleration: number = (at(t + h) - 2 * at(t) + at(t - h)) / (h * h);
        worst = Math.max(
          worst,
          Math.abs(velocity) / HUMAN_ARM_COORDINATE_RATES[axis]!,
          Math.abs(acceleration) / HUMAN_ARM_COORDINATE_ACCELERATIONS[axis]!,
        );
      }
    }
    assert.ok(worst <= 1 + 1e-4, `a coordinate passes its limit by ${worst}`);
    assert.ok(worst >= 1 - 1e-4, `no coordinate meets its limit, the most ${worst}`);
  });
});
