/**
 * The frame that takes the world into the frame of a part, or `null` for one that is flat along
 * some direction as far as the numbers tell, and where an entry overflows.
 *
 * The determinant is a sum of six products. Its error is at most eight half units of rounding
 * times the sum of their sizes, one for each entry and five for the sums and products, so a
 * smaller one may be zero. Both sides grow alike with each axis.
 *
 * @reference N. J. Higham, "Accuracy and Stability of Numerical Algorithms", 2002, section 3.1
 *
 * @param frame Its x, y and z axis and its origin, twelve numbers.
 */
export function invertGapFrame(
  frame: ArrayLike<number>,
  out: Float64Array = new Float64Array(12),
): Float64Array | null {
  let widest: number = 0;
  let sizes: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const one: number = 3 * ((axis + 1) % 3);
    const other: number = 3 * ((axis + 2) % 3);
    for (let i: number = 0; i < 3; ++i) {
      const j: number = (i + 1) % 3;
      const k: number = (i + 2) % 3;
      const plus: number = frame[one + j]! * frame[other + k]!;
      const minus: number = frame[one + k]! * frame[other + j]!;
      const wide: number = Math.abs(plus) + Math.abs(minus);
      widest = Math.max(widest, wide);
      // The row of the inverse for this axis is the cross product of the two others.
      out[3 * i + axis] = plus - minus;
      if (axis === 0) sizes += Math.abs(frame[i]!) * wide;
    }
  }
  // These sizes bound every cofactor and the determinant, so neither can overflow alone.
  if (widest === Infinity || sizes === Infinity) return null;
  const determinant: number =
    frame[0]! * out[0]! + frame[1]! * out[3]! + frame[2]! * out[6]!;
  // A subnormal cofactor can be amplified by the first column.
  const tiny = 16 * Number.MIN_VALUE * Math.max(
    1, Math.abs(frame[0]!), Math.abs(frame[1]!), Math.abs(frame[2]!),
  );
  if (Math.abs(determinant) <= 4 * Number.EPSILON * sizes + tiny) return null;
  for (let i: number = 0; i < 9; ++i) {
    out[i] = out[i]! / determinant;
    // A small determinant can overflow the quotient.
    if (Math.abs(out[i]!) === Infinity) return null;
  }
  for (let axis: number = 0; axis < 3; ++axis) {
    const x: number = out[axis]! * frame[9]!;
    const y: number = out[3 + axis]! * frame[10]!;
    const z: number = out[6 + axis]! * frame[11]!;
    // Reject overflowing products before combining opposite infinities.
    if (Math.abs(x) + Math.abs(y) + Math.abs(z) === Infinity) return null;
    out[9 + axis] = -(x + y + z);
  }
  return out;
}
