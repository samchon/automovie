import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * Each foot's rocker hand-overs, seconds (`walkStepFoot.rockers`).
 */
export type IRockers = Readonly<Record<AutoMovieHumanSide, readonly number[]>>;
