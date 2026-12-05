import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import { STRIKING_GUARD_STANCE } from "./STRIKING_GUARD_STANCE";

/** Read stance length from the actor's shoulder width. */
export function measureStrikingStanceLength(body: IAutoMovieMotionHumanBody): number {
  return STRIKING_GUARD_STANCE.lengthShare * 2 * body.measure.shoulderHalfWidth;
}
