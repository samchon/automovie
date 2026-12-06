import type { IAutoMovieAngleRange } from "@automovie/interface";
import { RAD } from "./RAD";

/**
 * Greatest excursion of one clinical coordinate in radians.
 */
export function excursion(range: IAutoMovieAngleRange | null): number {
  return range === null
    ? 0
    : Math.min(
        Math.PI,
        RAD * Math.max(Math.abs(range.min), Math.abs(range.max)),
      );
}
