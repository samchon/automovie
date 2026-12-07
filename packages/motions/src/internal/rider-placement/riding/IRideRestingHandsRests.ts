import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IRideRestingHandsRest } from "./IRideRestingHandsRest";

/**
 * Each resting hand's wrist, by side.
 */
export type IRideRestingHandsRests = Partial<Record<AutoMovieHumanSide, IRideRestingHandsRest>>;
