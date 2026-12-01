import type { AutoMovieHumanSide } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { HumanArmTrajectoryLaid } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryLaid";
import { HumanArmTrajectoryModel } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryModel";
import { HumanArmTrajectoryStretch } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryStretch";
import { armPlannerFixture } from "../../internal/armPlanner/armPlannerFixture";
import { prepareHumanArmTrajectoryContext } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryContext";
import { windowHumanArmTrajectoryContext } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryContext";
import { HumanArmTrajectoryEvaluate } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryEvaluate";

/**
 * The knots' context read through the frame grid's context is the context a
 * build of the knots' own problem gives.
 *
 * Scenarios:
 *
 * 1. The stored hat tip's knots, snapped to its frame grid, take the grid
 *    context's window rather than a fresh build.
 * 2. The laid trajectory read at those knots evaluates to the same objective,
 *    violation, worst terms and failing waypoints through either context.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes that a knot context reused from the frame grid reads as a fresh build.
 * @evidence contracts/development/testing.md#behavioral-verification Builds both contexts from the stored problem and evaluates one trajectory through each.
 * @evidence contracts/development/testing.md#independent-expectations The fresh build is the expectation; the windowed context must read the trajectory exactly as it does.
 */
export async function test_motions_posture_arm_planner_knot_context(): Promise<void> {
  const loaded: armPlannerFixture.ILoaded =
    await armPlannerFixture.load("tipHatSmall");
  const grid: readonly number[] = loaded.stored.grid;
  const contextOf: HumanArmTrajectoryStretch.ContextOf =
    prepareHumanArmTrajectoryContext(
      loaded.body,
      loaded.stored.problem.arms.map(
        (arm: armPlannerFixture.IStoredArm): AutoMovieHumanSide => arm.side,
      ),
    );
  const whole: HumanArmTrajectoryStretch.IGrid = {
    reading: loaded.problem,
    contextOf,
    grid,
    fine: contextOf(loaded.whole),
  };
  const knots: number[] = HumanArmTrajectoryStretch.snap(
    grid,
    loaded.stored.knots,
  );
  TestValidator.predicate(
    "the knots stand inside the frame grid's window",
    windowHumanArmTrajectoryContext(whole.fine, knots, whole.fine.still) !==
      undefined,
  );
  const on: HumanArmTrajectoryStretch.IKnots = HumanArmTrajectoryStretch.on(
    whole,
    knots,
  );
  const fresh: HumanArmTrajectoryModel.IContext = contextOf(
    on.problem,
    whole.fine,
  );
  const laid: HumanArmTrajectoryLaid.IAdmitted | undefined = loaded.laid();
  TestValidator.predicate("the fixture lays a trajectory", laid !== undefined);
  const x: number[][][] = laid!.read.x.map((arm: number[][]): number[][] =>
    knots.map((g: number): number[] => arm[g]!),
  );
  function read(c: HumanArmTrajectoryModel.IContext): IReading {
    const evaluation: HumanArmTrajectoryModel.IEvaluation =
      HumanArmTrajectoryEvaluate(c, x);
    return {
      objective: evaluation.objective,
      violation: evaluation.violation,
      worst: evaluation.worst,
      placement: evaluation.placement,
      failing: evaluation.failing,
    };
  }
  TestValidator.equals(
    "the windowed context reads the trajectory as a fresh build",
    read(on.context),
    read(fresh),
  );
}

/** What the comparison reads of an evaluation. */
interface IReading {
  /** The objective. */
  objective: number;

  /** The summed violation, millimetres. */
  violation: number;

  /** The worst violation past its slack. */
  worst: HumanArmTrajectoryModel.IWorst;

  /** The worst violation of every term but the speed. */
  placement: HumanArmTrajectoryModel.IWorst;

  /** Each waypoint's part in a violation. */
  failing: boolean[];
}
