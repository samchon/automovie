import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperateInsert,
  IAutoMovieMotionHumanStrikingHeld,
} from "@automovie/interface";

import { readStrikingHeldTool } from "../readStrikingHeldTool";

/**
 * The held prop as the hand holds it at the operation's entry, with its
 * working point, read once per plan.
 * Parameter context: The operation's context.
 * Parameter mechanism: The insertion.
 * Parameter side: The holding hand.
 * Returns: The held tool.
 */
export function tool(
  context: IAutoMovieMotionHumanActionContext,
  mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanStrikingHeld.ITool {
  return readStrikingHeldTool(context, side, mechanism.prop, {
    tip: mechanism.tip ?? "tip",
  });
}
