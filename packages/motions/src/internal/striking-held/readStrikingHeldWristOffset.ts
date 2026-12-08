import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read the kept point in hand-local metres behind the tool's working point. */
export function readStrikingHeldWristOffset(
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    tool.tip,
    AutoMovieEngineVector3.scale(tool.axis, back),
  );
}
