import type {
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { walkReachWeight } from "../../locomotion/walkReachWeight";
import type { ISide } from "./ISide";

/**
 * One leg from its scheduled foot and its claim.
 */
export function sided(
  joint: IAutoMovieVector3,
  foot: IAutoMovieMotionHumanWalkFoot.IScheduled,
  named: number | undefined,
  stance: ISide["stance"],
  pitch: number | undefined,
): ISide {
  const weight: number = walkReachWeight(foot);
  return {
    joint,
    weight,
    named,
    bearing: named === undefined && weight > 0,
    stance,
    pitch,
  };
}
