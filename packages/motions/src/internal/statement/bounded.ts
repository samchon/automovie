import type { IAutoMovieDirectionBounded, IAutoMovieNumberLength } from "@automovie/interface";

/** So much to each side of nothing, in degrees for a turn and in metres or body lengths for a way. */
export function bounded(most: number | IAutoMovieNumberLength): IAutoMovieDirectionBounded {
  return {
    type: "bounded",
    least: typeof most === "number" ? -most + 0 : { ...most, share: -most.share + 0 },
    most,
  };
}
