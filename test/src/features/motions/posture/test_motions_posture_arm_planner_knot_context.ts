import { TestValidator } from "@nestia/e2e";
import type {
  IReadHumanArmTrajectoryStretch,
} from "../../../../../packages/motions/src/internal/arm-trajectory/timing/IReadHumanArmTrajectoryStretch";
import type {
  IHumanArmTrajectoryStretchGrid,
} from "../../../../../packages/motions/src/internal/arm-trajectory/timing/IHumanArmTrajectoryStretchGrid";
import {
  prepareSnapHumanArmTrajectory,
} from "../../../../../packages/motions/src/internal/arm-trajectory/timing/prepareSnapHumanArmTrajectory";
import {
  placeHumanArmTrajectoryKnots,
} from "../../../../../packages/motions/src/internal/arm-trajectory/timing/placeHumanArmTrajectoryKnots";
import {
  prepareHumanArmTrajectoryContext,
} from "../../../../../packages/motions/src/internal/arm-trajectory/prepareHumanArmTrajectoryContext";
import { prepareHumanArmTrajectoryEvaluate } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryEvaluate";
import { syntheticArmPath } from "../../internal/armPlanner/syntheticArmPath";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IEvaluation";
import type { IWorst as IHumanArmTrajectoryModelWorst } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IWorst";

/**
 * The knots' context read through the frame grid's context is the context a
 * build of the knots' own problem gives.
 *
 * Scenarios:
 *
 * 1. Knot times near 0.5 s and 1 s select those frames from the full grid.
 * 2. The arm stays still while one held wrist site moves 40 mm. The selected
 *    frames report the same miss through a reused context and a fresh build.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes that a knot context reused from the frame grid reads as a fresh build.
 * @evidence contracts/development/testing.md#behavioral-verification Builds both contexts from the stored problem and evaluates one trajectory through each.
 * @evidence contracts/development/testing.md#independent-expectations The fresh build is the expectation; the windowed context must read the trajectory exactly as it does.
 */
export function test_motions_posture_arm_planner_knot_context(): void {
  const grid = [0, 0.25, 0.5, 0.75, 1, 1.25];
  const fixture = syntheticArmPath(grid);
  const arm = fixture.problem.arms[0]!;
  const site = fixture.site(arm.rest);
  const displaced = {
    ...site,
    point: { ...site.point, z: site.point.z + 0.04 },
  };
  const sites = [undefined, undefined, site, site, displaced, site];
  const reading: IReadHumanArmTrajectoryStretch = (times) => {
    const indices = times.map((time) => grid.indexOf(time));
    return {
      ...fixture.problem,
      times,
      bases: indices.map((source) => fixture.problem.bases[source]!),
      arms: [{ ...arm, sites: indices.map((source) => sites[source]) }],
    };
  };
  const contextOf = prepareHumanArmTrajectoryContext(fixture.problem.body, [
    "right",
  ]);
  const whole: IHumanArmTrajectoryStretchGrid = {
    reading,
    contextOf,
    grid,
    fine: contextOf(reading(grid)),
  };
  const knots = prepareSnapHumanArmTrajectory(grid)([0.51, 0.98]);
  TestValidator.equals(
    "knots snap to the selected frame indices",
    knots,
    [0, 2, 4, 5],
  );
  const on = placeHumanArmTrajectoryKnots(whole, knots);
  TestValidator.predicate(
    "the knot context reuses the selected frames",
    knots.every((source, index) =>
      on.context.frames[0]![index] === whole.fine.frames[0]![source],
    ),
  );
  const coordinates = fixture.coordinates(arm.rest);
  const x = [knots.map(() => coordinates)];
  const reused = read(on.context);
  TestValidator.predicate(
    "the displaced wrist site fails at its selected waypoint",
    reused.placement.term === "site" && reused.failing[2] === true,
  );
  function read(c: IHumanArmTrajectoryModelContext): IReading {
    const evaluation: IHumanArmTrajectoryModelEvaluation =
      prepareHumanArmTrajectoryEvaluate(c)(x);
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
    reused,
    read(contextOf(on.problem, whole.fine)),
  );
}

/** What the comparison reads of an evaluation. */
interface IReading {
  /** The objective. */
  objective: number;

  /** The summed violation, millimetres. */
  violation: number;

  /** The worst violation past its slack. */
  worst: IHumanArmTrajectoryModelWorst;

  /** The worst violation of every term but the speed. */
  placement: IHumanArmTrajectoryModelWorst;

  /** Each waypoint's part in a violation. */
  failing: boolean[];
}
