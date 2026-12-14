import { AutoMovieCoreFilmTolerance } from "@automovie/core";

export const SWIPE_FACING: number = Math.cos(
  (AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
);
