import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../body-kinematics/HUMAN_POSTURE_LIMBS";
import type { IPrepareHumanWarpRootHeldLimb as IHeldLimb } from "./IPrepareHumanWarpRootHeldLimb";

/**
 * The limbs a posture beneath holds in the world past a window's start.
 */
export function prepareHumanWarpRootPostureLimbs(
  track: IAutoMovieMotionHumanPreparedPosture,
  start: number,
  end: number,
): IHeldLimb[] {
  const goals: IAutoMovieMotionHumanPosture["limbs"] = track.read(
    Math.max(start, track.start),
  ).limbs;
  return HUMAN_POSTURE_LIMBS.filter(
    (limb: AutoMovieHumanLimb): boolean =>
      track.channels.includes(limb) &&
      goals[limb] !== undefined &&
      goals[limb].on === undefined,
  ).map((limb: AutoMovieHumanLimb): IHeldLimb => ({
    limb,
    start: track.start,
    end: Math.min(end, track.end),
  }));
}
