import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import type { IAdmittedHumanArmTrajectory } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/IAdmittedHumanArmTrajectory";
import { prepareAdmittedHumanArmTrajectory } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareAdmittedHumanArmTrajectory";
import { captureRefusal } from "../captureRefusal";
import { nclose } from "../nclose";
import { syntheticArmPath } from "./syntheticArmPath";
import type { IProblem as IHumanArmTrajectoryProblem } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/IProblem";
import { solve as humanArmTrajectorySolve } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/solve";

/** Two prescribed hand sites on the same path with short and long clocks. */
export function syntheticArmDuration(
  side: AutoMovieHumanSide,
  move: (
    rest: IAutoMovieMotionHumanArmClearance.IArm,
  ) => IAutoMovieMotionHumanArmClearance.IArm,
): { wristTravel: number; minimum: number; pace: number } {
  const times = [0, 1 / 30, 2 / 30];
  const span = times[2]!;
  const pace = 0.075;
  const fixture = syntheticArmPath(times, side);
  const arm = fixture.problem.arms[0]!;
  const { rest } = arm;
  const end = move(rest);
  const from = fixture.site(rest);
  const to = fixture.site(end);
  const problem = (clock: readonly number[]): IHumanArmTrajectoryProblem => ({
    ...fixture.problem,
    times: clock,
    arms: [{ ...arm, sites: [undefined, from, to] }],
  });
  const lay = (clock: readonly number[]): IAdmittedHumanArmTrajectory =>
    prepareAdmittedHumanArmTrajectory(
      problem(clock),
      [[undefined, rest, end]],
      1,
      () => pace,
    );

  TestValidator.predicate(
    "the same held path is admitted on a slower clock",
    lay([0, 5, 10]).admitted,
  );
  const laid = lay(times);
  TestValidator.equals("the fast path fails its pace", laid.refused, "speed");
  const error = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    humanArmTrajectorySolve(problem, times, laid, undefined, true),
  );
  if (
    error?.kind !== "reach" ||
    error.axis !== "duration" ||
    error.value !== span ||
    error.feasible?.kind !== "range" ||
    error.feasible.unit !== "s" ||
    error.feasible.minimum === null
  )
    throw error ?? new Error("The planner admitted the over-quick path.");

  const minimum = error.feasible.minimum;
  TestValidator.predicate(
    "the required duration is longer and frame-aligned",
    minimum > span && nclose(minimum * 30, Math.round(minimum * 30)),
  );
  return {
    wristTravel: Math.hypot(
      to.point.x - from.point.x,
      to.point.y - from.point.y,
      to.point.z - from.point.z,
    ),
    minimum,
    pace,
  };
}
