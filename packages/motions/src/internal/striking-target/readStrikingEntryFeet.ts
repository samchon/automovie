import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import type { IStrikingEntryPlacement } from "./IStrikingEntryPlacement";

/** Read the ankle and rotation of both feet from the entry. */
export function readStrikingEntryFeet(
  entry: IStrikingEntryPlacement,
): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
  return {
    left: {
      ankle: entry.feet.left.ankle,
      rotation: entry.feet.left.rotation,
    },
    right: {
      ankle: entry.feet.right.ankle,
      rotation: entry.feet.right.rotation,
    },
  };
}
