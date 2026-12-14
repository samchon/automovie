import { AutoMovieCoreFilmTolerance } from "@automovie/core";

export const HUMAN_FRAME_WALL_REFINEMENT_SINE: number = Math.sin(
  (AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
);
