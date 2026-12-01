import {
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** Projection, square root and trigonometry at this fixture's metre scale. */
const PATH_ROUNDING: number = 128 * Number.EPSILON;

/**
 * `AutoMovieEngineMotionTrajectoryPlanner.plan` measures a graded leg along its path and
 * drives a reverse turn along its travel direction.
 *
 * Every trajectory here runs at a constant 1 m/s from its start (start, cruise and
 * end speeds equal), so a distance along the path is reached at that many
 * seconds and the placement there is read without a speed profile's rounding.
 *
 * Scenarios:
 *
 * 1. A 4 m straight rising 3 m, a reversed right quarter turn of radius 2 and a 1
 *    m straight lay 5 + π + 1 m of path, the turn's span starting at 5 m; half
 *    way up the slope the root is 2 m on and 1.5 m up, facing as it started,
 *    and the reverse arc ends 2 m on either side, facing as a trajectory started at
 *    heading 0 does.
 * 2. A near-vertical grade whose slope squared overflows still has its
 *    representable length, and half of it projects exactly.
 * 3. Large and subnormal grades keep both projections and the descent's sign.
 * 4. A second leg whose station overflows or rounds onto the first's is refused on
 *    `trajectory.legs[1]`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes a graded leg, a reverse turn, scaled projection and distinct finite station boundaries, all through the public trajectory owner.
 * @evidence contracts/development/testing.md#behavioral-verification Plans and samples actual trajectories over ordinary, very steep, large and subnormal inputs; both total overflow and a next station that rounds onto the previous one are refused on `trajectory.legs[1]`.
 * @evidence contracts/development/testing.md#independent-expectations A 3-4-5 grade takes five metres and a quarter circle of radius two takes pi metres. Similar triangles give the intermediate projections and keep the authored signs even where intermediate products leave binary64.
 */
export function test_engine_motion_trajectory_path(): void {
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 1, z: 2, heading: 90 },
    cruise: 1,
    startSpeed: 1,
    endSpeed: 1,
    legs: [
      { kind: "straight", length: 4, rise: 3 },
      { kind: "turn", radius: 2, angle: -90, reverse: true },
      { kind: "straight", length: 1 },
    ],
  };
  const laid: IAutoMovieMotionTrajectory.IPlan = planned(trajectory);
  TestValidator.predicate(
    "a 3–4 grade adds five metres of path before a quarter circle",
    nclose(laid.length, 6 + Math.PI, PATH_ROUNDING) &&
      nclose(laid.legSpans[1]!.from, 5, PATH_ROUNDING) &&
      nclose(laid.legSpans[2]!.from, 5 + Math.PI, PATH_ROUNDING),
  );
  const halfway: IAutoMovieMotionTrajectory.IState = laid.at(laid.when(2.5));
  TestValidator.predicate(
    "half way uphill covers two metres east and rises one and a half metres",
    vclose(
      halfway.placement.translation,
      { x: 3, y: 1.5, z: 2 },
      PATH_ROUNDING,
    ) && vclose(facing(halfway), facing(laid.at(laid.when(0))), PATH_ROUNDING),
  );
  const north: IAutoMovieMotionTrajectory.IState = planned({
    ...trajectory,
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 1 }],
  }).at(0);
  const exit: IAutoMovieMotionTrajectory.IState = laid.at(laid.when(5 + Math.PI));
  TestValidator.predicate(
    "the reverse arc backs west and south while facing turns from east to north",
    vclose(exit.placement.translation, { x: 3, y: 3, z: 0 }, PATH_ROUNDING) &&
      vclose(facing(exit), facing(north), PATH_ROUNDING),
  );

  function grade(run: number, rise: number): IAutoMovieMotionTrajectory.IPlan {
    return planned({
      ...trajectory,
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: run, rise }],
    });
  }
  function along(
    plan: IAutoMovieMotionTrajectory.IPlan,
    distance: number,
  ): IAutoMovieVector3 {
    return plan.at(plan.when(distance)).placement.translation;
  }
  const nearVertical: IAutoMovieMotionTrajectory.IPlan = grade(2 ** -300, 2 ** 300);
  TestValidator.equals(
    "a steep grade can have representable length even when its slope squared overflows",
    nearVertical.length,
    2 ** 300,
  );
  const projected: IAutoMovieVector3 = along(nearVertical, 2 ** 299);
  TestValidator.equals(
    "half the steep leg",
    [projected.y, projected.z],
    [2 ** 299, 2 ** -301],
  );

  const large: number = 2 ** 600;
  const middle: IAutoMovieVector3 = along(
    grade(3 * large, -4 * large),
    2.5 * large,
  );
  TestValidator.predicate(
    "large products retain both projections and the descending sign",
    nclose(middle.y / large, -2, PATH_ROUNDING) &&
      nclose(middle.z / large, 1.5, PATH_ROUNDING),
  );
  const tiny: number = Number.MIN_VALUE;
  const subnormal: IAutoMovieVector3 = along(
    grade(3 * tiny, 4 * tiny),
    2 * tiny,
  );
  TestValidator.equals(
    "tiny products recover the two rounded subnormal projections",
    [subnormal.y, subnormal.z],
    [2 * tiny, tiny],
  );

  for (const secondLength of [1, 2 ** 1023]) {
    const result: IAutoMovieMotionTrajectory.IResult =
      AutoMovieEngineMotionTrajectoryPlanner.plan({
        ...trajectory,
        start: { x: 0, z: 0, heading: 0 },
        legs: [
          { kind: "straight", length: 2 ** 1023 },
          { kind: "straight", length: secondLength },
        ],
      });
    TestValidator.equals(
      "each leg needs a distinct finite station",
      result.success ? undefined : result.axis,
      "trajectory.legs[1]",
    );
  }
}

/* A trajectory's plan, failing the test on a defect. */
function planned(
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory);
  if (result.success === false)
    throw new Error(`${result.axis}: ${result.reason}`);
  return result.plan;
}

/* The horizontal direction a state faces, the placement's +Z on the floor. */
function facing(state: IAutoMovieMotionTrajectory.IState): IAutoMovieVector3 {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    state.placement.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const length: number = Math.hypot(forward.x, forward.z);
  return { x: forward.x / length, y: 0, z: forward.z / length };
}
