import type { IAutoMovieMotionHumanStrikingStance } from "@automovie/interface";
import { STRIKING_STANCE } from "../striking-actions/STRIKING_STANCE";

/** Read the body heading from the selected lead side and staged line. */
export function readStrikingStanceHeading(
  stance: IAutoMovieMotionHumanStrikingStance.IStance,
): number {
  return stance.line + (stance.lead === "left" ? -STRIKING_STANCE.turn : STRIKING_STANCE.turn);
}
