import type { AutoMovieHumanSide } from "@automovie/interface";

/** The opposite side. */
export function otherOf(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}
