import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import type { ITrajectory } from "./ITrajectory";

/**
 * A hand shape's finger joints over a reach: weighed in from the trajectory's
 * start to its arrival as a minimum-jerk ramp between two stops, then held to
 * the end, a returning arm keeping it.
 */
export function shaped(
  side: AutoMovieHumanSide,
  shape: IAutoMovieMotionHumanHand.Shape,
  trajectory: ITrajectory,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const weight: AutoMovieEngineMotionKeyCurve.IKey[] =
    trajectory.ready > trajectory.start
      ? [
          { type: "stop", time: trajectory.start, value: 0 },
          { type: "stop", time: trajectory.ready, value: 1 },
        ]
      : [{ type: "stop", time: trajectory.start, value: 1 }];
  return Object.entries(HumanHandShape(side, shape)).map(
    ([bone, angles]): IAutoMovieMotionHumanPreparedTrack =>
      prepareHumanJointTrack({
        start: trajectory.start,
        end: trajectory.end ?? end,
        weight,
        bone: bone as AutoMovieHumanoidBone,
        angles: [
          {
            type: "stop",
            time: trajectory.ready,
            value: { x: angles![0], y: angles![1], z: angles![2] },
          },
        ],
        blend: "replace",
      }),
  );
}
