import { QUOTIENT_SLACK } from "./QUOTIENT_SLACK";

/**
 * The whole multiples of the step from `min` to `max`, both included.
 *
 * Each value is the step times an integer, so lines of one grid land on the
 * same coordinates whatever the rectangle; the zero multiple is exactly zero.
 * The quotients take a slack of 1e-9 steps, so an edge such as 0.6 at a 0.1
 * step, whose quotient rounds to 6.000000000000001, keeps its line.
 */
export function multiples(min: number, max: number, step: number): number[] {
  const values: number[] = [];
  const last: number = Math.floor(max / step + QUOTIENT_SLACK);
  for (
    let index: number = Math.ceil(min / step - QUOTIENT_SLACK);
    index <= last;
    ++index
  )
    values.push(index === 0 ? 0 : index * step);
  return values;
}
