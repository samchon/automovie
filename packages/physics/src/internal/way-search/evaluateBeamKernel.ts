/**
 * Evaluate the bend at `t` of a beam of length 1, held with its place and its slope at
 * both ends, under a load of 1 at `s`.
 *
 * Among all curves with value and rate 0 at both ends and one value at `s`, this one
 * has the least integral of the squared second derivative. The integral of the product
 * of the second derivatives of two of them is the value of one at the load of the other.
 */
export function evaluateBeamKernel(t: number, s: number): number {
  if (t > s) return evaluateBeamKernel(1 - t, 1 - s);
  return (t ** 2 * (1 - s) ** 2 * (3 * s - t * (1 + 2 * s))) / 6;
}
