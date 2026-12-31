import type { IAutoMovieVector3 } from "@automovie/interface";

import { upperSum } from "../clearance/upperSum";
import type { IFrameBound } from "./IFrameBound";

/** Bound a frame that rests at a place. */
export function restBound({ x, y, z }: IAutoMovieVector3): IFrameBound {
  return {
    // The sum of the three sizes is never less than the distance.
    reach: upperSum(upperSum(Math.abs(x), Math.abs(y)), Math.abs(z)),
    speed: 0,
    turning: 0,
    acceleration: 0,
    twist: 0,
  };
}
