import { AutoMovieCoreFilmTolerance } from "@automovie/core";

export const MIN_OPPOSITION: number = Math.cos(
  AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI / 180,
);
