import type { AutoMovieHumanSide } from "@automovie/interface";

/** The sign of `+X` out to a side: 1 to the left and -1 to the right of a body that faces `+Z`. */
export function outOf(side: AutoMovieHumanSide): 1 | -1 {
  return side === "left" ? 1 : -1;
}
