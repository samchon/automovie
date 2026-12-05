import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type { HumanFrameDelay } from "./HumanFrameDelay";
import type { HumanPostureAt } from "./HumanPostureAt";
import type { IHumanFrameReader } from "./IHumanFrameReader";
import { prepareHumanFrameReader as prepareFrame } from "./prepareHumanFrameReader";

/**
 * A frame target prepared for a context.
 *
 *   The places it names are solved once and a link's point taken once in the
 *   link's own frame, so a second only composes what its readers give.
 *
 * @param context The occurrence's context.
 * @param target The frame target.
 * @param delay Seconds another performer is read before the second.
 * @returns The frame on the acting performer's posture so far (`before`),
 *   else the carrier's under an overlay, else the entry's: its reader, on the
 *   action's seconds.
 */
export function prepareHumanFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  delay?: HumanFrameDelay,
): (before?: HumanPostureAt) => IHumanFrameReader {
  return prepareFrame(context, target, delay);
}
