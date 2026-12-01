import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { encodeHumanArm } from "../../../../../packages/motions/src/posture/internal/encodeHumanArm";
import { prepareHumanArmSetup } from "../../../../../packages/motions/src/posture/internal/prepareHumanArmSetup";
import { HumanArmSeed } from "../../../../../packages/motions/src/posture/internal/HumanArmSeed";
import { HumanArmTrajectory } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectory";
import type { HumanArmTrajectoryModel } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryModel";
import { armPlannerFixture } from "../../internal/armPlanner/armPlannerFixture";
import { prepareHumanArmTrajectoryContext } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryContext";
import { windowHumanArmTrajectoryContext } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryContext";

/**
 * A trajectory that ends as its hold begins, where the law fixes the arm there, is
 * fixed at that arm: its last waypoint is a boundary condition, never solved.
 *
 * The stored problem is the right arm of a standing m-average picking a mug up
 * and carrying it, its hold lasting to the span's end (the carry place), so its
 * last waypoint is solved on its site alone. The end given is the arm the
 * stored trajectory's own fit lays there.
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
export async function test_motions_posture_arm_planner_end_hold(): Promise<void> {
  const loaded: armPlannerFixture.ILoaded =
    await armPlannerFixture.load("mugPickUp");
  const trajectory: armPlannerFixture.IStoredTrajectory = loaded.stored.trajectory!;
  const grid: readonly number[] = loaded.stored.grid;
  const last: number = grid.length - 1;
  const end: IAutoMovieMotionHumanArmClearance.IArm = trajectory.held[0]![last]!;
  const ended: HumanArmTrajectory.IProblem = {
    ...loaded.whole,
    arms: loaded.whole.arms.map(
      (arm: HumanArmTrajectory.IArm): HumanArmTrajectory.IArm => ({
        ...arm,
        end,
      }),
    ),
  };
  const of: ReturnType<typeof prepareHumanArmTrajectoryContext> =
    prepareHumanArmTrajectoryContext(
      loaded.whole.body,
      loaded.whole.arms.map(
        (arm: HumanArmTrajectory.IArm): AutoMovieHumanSide => arm.side,
      ),
    );

  // 1. The hold to the end leaves its last waypoint to the solve.
  const free: HumanArmTrajectoryModel.IContext = of(loaded.whole);
  TestValidator.predicate(
    "a hold to the end is solved at its last waypoint",
    free.open,
  );

  // 2. The law's end fixes it there.
  const fixed: HumanArmTrajectoryModel.IContext = of(ended);
  TestValidator.equals(
    "the end arm fixes the last waypoint",
    [fixed.open, fixed.back[0]],
    [
      false,
      encodeHumanArm(
        prepareHumanArmSetup(ended.body, ended.arms[0]!.side),
        end,
      ),
    ],
  );

  // 3. A window ending there stays fixed; one ending earlier is solved.
  const tail: number[] = [last - 3, last - 2, last - 1, last];
  const ending: HumanArmTrajectoryModel.IContext | undefined =
    windowHumanArmTrajectoryContext(fixed, tail, false);
  const inner: HumanArmTrajectoryModel.IContext | undefined =
    windowHumanArmTrajectoryContext(
      fixed,
      tail.map((k: number): number => k - 1),
      false,
    );
  TestValidator.equals(
    "a window ending on the fixed waypoint stays fixed there",
    [ending?.open, inner?.open],
    [false, true],
  );

  // 4. No hold pose is solved at the fixed waypoint.
  const holds: HumanArmSeed.IHolds = HumanArmSeed.holds(ended, fixed);
  TestValidator.predicate(
    "the seed solves no hold pose at the fixed last waypoint",
    !holds.has(grid[last]!),
  );
}
