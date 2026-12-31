import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";

/** Upper distance between two packed points, including subnormal travel. */
export function upperLooseTravel(
  a: Float64Array, i: number, b: Float64Array, j: number,
): number {
  function difference(axis: number): number {
    const x = a[i + axis]!, y = b[j + axis]!;
    return x > y ? upperSum(x, -y) : upperSum(y, -x);
  }
  return upperHypot3(difference(0), difference(1), difference(2));
}
