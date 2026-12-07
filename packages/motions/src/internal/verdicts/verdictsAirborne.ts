import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import { isHumanVerdictAirborne } from "../human-motion-verdict/isHumanVerdictAirborne";

/**
 * Whether an action of one performer carries a body the floor does not: the
 * performer whose floor, plant and balance bounds `of` leaves unread.
 */
export function verdictsAirborne(
  performance: IAutoMovieMotionHumanVerdicts.IPerformance,
  subject: string,
): boolean {
  return isHumanVerdictAirborne(performance.segments(subject));
}
