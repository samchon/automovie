import type { AutoMovieBodySide } from "@automovie/interface";

/** The opposite side. */
export function otherOf(side: AutoMovieBodySide): AutoMovieBodySide {
  return side === "left" ? "right" : "left";
}
