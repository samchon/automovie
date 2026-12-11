import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunkTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import type { IAuthoredHumanTrunkDirection } from "./IAuthoredHumanTrunkDirection";
import { prepareHumanTrunkTargetDirection } from "./prepareHumanTrunkTargetDirection";

/**
 * A direction over a window: the facing at its opening turned by a heading, or
 * the way from the hips to a target's origin, read once at the opening unless
 * the target is tracked live.
 */
export function prepareAuthoredHumanTrunkDirection(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionHumanTrunkTarget | undefined,
  opening: IAutoMovieMotionHumanPosture,
  start: number,
  heading: number = 0,
): IAuthoredHumanTrunkDirection {
  if (target === undefined) {
    const facing: number = opening.yaw + heading;
    return {
      live: false,
      azimuth: (posture: IAutoMovieMotionHumanPosture): number =>
        facing - posture.yaw,
    };
  }
  const wayTo: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieVector3 = prepareHumanTrunkTargetDirection(context, target);
  const way: IAutoMovieVector3 = wayTo(opening, start);
  const live: boolean = target.track === "live";
  return {
    live,
    azimuth: (posture: IAutoMovieMotionHumanPosture, t: number): number => {
      const local: IAutoMovieVector3 = prepareHumanFrameLocal({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })(live && (t !== start || posture !== opening) ? wayTo(posture, t) : way);
      return (Math.atan2(local.x, local.z) * 180) / Math.PI;
    },
  };
}
