import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { resolveHumanArmChain } from "../../../../../packages/motions/src/posture/internal/resolveHumanArmChain";
import { HumanArmTrajectory } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectory";
import { HumanArmTrajectoryContactContinuation } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryContactContinuation";
import { HumanArmTrajectoryModel } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryModel";
import { HumanArmTrajectoryPairs } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryPairs";
import { HumanArmTrajectoryTerms } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryTerms";
import { armPlannerFixture } from "../../internal/armPlanner/armPlannerFixture";
import { HumanArmTrajectoryLaid } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryLaid";
import { AutoMovieEngineRomTolerance } from "@automovie/engine";

/**
 * A contact trajectory repaired at its far end keeps the hand's frame its earlier
 * holds ask.
 *
 * The stored problem is the right arm of a standing m-average picking a mug up
 * and carrying it: the grip closes on the mug, lifts it 0.1 m with the hand's
 * frame kept (a rotation asked with no declared freedom), then carries it to a
 * carry place its own fits do not reach.
 *
 * Scenarios:
 *
 * 1. The laid trajectory is refused at the carry place: its own reading names the
 *    hand's miss of a site there.
 * 2. The continuation that repairs the carry end turns the hand at no held frame
 *    farther off its site's asked rotation than the laid trajectory does there,
 *    past the planner's turn tolerance: the lift is not swung round its contact
 *    point to meet the carry.
 */
export async function test_motions_posture_arm_planner_mug_pick_up(): Promise<void> {
  const loaded: armPlannerFixture.ILoaded =
    await armPlannerFixture.load("mugPickUp");
  const trajectory: armPlannerFixture.IStoredTrajectory = loaded.stored.trajectory!;
  const held: number[] = loaded.stored.grid
    .map((_: number, k: number): number => k)
    .filter((k: number): boolean =>
      trajectory.held.some(
        (arm: (IAutoMovieMotionHumanArmClearance.IArm | null)[]): boolean =>
          arm[k] !== null,
      ),
    );
  const laid: HumanArmTrajectoryLaid.IAdmitted = HumanArmTrajectoryLaid.admitted(
    loaded.whole,
    trajectory.held.map(
      (
        arm: (IAutoMovieMotionHumanArmClearance.IArm | null)[],
      ): (IAutoMovieMotionHumanArmClearance.IArm | undefined)[] =>
        arm.map(
          (
            h: IAutoMovieMotionHumanArmClearance.IArm | null,
          ): IAutoMovieMotionHumanArmClearance.IArm | undefined =>
            h ?? undefined,
        ),
    ),
    trajectory.tempo ?? undefined,
  );
  TestValidator.equals(
    "the laid trajectory is refused at a site",
    [laid.admitted, laid.refused],
    [false, "site"],
  );

  const repaired: HumanArmTrajectoryLaid.IAdmitted =
    HumanArmTrajectoryContactContinuation(
      held,
      laid,
      trajectory.tempo ?? undefined,
    );
  const c: HumanArmTrajectoryModel.IContext = laid.read.context;
  function turned(a: number, k: number, q: readonly number[]): number {
    return HumanArmTrajectoryPairs.angle(
      resolveHumanArmChain(c.setups[a]!, c.frames[a]![k]!, q).hand,
      c.sites[a]![k]!.rotation!,
    );
  }
  const turnedOff: string[] = [];
  c.sites.forEach((sites, a: number): void =>
    held.forEach((k: number): void => {
      const site: HumanArmTrajectoryModel.ISite | undefined = sites[k];
      if (
        site?.rotation === undefined ||
        site.freedom !== undefined ||
        site.on !== undefined
      )
        return;
      const before: number = turned(a, k, laid.read.x[a]![k]!);
      const after: number = turned(a, k, repaired.read.x[a]![k]!);
      if (after > before + AutoMovieEngineRomTolerance)
        turnedOff.push(
          `${loaded.stored.grid[k]!.toFixed(3)} s: ${before.toFixed(1)} -> ${after.toFixed(1)} deg`,
        );
    }),
  );
  TestValidator.equals(
    "held frames turned farther off their asked rotation",
    turnedOff,
    [],
  );
}
