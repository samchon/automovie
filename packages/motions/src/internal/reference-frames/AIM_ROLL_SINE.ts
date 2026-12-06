import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

/** A roll guide must have a resolvable component across the aim. */
export const AIM_ROLL_SINE: number = Math.sin(
  (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
);
