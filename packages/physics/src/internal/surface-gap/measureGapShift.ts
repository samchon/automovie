/**
 * The farthest that a point of a box lies from itself under two frames, metres.
 *
 * The way between is an affine function of the point and its length is convex, so it is greatest
 * at a corner.
 *
 * @param extent Least and greatest corner in the frame.
 */
export function measureGapShift(
  extent: ArrayLike<number>,
  one: ArrayLike<number>,
  other: ArrayLike<number>,
): number {
  let greatest: number = 0;
  for (let corner: number = 0; corner < 8; ++corner) {
    let square: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      let way: number = other[9 + axis]! - one[9 + axis]!;
      for (let from: number = 0; from < 3; ++from)
        way +=
          (other[3 * from + axis]! - one[3 * from + axis]!) *
          extent[(corner & (1 << from)) === 0 ? from : from + 3]!;
      square += way * way;
    }
    greatest = Math.max(greatest, square);
  }
  return Math.sqrt(greatest);
}
