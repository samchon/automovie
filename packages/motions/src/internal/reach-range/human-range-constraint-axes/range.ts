import type {
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanLimits,
} from "@automovie/interface";

/** Report a missing clinical axis as locked at zero degrees. */
export function range(
  interval: IAutoMovieAngleRange | null,
): IAutoMovieMotionHumanLimits.IRange {
  return interval === null
    ? { minimum: 0, maximum: 0 }
    : { minimum: interval.min, maximum: interval.max };
}
