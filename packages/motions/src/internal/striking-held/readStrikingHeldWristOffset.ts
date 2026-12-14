import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read the kept point in hand-local metres behind the tool's working point. */
export function readStrikingHeldWristOffset(
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.subtract(
    tool.tip,
    AutoMovieCoreVector3.scale(tool.axis, back),
  );
}
