import type { IAutoMovieCaptionReadabilityBoundary } from "@automovie/interface";

/**
 * Whether a value stays under a maximum boundary, inclusive or not.
 */
export function maximumBoundaryPassed(
  value: number,
  boundary: IAutoMovieCaptionReadabilityBoundary,
): boolean {
  return boundary.inclusive ? value <= boundary.value : value < boundary.value;
}
