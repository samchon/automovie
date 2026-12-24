import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where the legs of a walker hang on its trunk: in pairs, the first pair in front. */
export function walkerHips(legs: number): readonly IAutoMovieVector3[] {
  const pairs: number = Math.ceil(legs / 2);
  return Array.from({ length: legs }, (_: unknown, leg: number): IAutoMovieVector3 => ({
    x: leg % 2 === 0 ? 0.1 : -0.1, y: 0, z: pairs === 1 ? 0 : 0.25 - (0.5 * Math.floor(leg / 2)) / (pairs - 1),
  }));
}
