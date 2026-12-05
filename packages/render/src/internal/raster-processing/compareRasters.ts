import type { IAutoMovieRasterComparison, IAutoMovieRasterImage } from "@automovie/interface";
import { compareRastersImplementation } from "./compareRastersImplementation";

/** Compare two equal-sized pictures and return a marked difference image. */
export function compareRasters(
  before: IAutoMovieRasterImage,
  after: IAutoMovieRasterImage,
  tolerance: number = 0,
): IAutoMovieRasterComparison {
  return compareRastersImplementation(before, after, tolerance);
}
