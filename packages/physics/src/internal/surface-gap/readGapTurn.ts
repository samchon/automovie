import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IGapTurn } from "./IGapTurn";
import { invertGapFrame } from "./invertGapFrame";
import { measureGapShift } from "./measureGapShift";
import { placeGapTurn } from "./placeGapTurn";

/**
 * Read the motion of a box between two frames, or `null` where one of them is flat or only one
 * of them mirrors.
 *
 * The turn is the one that takes the axes of the first frame into those of the second. Each axis
 * keeps its greater length, and by how much that and a skewed frame miss the two ends is told in
 * `off`.
 *
 * @reference K. Shoemake, "Animating rotation with quaternion curves", SIGGRAPH 1985: a turn by
 *   the angle and the axis between two attitudes
 *
 * @param extent Least and greatest corner of the box in the frame.
 */
export function readGapTurn(
  extent: Float64Array,
  from: Float64Array,
  to: Float64Array,
): IGapTurn | null {
  if (invertGapFrame(from) === null || invertGapFrame(to) === null) return null;
  const axes: Float64Array = new Float64Array(9);
  const next: Float64Array = new Float64Array(9);
  const size: Float64Array = new Float64Array(3);
  for (let axis: number = 0; axis < 9; axis += 3) {
    const before: number = lengthOf(from[axis]!, from[axis + 1]!, from[axis + 2]!);
    const after: number = lengthOf(to[axis]!, to[axis + 1]!, to[axis + 2]!);
    size[axis / 3] = Math.max(before, after);
    for (let i: number = 0; i < 3; ++i) {
      axes[axis + i] = from[axis + i]! / before;
      next[axis + i] = to[axis + i]! / after;
    }
  }
  if (measureHand(axes) > 0 !== measureHand(next) > 0) return null;

  /** The entry of the turn that takes `axes` into `next`. */
  function turn(row: number, column: number): number {
    return (
      next[row]! * axes[column]! +
      next[3 + row]! * axes[3 + column]! +
      next[6 + row]! * axes[6 + column]!
    );
  }
  // A turn less its transpose holds the axis times twice the sine, and its trace is one more
  // than twice the cosine, so the arc tangent is exact at any angle.
  const skew: readonly [number, number, number] = [
    turn(2, 1) - turn(1, 2),
    turn(0, 2) - turn(2, 0),
    turn(1, 0) - turn(0, 1),
  ];
  const sine: number = lengthOf(...skew);
  const cosine: number = turn(0, 0) + turn(1, 1) + turn(2, 2) - 1;
  const pole: Float64Array = Float64Array.of(1, 0, 0);
  if (cosine < 0) {
    // Beyond a quarter turn the even part, the cosine and the axis times itself, tells the axis
    // but for its sign. Its greatest entry on the diagonal picks the column.
    const even = (row: number, column: number): number =>
      (turn(row, column) + turn(column, row)) / 2 - (row === column ? cosine / 2 : 0);
    let column: number = 0;
    for (let i: number = 1; i < 3; ++i) if (even(i, i) > even(column, column)) column = i;
    pole.set([even(0, column), even(1, column), even(2, column)]);
    const along: number = pole[0]! * skew[0] + pole[1]! * skew[1] + pole[2]! * skew[2];
    const length: number = lengthOf(pole[0]!, pole[1]!, pole[2]!) * (along < 0 ? -1 : 1);
    for (let i: number = 0; i < 3; ++i) pole[i] = pole[i]! / length;
  } else if (sine > 0) pole.set(skew.map((part: number): number => part / sine));

  const middle: Float64Array = Float64Array.from(
    { length: 3 },
    (_, axis: number): number => (extent[axis]! + extent[axis + 3]!) / 2,
  );
  const half: Float64Array = Float64Array.from(
    { length: 3 },
    (_, axis: number): number => (size[axis]! * (extent[axis + 3]! - extent[axis]!)) / 2,
  );
  const start: Float64Array = carry(from, middle);
  const end: Float64Array = carry(to, middle);
  const motion: Omit<IGapTurn, "off"> = {
    middle,
    start,
    way: end.map((value: number, axis: number): number => value - start[axis]!),
    axes,
    size,
    half,
    radius: lengthOf(half[0]!, half[1]!, half[2]!),
    pole,
    angle: AutoMovieGeometryMath.atan2(sine, cosine),
  };
  return {
    ...motion,
    off: Math.max(
      measureGapShift(extent, from, placeGapTurn(motion, 0)),
      measureGapShift(extent, to, placeGapTurn(motion, 1)),
    ),
  };
}

function lengthOf(x: number, y: number, z: number): number {
  return Math.sqrt(x * x + y * y + z * z);
}

/** Positive for right-handed axes and negative for mirrored ones. */
function measureHand(axes: Float64Array): number {
  return (
    axes[0]! * (axes[4]! * axes[8]! - axes[5]! * axes[7]!) +
    axes[1]! * (axes[5]! * axes[6]! - axes[3]! * axes[8]!) +
    axes[2]! * (axes[3]! * axes[7]! - axes[4]! * axes[6]!)
  );
}

function carry(frame: Float64Array, point: Float64Array): Float64Array {
  return Float64Array.from(
    { length: 3 },
    (_, axis: number): number =>
      frame[axis]! * point[0]! +
      frame[3 + axis]! * point[1]! +
      frame[6 + axis]! * point[2]! +
      frame[9 + axis]!,
  );
}
