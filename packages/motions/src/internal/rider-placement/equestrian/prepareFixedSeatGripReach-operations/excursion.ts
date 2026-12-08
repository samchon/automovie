import type { IAutoMovieAngleRange } from "@automovie/interface";

import { RADIANS } from "../../../angle-units/RADIANS";

/**
 * Greatest excursion of one clinical coordinate in radians.
 */
export function excursion(range: IAutoMovieAngleRange | null): number {
  return range === null
    ? 0
    : Math.min(
        Math.PI,
        RADIANS * Math.max(Math.abs(range.min), Math.abs(range.max)),
      );
}
