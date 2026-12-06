import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

export const MIN_OPPOSITION: number = Math.cos(
  AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI / 180,
);
