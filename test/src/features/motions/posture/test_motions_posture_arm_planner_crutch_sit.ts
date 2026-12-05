import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { armPlannerAuthored } from "../../internal/armPlanner/armPlannerAuthored";
import { armPlannerPlayback } from "../../internal/armPlanner/armPlannerPlayback";
import { motionHumanBody } from "../../internal/motionHumanBody";
import type { IProblem as IHumanArmTrajectoryProblem } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/IProblem";
import { solve as humanArmTrajectorySolve } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/solve";

/**
 * Both wrists stay on fixed crutch handles as the pelvis descends.
 *
 * Scenarios:
 *
 * 1. The two wrists stay on their separate handles throughout the descent.
 * 2. Each arm moves far enough to compensate for its lowered shoulder.
 */
export function test_motions_posture_arm_planner_crutch_sit(): void {
  const body = motionHumanBody("m-average");
  const sides = ["right", "left"] as const;
  const arms = sides.map((side) => armPlannerAuthored(body, side, false));
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [0, 25, 0],
    lower: [85, 0, -25],
    hand: [0, 10, 0],
  };
  const start = arms[0]!.base();
  const handles = arms.map((arm) =>
    armPlannerAuthored.wristSite(arm, start, rest),
  );
  const descent = 0.06;
  const duration = 1.2;
  const knots = [0, 0.3, 0.6, 0.9, duration];
  const base = (t: number) =>
    arms[0]!.base({ x: 0, y: -descent * (t / duration), z: 0 });
  const problem = (times: readonly number[]): IHumanArmTrajectoryProblem => ({
    body,
    times,
    bases: times.map(base),
    arms: sides.map((side, i) => ({
      side,
      rest,
      guess: rest,
      sites: times.map(() => handles[i]!),
    })),
    ratio: () => 1,
  });

  const solved = humanArmTrajectorySolve(problem, knots);
  for (const t of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1.05, duration])
    arms.forEach((arm, i) => {
      const at = arm.place(base(t));
      const shown = at(arm.encode(solved.trajectories[i]!(t)));
      const unchanged = at(arm.encode(rest));
      const handle = handles[i]!;
      TestValidator.predicate(
        `${sides[i]} wrist at ${t} s remains on its stationary handle`,
        AutoMovieEngineVector3.distance(shown.wrist, handle.point) <=
          handle.disc + 0.001,
      );
      if (t === duration)
        TestValidator.predicate(
          `${sides[i]} arm compensates for the lowered pelvis`,
          AutoMovieEngineVector3.distance(shown.wrist, unchanged.wrist) >
            descent / 2,
        );
    });
  arms.forEach((arm, i) =>
    TestValidator.equals(
      `${sides[i]} arm preserves joint ranges and smooth joins`,
      armPlannerPlayback(arm.setup, solved.trajectories[i]!, solved.state.times),
      [],
    ),
  );
}
