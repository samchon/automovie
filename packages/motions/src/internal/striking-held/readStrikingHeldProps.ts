import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";
import { humanHeldHold } from "../../compose/internal/humanHeldHold";

/**
 * Carry the entered prop and finger closure into the next action. A bare hand
 * adds no hold.
 */
export function readStrikingHeldProps(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
): IAutoMovieMotionPropHold[] {
  return tool.held === undefined ? [] : [humanHeldHold(context, tool.held)];
}
