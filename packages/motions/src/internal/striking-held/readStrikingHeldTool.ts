import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingHeld,
} from "@automovie/interface";

import { motionHumanHeld } from "../compose/motionHumanHeld";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { createBareStrikingTool } from "./createBareStrikingTool";
import type { OfContext } from "./read-striking-held-tool/OfContext";
import { readStrikingHeldFrame } from "./readStrikingHeldFrame";

/**
 * Read the entered prop in the displayed grip frame. Use the bare hand without
 * a prop and blade point/edge defaults without named points.
 */
export function readStrikingHeldTool(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  side: AutoMovieHumanSide,
  prop?: string,
  points: IAutoMovieMotionHumanStrikingHeld.IPoints = {
    tip: "point",
    edge: "edge",
  },
): IAutoMovieMotionHumanStrikingHeld.ITool {
  if (prop === undefined) return createBareStrikingTool(context.body, side);
  // The prop as the hand holds it, read by the one owner of that frame.
  return requireHumanValidation(readStrikingHeldFrame(motionHumanHeld(context, side, prop), points));
}
