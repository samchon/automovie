import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Give two unit directions that are square to a motion and to each other.
 *
 * The first one is the wanted direction made square to the motion. When it lies along
 * the motion, the axis that lies least along it takes its place, the first of equal
 * ones. Without a motion the wanted direction itself is the first one.
 */
export function squareDirection(
  wanted: Float64Array,
  motion: Float64Array,
  axes: readonly Float64Array[],
): readonly [Float64Array, Float64Array] {
  const speed: number = AutoMovieGeometryMath.hypot(
    motion[0]!,
    motion[1]!,
    motion[2]!,
  );
  const along: Float64Array = speed === 0
    ? motion
    : motion.map((value) => value / speed);
  const axis: Float64Array = [...axes].sort(
    (a, b) => Math.abs(dot(a, along)) - Math.abs(dot(b, along)),
  )[0]!;
  const first: Float64Array = square(wanted, along) ??
    square(axis, along) ??
    axis;
  if (speed > 0) return [first, cross(along, first)];
  const other: Float64Array = axes.map((one) => square(one, first)).find(
    (one) => one !== null,
  )!;
  return [first, other];

  function square(
    direction: Float64Array,
    to: Float64Array,
  ): Float64Array | null {
    const part: number = dot(direction, to);
    const left: Float64Array = direction.map(
      (value, k) => value - part * to[k]!,
    );
    const length: number = AutoMovieGeometryMath.hypot(
      left[0]!,
      left[1]!,
      left[2]!,
    );
    return length <= ALONG * AutoMovieGeometryMath.hypot(direction[0]!, direction[1]!, direction[2]!)
      ? null
      : left.map((value) => value / length);
  }
  function dot(a: Float64Array, b: Float64Array): number {
    return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  }
  function cross(a: Float64Array, b: Float64Array): Float64Array {
    return Float64Array.of(
      a[1]! * b[2]! - a[2]! * b[1]!,
      a[2]! * b[0]! - a[0]! * b[2]!,
      a[0]! * b[1]! - a[1]! * b[0]!,
    );
  }
}

/**
 * Dimensionless Gram-Schmidt orthogonality floor (`1e-6` of the input vector's
 * norm) below which a direction counts as collinear with the motion axis;
 * scale-invariant across length and speed units.
 */
const ALONG: number = 1e-6;
