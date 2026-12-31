import { upperSum } from "../clearance/upperSum";

/** Outward-rounded sum of nonnegative numbers. */
export function upperTotal(...all: readonly number[]): number {
  let sum: number = 0;
  for (const one of all) sum = upperSum(sum, one);
  return sum;
}
