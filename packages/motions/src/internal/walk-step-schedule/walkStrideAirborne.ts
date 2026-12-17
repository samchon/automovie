import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkStrideFeet } from "./IWalkStrideFeet";

/**
 * The foot in the air of an entry in stride.
 *
 * @param entry Whether each entry foot is planted.
 * @returns The side, or undefined when both feet stand or neither does.
 */
export function walkStrideAirborne(
  entry: IWalkStrideFeet,
): AutoMovieHumanSide | undefined {
  return entry.feet.left.planted === entry.feet.right.planted
    ? undefined
    : entry.feet.left.planted
      ? "right"
      : "left";
}
