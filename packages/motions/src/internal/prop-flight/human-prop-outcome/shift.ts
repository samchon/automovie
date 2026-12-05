import type { IAutoMovieProjectileContinue } from "@automovie/interface";

/**
 * A segment of a flight whose zero is `base` seconds after the launch, timed
 * from the launch.
 */
export function shift(
  segment: IAutoMovieProjectileContinue.ISegment,
  base: number,
): IAutoMovieProjectileContinue.ISegment {
  switch (segment.kind) {
    case "flight":
      return { ...segment, start: segment.start + base };
    case "roll":
      return {
        ...segment,
        start: segment.start + base,
        end: segment.end + base,
      };
    case "rest":
      return { ...segment, start: segment.start + base };
  }
}
