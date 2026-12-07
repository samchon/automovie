import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStrikingHeldHandOffset } from "./prepareStrikingHeldHandOffset";

/**
 * Bind the kept-point offset in metres and rigid orientation before placing
 * the grip at changing world points.
 */
export function prepareStrikingHeldHand(
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number,
  axis: IAutoMovieVector3,
  edge: IAutoMovieVector3,
): (at: IAutoMovieVector3) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  return prepareStrikingHeldHandOffset(tool, back)(axis, edge);
}
