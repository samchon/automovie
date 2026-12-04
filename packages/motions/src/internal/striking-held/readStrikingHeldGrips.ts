import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanStrikingHeld,
} from "@automovie/interface";
import { humanHeldGrip } from "../../compose/internal/humanHeldGrip";

/**
 * Keep an entered prop in its grip through the action. A bare hand has no grip
 * window.
 */
export function readStrikingHeldGrips(
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
): IAutoMovieMotionHumanContactWindow[] {
  return tool.held === undefined ? [] : [humanHeldGrip(tool.held)];
}
