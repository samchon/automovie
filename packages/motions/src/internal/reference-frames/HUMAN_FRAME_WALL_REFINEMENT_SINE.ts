import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

export const HUMAN_FRAME_WALL_REFINEMENT_SINE: number = Math.sin(
  (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
);
