import type { IAutoMovieCaptionReadabilityBoundary } from "@automovie/interface";

/**
 * Whether a value reaches a minimum boundary, inclusive or not.
 */
export function minimumBoundaryPassed(
  value: number,
  boundary: IAutoMovieCaptionReadabilityBoundary,
): boolean {
  return boundary.inclusive ? value >= boundary.value : value > boundary.value;
}
