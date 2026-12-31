import { upperSum } from "../clearance/upperSum";

/** Upper bound on the absolute displacement between two coordinates. */
export function difference(a: number, b: number): number {
  return upperSum(Math.max(a, b), -Math.min(a, b));
}
