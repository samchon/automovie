import { upperSum } from "./upperSum";

/** Greatest binary64 lower bound of a sum. */
export function lowerSum(a: number, b: number): number {
  const result: number = -upperSum(-a, -b);
  return result === 0 ? 0 : result;
}
