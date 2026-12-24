import { QUOTIENT_SLACK } from "./QUOTIENT_SLACK";

/**
 * The first and last whole multiple of the step from `min` to `max`, both
 * included, as counts of steps. The last is below the first when none lies
 * there.
 *
 * The quotients take a slack of 1e-9 steps, so an edge such as 0.6 at a 0.1
 * step, whose quotient rounds to 6.000000000000001, keeps its line.
 */
export function spanGridLines(
  min: number,
  max: number,
  step: number,
): { first: number; last: number } {
  return {
    first: Math.ceil(min / step - QUOTIENT_SLACK),
    last: Math.floor(max / step + QUOTIENT_SLACK),
  };
}
