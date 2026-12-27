import type { IAutoMovieDirectionBounded } from "@automovie/interface";

import { sized } from "../whole-body/sized";

/** So much to each side of nothing, in degrees for a turn and in metres or body lengths for a way. */
export function bounded(most: sized.ILength): IAutoMovieDirectionBounded {
  return {
    type: "bounded",
    least: sized.times(most, -1),
    most,
  };
}
