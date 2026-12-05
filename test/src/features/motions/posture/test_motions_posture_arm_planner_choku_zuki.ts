import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import {
  prepareAdmittedHumanArmTrajectory,
} from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareAdmittedHumanArmTrajectory";
import { armPlannerAuthored } from "../../internal/armPlanner/armPlannerAuthored";
import { armPlannerPlayback } from "../../internal/armPlanner/armPlannerPlayback";
import { armTrajectoryReading } from "../../internal/armTrajectoryReading";
import { motionHumanBody } from "../../internal/motionHumanBody";
import type { IProblem as IHumanArmTrajectoryProblem } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/IProblem";
import { solve as humanArmTrajectorySolve } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/solve";

/**
 * A straight punch diverts around an opposing forearm that crosses between frames.
 *
 * Scenarios:
 *
 * 1. Both frame readings are clear, but the straight sweep is refused.
 * 2. A repair with explicit crossing samples clears them and lands at the cue.
 * 3. The same problem produces the same solution again.
 */
export function test_motions_posture_arm_planner_choku_zuki(): void {
  const body = motionHumanBody("m-average");
  const arm = armPlannerAuthored(body, "right");
  const base = arm.base();
  const at = arm.place(base);
  const ratio = (t: number): number => Math.min(1, t / 0.4, (1.4 - t) / 0.4);
  const punch = (t: number): IAutoMovieMotionHumanArmClearance.IArm => ({
    upper: [20 + 20 * ratio(t), 25, 0],
    lower: [78 - 12 * ratio(t), 0, -20],
    hand: [0, 8, 0],
  });
  const crossing = 18.5 / 30;
  const out = at(arm.encode(punch(crossing)));
  const middle = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(out.elbow, out.wrist),
    0.5,
  );
  const across = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(
      AutoMovieEngineVector3.subtract(out.wrist, out.elbow),
      { x: 0, y: 1, z: 0 },
    ),
  );
  const centre = (t: number) =>
    AutoMovieEngineVector3.add(
      middle,
      AutoMovieEngineVector3.scale(
        across,
        0.22 * Math.max(-1, Math.min(1, 2 * (30 * t - 18.5))),
      ),
    );
  const radius = 0.025;
  const shapes = [armTrajectoryReading.sphere(radius)];
  const rotation = AutoMovieEngineQuaternion.identity();
  const opposing = (t: number): IAutoMovieMotionHumanColliders.IPlaced => ({
    bone: "leftLowerArm",
    pose: { position: centre(t), rotation },
    shapes,
  });
  const site = armPlannerAuthored.wristSite(arm, base, punch(0.9));
  const problem = (times: readonly number[]): IHumanArmTrajectoryProblem => ({
    body,
    times,
    bases: times.map((t) => ({ ...base, others: [opposing(t)] })),
    arms: [
      {
        side: "right",
        rest: punch(0),
        guess: punch(0.9),
        sites: times.map((t) => (t >= 0.8 && t <= 0.95 ? site : undefined)),
      },
    ],
    ratio,
  });
  const grid = Array.from({ length: 43 }, (_, i) => i / 30);
  const knots = [0, 0.3, 0.5, 0.7, 0.9, 1.1, 1.4];
  for (const t of [18 / 30, 19 / 30])
    TestValidator.predicate(
      `the straight punch clears at ${t} s`,
      armPlannerAuthored.forearmDistance(out, centre(t)) > radius,
    );
  TestValidator.predicate(
    "the straight punch crosses the forearm between frame readings",
    armPlannerAuthored.forearmDistance(out, centre(crossing)) < radius,
  );
  const laid = prepareAdmittedHumanArmTrajectory(
    problem(grid),
    [grid.map(punch)],
    1,
    () => 2,
  );
  TestValidator.equals(
    "the straight punch fails its sweep",
    laid.refused,
    "swept",
  );

  // Give the repair the crossing instants so it checks the arm's placement
  // there as well as the adjoining probe chords.
  const crossingTimes = [18.25 / 30, crossing, 18.75 / 30];
  const refined = [...grid.slice(0, 19), ...crossingTimes, ...grid.slice(19)];
  const route = prepareAdmittedHumanArmTrajectory(
    problem(refined),
    [refined.map(punch)],
    1,
    () => 2,
  );
  TestValidator.predicate(
    "the sampled seed also requires repair",
    !route.admitted,
  );
  const solved = humanArmTrajectorySolve(problem, knots, route);
  const play = solved.trajectories[0]!;
  const failures = armPlannerPlayback(arm.setup, play, solved.state.times);
  for (const t of crossingTimes) {
    const shown = at(arm.encode(play(t)));
    const overlap = radius - armPlannerAuthored.forearmDistance(shown, centre(t));
    if (overlap > 0)
      failures.push(`forearm axis is ${1000 * overlap} mm inside at ${t} s`);
  }
  const miss = AutoMovieEngineVector3.distance(
    at(arm.encode(play(0.9))).wrist,
    site.point,
  );
  if (miss > site.disc + 0.001)
    failures.push(`the repaired punch misses its cue by ${1000 * miss} mm`);
  TestValidator.equals(
    "the repaired punch clears the crossing and meets its cue within its ranges",
    failures,
    [],
  );
  const repeated = humanArmTrajectorySolve(problem, knots, route).state;
  const state = solved.state;
  const original = state.x[0]!;
  const replayed = repeated.x[0]!;
  TestValidator.predicate(
    "repeating the same solve gives the same state bit for bit",
    Object.is(repeated.penalty, state.penalty) &&
      repeated.times.length === state.times.length &&
      repeated.times.every((t, i) => Object.is(t, state.times[i])) &&
      replayed.length === original.length &&
      replayed.every(
        (row, i) =>
          row.length === original[i]!.length &&
          row.every((q, d) => Object.is(q, original[i]![d])),
      ),
  );
}
