import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

/** Name the receiving surface in the contact window. */
export function leftRegion(
  contact: IAutoMovieMotionHumanReach.IMeet["contact"],
): AutoMovieHumanoidRegion {
  if (contact === "fingertips") return "indexTipLeft";
  return contact === "clasp" ? "handBackLeft" : "palmLeft";
}
