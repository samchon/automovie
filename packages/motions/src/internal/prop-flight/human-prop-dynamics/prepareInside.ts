import { ulp as humanPropDynamicsUlp } from "./ulp";

/**
 * A second held strictly inside a stretch, one rounding step in from each
 * end, so an input that jumps at an end is read as this stretch's side of
 * it.
 */
export function prepareInside(start: number, end: number): (t: number) => number {
  const least: number = start + humanPropDynamicsUlp(start);
  const most: number = end - humanPropDynamicsUlp(end);
  return (t: number): number => Math.min(most, Math.max(least, t));
}
