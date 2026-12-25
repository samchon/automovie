import type { AutoMovieBodySide } from "@automovie/interface";

/** The side in the name of a part, such as `leftHeel`. */
export function sideOfPart(part: string): AutoMovieBodySide {
  return part.startsWith("left") ? "left" : "right";
}
