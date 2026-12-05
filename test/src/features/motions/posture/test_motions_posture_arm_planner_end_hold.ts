import { TestValidator } from "@nestia/e2e";
import {
  prepareHumanArmTrajectoryContext,
} from "../../../../../packages/motions/src/internal/arm-trajectory/prepareHumanArmTrajectoryContext";
import {
  windowHumanArmTrajectoryContext,
} from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/windowHumanArmTrajectoryContext";
import { syntheticArmPath } from "../../internal/armPlanner/syntheticArmPath";
import { nclose } from "../../internal/nclose";
import type { IArm as IHumanArmTrajectoryArm } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/IArm";
import { prepareHolds as humanArmSeedPrepareHolds } from "../../../../../packages/motions/src/internal/arm-trajectory/clearance/human-arm-seed/prepareHolds";

/**
 * When the law fixes the arm at the end of a hold, the last waypoint is a
 * boundary condition that the hold seed skips.
 *
 * The arm begins a hold at 1 s. An end arm with 100 degrees of elbow flexion
 * fixes the last waypoint even though the hold continues to that instant.
 *
 * Scenarios:
 *
 * 1. Without an end arm, the context leaves the last waypoint to be solved.
 * 2. With the end arm, the context fixes the last waypoint: closed, its fixed arm
 *    the end's coordinates.
 * 3. A window of that context ending on its last waypoint stays fixed there, and
 *    one ending earlier on the hold is left to be solved.
 * 4. The hold poses the seed solves include no pose at the fixed last waypoint.
 */
export function test_motions_posture_arm_planner_end_hold(): void {
  const times = [0, 0.5, 1, 1.5, 2];
  const last = times.length - 1;
  const fixture = syntheticArmPath(times);
  const { rest } = fixture.problem.arms[0]!;
  const end = { ...rest, lower: [100, 0, -25] as const };
  const site = fixture.site(end);
  const arm: IHumanArmTrajectoryArm = {
    side: "right",
    rest,
    sites: [undefined, undefined, site, site, site],
  };
  const problem = { ...fixture.problem, arms: [arm] };
  const ended = { ...problem, arms: [{ ...arm, end }] };
  const of = prepareHumanArmTrajectoryContext(problem.body, ["right"]);
  const free = of(problem);
  TestValidator.predicate(
    "a hold to the end is solved at its last waypoint",
    free.open,
  );

  const fixed = of(ended);
  const expected = fixture.coordinates(end);
  TestValidator.predicate(
    "the end arm fixes the last waypoint",
    !fixed.open &&
      fixed.back[0]!.length === expected.length &&
      fixed.back[0]!.every((value, index) =>
        nclose(value, expected[index]!, 1e-12),
      ),
  );

  const ending = windowHumanArmTrajectoryContext(fixed, [1, 2, 3, 4], false);
  const inner = windowHumanArmTrajectoryContext(fixed, [0, 1, 2, 3], false);
  TestValidator.equals(
    "a window ending on the fixed waypoint stays fixed there",
    [ending?.open, inner?.open],
    [false, true],
  );

  const seeded = [expected];
  const holds = humanArmSeedPrepareHolds(
    ended,
    fixed,
    [1, 1.5, 2],
    [seeded, seeded, seeded],
  )();
  TestValidator.predicate(
    "the preceding hold keeps its supplied seed",
    holds[last - 1] === seeded,
  );
  TestValidator.predicate(
    "the seed solves no hold pose at the fixed last waypoint",
    holds[last] === undefined,
  );
}
