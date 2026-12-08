import type { IAutoMovieMotionHumanStrikingHeld } from "@automovie/interface";

import { prepareStrikingHeldDeviation } from "../../striking-held/prepareStrikingHeldDeviation";

/**
 * How far a held tool goes between two hand frames, metres: the greater
 * displacement of its working point and of its end by the hand
 * (`prepareStrikingHeldDeviation`), the chord a phase's minimum-jerk unit is timed
 * on, as the attack is timed on its chord.
 */
export function humanSwordTimingTravel(
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  from: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  to: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
): number {
  return prepareStrikingHeldDeviation(tool, 0)(from, to);
}
