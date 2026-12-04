import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanArmTrajectoryContactContinuation } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/HumanArmTrajectoryContactContinuation";
import {
  prepareAdmittedHumanArmTrajectory,
} from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareAdmittedHumanArmTrajectory";
import type {
  IAdmittedHumanArmTrajectory,
} from "../../../../../packages/motions/src/internal/arm-trajectory/solver/IAdmittedHumanArmTrajectory";
import { syntheticArmPath } from "../../internal/armPlanner/syntheticArmPath";

/**
 * Repairing a carry endpoint keeps the hand's requested attitude at earlier
 * holds. Three waypoints hold a grip in place, and a fourth carries it to a
 * reachable wrist site farther along the bend of the elbow.
 *
 * Scenarios:
 *
 * 1. Leaving the hand at the original grip misses the carry endpoint.
 * 2. Continuation reaches the endpoint and keeps the attitude of the earlier
 *    holds within the arm's rotation tolerance.
 */
export function test_motions_posture_arm_planner_mug_pick_up(): void {
  const fixture = syntheticArmPath([0, 1, 2, 3, 4]);
  const arm = fixture.problem.arms[0]!;
  const { rest } = arm;
  const grip = fixture.site(rest);
  const carry = fixture.site({ ...rest, lower: [100, 0, -25] });
  const held = [1, 2, 3, 4];
  const last = held.at(-1)!;
  const laid = prepareAdmittedHumanArmTrajectory(
    {
      ...fixture.problem,
      arms: [{ ...arm, sites: [undefined, grip, grip, grip, carry] }],
    },
    [[undefined, rest, rest, rest, rest]],
    1,
    () => 2,
  );
  TestValidator.equals(
    "the laid trajectory is refused at a site",
    [laid.admitted, laid.refused],
    [false, "site"],
  );

  function miss(trajectory: IAdmittedHumanArmTrajectory): number {
    const wrist = fixture.frame(trajectory.read.x[0]![last]!).wrist;
    return Math.hypot(
      wrist.x - carry.point.x,
      wrist.y - carry.point.y,
      wrist.z - carry.point.z,
    );
  }
  TestValidator.predicate(
    "the original wrist misses by more than 20 mm",
    miss(laid) > 0.02,
  );

  const repaired = HumanArmTrajectoryContactContinuation(held, laid);
  TestValidator.predicate(
    "the repaired trajectory is admitted",
    repaired.admitted,
  );
  TestValidator.predicate(
    "the terminal wrist reaches the 1 mm site",
    miss(repaired) <= carry.disc,
  );

  const requested = grip.rotation!;
  function turned(rotation: IAutoMovieQuaternion): number {
    const dot =
      rotation.w * requested.w +
      rotation.x * requested.x +
      rotation.y * requested.y +
      rotation.z * requested.z;
    return (360 * Math.acos(Math.min(1, Math.abs(dot)))) / Math.PI;
  }
  TestValidator.predicate(
    "continuation keeps each earlier grip's attitude",
    held.slice(0, -1).every((k) => {
      const before = fixture.frame(laid.read.x[0]![k]!).hand;
      const after = fixture.frame(repaired.read.x[0]![k]!).hand;
      return turned(after) <= turned(before) + AutoMovieEngineRomTolerance;
    }),
  );
}
