import type { AutoMovieHumanSide } from "@automovie/interface";

import type { ILadderPlacing } from "./ILadderPlacing";

/**
 * One stance of the ascent: the contacts it places, the hand it lets go, and
 * the event and the duration it is held for.
 */
export interface ILadderStep {
  place: readonly ILadderPlacing[];
  release?: AutoMovieHumanSide;
  event: string;
  duration?: number;
  stood?: boolean;
}
