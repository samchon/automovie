import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * Use the unoccupied opposite limb.
 */
export function opposite(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}
