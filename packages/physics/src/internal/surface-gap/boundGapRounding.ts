/**
 * Metres by which the rounding of the numbers may misplace a point of a box in a frame.
 *
 * A coordinate is the sum of three products and the origin. With one half unit of rounding for
 * each of the two factors and four for the sum it is wrong by at most six of them times the sum
 * of the sizes, and a point has three coordinates.
 *
 * @reference N. J. Higham, "Accuracy and Stability of Numerical Algorithms", 2002, section 3.1
 *
 * @param extent Least and greatest corner in the frame.
 */
export function boundGapRounding(
  extent: ArrayLike<number>,
  frame: ArrayLike<number>,
): number {
  let largest: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    let sum: number = Math.abs(frame[9 + axis]!);
    for (let from: number = 0; from < 3; ++from)
      sum +=
        Math.abs(frame[3 * from + axis]!) *
        Math.max(Math.abs(extent[from]!), Math.abs(extent[from + 3]!));
    largest = Math.max(largest, sum);
  }
  // A product that underflows to zero can still move a coordinate. Include
  // the absolute rounding terms even when all relative terms vanish.
  return Math.sqrt(3) * 3 * Number.EPSILON * largest + 16 * Number.MIN_VALUE;
}
