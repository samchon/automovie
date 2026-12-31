import { AutoMovieGeometryMath } from "@automovie/geometry";

import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IGapTurn } from "./IGapTurn";
import { measureGapShift } from "./measureGapShift";
import { placeGapTurn } from "./placeGapTurn";

/** The least normal binary64 value and its exact reciprocal. */
const MIN_NORMAL: number = Number.MIN_VALUE / Number.EPSILON;
const NORMAL_SCALE: number = 1 / MIN_NORMAL;

/**
 * Read the motion of a box between two frames, or `null` where one of them is flat or only one
 * of them mirrors.
 *
 * The turn is the one that takes the axes of the first frame into those of the second. Each axis
 * keeps its greater length. `off` tells by how much that and a skewed frame miss the two ends,
 * together with the rounding of the frames between them.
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
  const axes: Float64Array = new Float64Array(9);
  const next: Float64Array = new Float64Array(9);
  const size: Float64Array = new Float64Array(3);
  let underflow = 0;
  for (let axis: number = 0; axis < 9; axis += 3) {
    const before: number = lengthOf(from[axis]!, from[axis + 1]!, from[axis + 2]!);
    const after: number = lengthOf(to[axis]!, to[axis + 1]!, to[axis + 2]!);
    // An overflowing axis length cannot be normalized.
    if (before === 0 || after === 0 || before === Infinity || after === Infinity) return null;
    size[axis / 3] = Math.max(before, after);
    if (size[axis / 3]! < MIN_NORMAL) {
      // Rounding a rotating coefficient back to the subnormal grid
      // can hide its error even at both endpoints. Charge it in world
      // metres before the possibly large local coordinates amplify it.
      const local = Math.max(Math.abs(extent[axis / 3]!), Math.abs(extent[3 + axis / 3]!));
      underflow = upperSum(underflow, upperProduct(16 * Number.MIN_VALUE, local));
    }
    normalize(from, axis, before, axes);
    normalize(to, axis, after, next);
  }
  // Check the determinant on normalized columns to avoid cubic overflow.
  const hand: number = measureHand(axes);
  if (hand === 0 || hand !== measureHand(next)) return null;
  const frame: Float64Array = new Float64Array(12);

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
    const length: number = lengthOf(pole[0]!, pole[1]!, pole[2]!);
    if (length === 0) return null;
    normalize(pole, 0, length, pole);
    if (along < 0)
      for (let i = 0; i < 3; ++i) pole[i] = -pole[i]!;
  } else if (sine > 0) normalize(skew, 0, sine, pole);

  const middle: Float64Array = Float64Array.from(
    { length: 3 },
    (_, axis: number): number => AutoMovieGeometryMath.midpoint(extent[axis]!, extent[axis + 3]!),
  );
  const half: Float64Array = Float64Array.from(
    { length: 3 },
    (_, axis: number): number => upperProduct(size[axis]!, Math.max(
      upperSum(middle[axis]!, -extent[axis]!),
      upperSum(extent[axis + 3]!, -middle[axis]!),
    )),
  );
  // An unrepresentable box cannot bound a step.
  if (half.includes(Infinity)) return null;
  const start: Float64Array | null = carry(from, middle);
  const end: Float64Array | null = carry(to, middle);
  if (start === null || end === null) return null;
  const way: Float64Array = end.map((value: number, axis: number): number => value - start[axis]!);
  // Opposing large endpoint coordinates can overflow their difference.
  if (way.includes(Infinity) || way.includes(-Infinity)) return null;
  const placement: number = boundPlacement(extent, size, start, way);
  const radius: number = boundRadius(axes, half);
  if (radius === Infinity) return null;
  const motion: Omit<IGapTurn, "off"> = {
    middle,
    start,
    way,
    axes,
    size,
    half,
    radius,
    pole,
    angle: AutoMovieGeometryMath.atan2(sine, cosine),
  };
  return {
    ...motion,
    off: upperSum(upperSum(underflow, placement), Math.max(
      measureGapShift(extent, from, placeGapTurn(motion, 0, frame)),
      measureGapShift(extent, to, placeGapTurn(motion, 1, frame)),
    )),
  };
}

/**
 * Metres by which rounding may misplace a point under a frame between the two ends, which no
 * comparison at the ends shows.
 *
 * Written in epsilons, the angle and its sine and cosine are off by 3 and the pole by 4. The
 * formula of Rodrigues makes that at most 40 in an entry of a unit axis. The motion read backwards
 * turns axes that were turned already, so this counts twice. The products and sums that place a
 * point add fewer than 24, and three coordinates enlarge the 104 by the root of 3.
 */
