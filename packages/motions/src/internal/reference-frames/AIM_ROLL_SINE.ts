import { AutoMovieCoreFilmTolerance } from "@automovie/core";

/** A roll guide must have a resolvable component across the aim. */
export const AIM_ROLL_SINE: number = Math.sin(
  (AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
);
