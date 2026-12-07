import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

export const SWIPE_FACING: number = Math.cos(
  (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
);
