import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

/** Select the point carried to the shared site by each hand. */
export function meetSurface(
  contact: IAutoMovieMotionHumanReach.IMeet["contact"],
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanHand.Surface {
  if (contact === "fingertips") return "indexTip";
  return contact === "clasp" && side === "left" ? "handBack" : "palm";
}