function boundPlacement(
  extent: Float64Array,
  size: Float64Array,
  start: Float64Array,
  way: Float64Array,
): number {
  let scale: number = 0;
  for (let axis = 0; axis < 3; ++axis)
    scale = Math.max(scale, Math.abs(start[axis]!) + Math.abs(way[axis]!));
  for (let axis = 0; axis < 3; ++axis)
    scale += size[axis]! * Math.max(Math.abs(extent[axis]!), Math.abs(extent[axis + 3]!));
  return 256 * Number.EPSILON * scale + 16 * Number.MIN_VALUE;
}

/** Opposite corners have equal radii. Skewed frames need all four diagonals. */
function boundRadius(axes: Float64Array, half: Float64Array): number {
  let radius: number = 0;
  for (let i = 0; i < 4; ++i) {
    const y: number = i & 1 ? -half[1]! : half[1]!;
    const z: number = i & 2 ? -half[2]! : half[2]!;
    radius = Math.max(radius, upperHypot3(component(0, y, z), component(1, y, z), component(2, y, z)));
  }
  return radius;

  function component(axis: number, y: number, z: number): number {
    const a: number = axes[axis]! * half[0]!;
    const b: number = axes[3 + axis]! * y;
    const c: number = axes[6 + axis]! * z;
    const scale: number = Math.abs(a) + Math.abs(b) + Math.abs(c);
    // Three products and two sums, with an absolute term for gradual underflow.
    if (scale === Infinity) return Infinity;
    return upperSum(Math.abs(a + b + c), 4 * (Number.EPSILON * scale + Number.MIN_VALUE));
  }
}

function lengthOf(x: number, y: number, z: number): number {
  return AutoMovieGeometryMath.hypot(x, y, z);
}

/** A rounded subnormal norm can lose most of the direction's significant bits. */
function normalize(source: ArrayLike<number>, at: number, norm: number, out: Float64Array): void {
  if (norm < MIN_NORMAL) {
    const x = source[at]! * NORMAL_SCALE;
    const y = source[at + 1]! * NORMAL_SCALE;
    const z = source[at + 2]! * NORMAL_SCALE;
    const scaled = lengthOf(x, y, z);
    out[at] = x / scaled;
    out[at + 1] = y / scaled;
    out[at + 2] = z / scaled;
  } else {
    for (let i = at; i < at + 3; ++i) out[i] = source[i]! / norm;
  }
}

/** The determinant sign, or zero if the normalized frame may be flat. */
function measureHand(axes: Float64Array): number {
  let determinant: number = 0;
  let scale: number = 0;
  for (let i = 0; i < 3; ++i) {
    const j: number = (i + 1) % 3;
    const k: number = (i + 2) % 3;
    const plus: number = axes[3 + j]! * axes[6 + k]!;
    const minus: number = axes[3 + k]! * axes[6 + j]!;
    determinant += axes[i]! * (plus - minus);
    scale += Math.abs(axes[i]!) * (Math.abs(plus) + Math.abs(minus));
  }
  // As in invertGapFrame, allow eight half units plus underflow of the terms.
  return Math.abs(determinant) > 4 * Number.EPSILON * scale + 16 * Number.MIN_VALUE
    ? Math.sign(determinant) : 0;
}

function carry(frame: Float64Array, point: Float64Array): Float64Array | null {
  const out: Float64Array = new Float64Array(3);
  for (let axis = 0; axis < 3; ++axis) {
    const x: number = frame[axis]! * point[0]!;
    const y: number = frame[3 + axis]! * point[1]!;
    const z: number = frame[6 + axis]! * point[2]!;
    // Reject overflowing products before combining opposite infinities.
    if (Math.abs(x) + Math.abs(y) + Math.abs(z) + Math.abs(frame[9 + axis]!) === Infinity) return null;
    out[axis] = x + y + z + frame[9 + axis]!;
  }
  return out;
}
