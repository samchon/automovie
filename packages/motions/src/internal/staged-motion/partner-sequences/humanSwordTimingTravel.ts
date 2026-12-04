import type { IAutoMovieMotionHumanStrikingHeld } from "@automovie/interface";
import { StrikingHeld } from "../../../striking/internal/StrikingHeld";

/*
 * How far a held tool goes between two hand frames, metres: the greater
 * displacement of its working point and of its end by the hand
 * (`StrikingHeld.strayed`), the chord a phase's minimum-jerk unit is timed
 * on, as the attack is timed on its chord.
 */
export function humanSwordTimingTravel(
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  from: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  to: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
): number {
  return StrikingHeld.prepareStrayed(tool, 0)(from, to);
}
