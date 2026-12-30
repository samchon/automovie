import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";

/** Subtract the reported distance on the exact projection grid before rounding the remainder. */
export function readGapResidual(
  gap: Separation.ISeparationGap,
  distance: number,
): { near: number; far: number } {
  const { near, far } = readShiftedGap(gap, distance);
  return { near, far };
}

/** Round the signed projection minus a shift once, including its nearest value. */
export function readShiftedGap(
  gap: Separation.ISeparationGap,
  shift: number,
  correction: number = 0,
): { near: number; far: number; distance: number } {
  const shifted = shiftGapProjection(gap, shift, correction);
  // Negate a negative root first so Geometry rounds a difference of
  // magnitudes accurately even if almost every leading bit cancels.
  const out = { near: 0, far: 0, distance: 0 };
  Separation.roundSeparationGrid({
    grid: NO_WITNESSES,
    scale: shifted.scale,
    denominator: shifted.denominator,
    squared: shifted.squared,
    radius: shifted.interior ? -shifted.radius : shifted.radius,
  }, out, Infinity);
  if (gap.interior) {
    const lower: number = -out.far;
    out.far = -out.near;
    out.near = lower;
    out.distance = -out.distance;
  }
  return out;
}

/** Subtract both terms of a distance on one exact grid, retaining the signed root. */
export function shiftGapProjection(
  gap: Separation.ISeparationGap,
  shift: number,
  correction: number = 0,
): Separation.ISeparationGap {
  if (shift === 0 && correction === 0) return gap;
  const grid: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(
    correction === 0 ? [1, shift] : [1, shift, correction],
  );
  const exponent: number = 1 - grid[0]!.toString(2).length;
  const scale: number = Math.min(exponent, gap.scale);
  const bits: bigint = BigInt(gap.scale - scale);
  const amount: bigint = grid[1]! + (grid[2] ?? 0n);
  return {
    scale,
    denominator: gap.denominator,
    squared: gap.squared << (2n * bits),
    radius: (gap.radius << bits) + ((amount * gap.denominator) << BigInt(exponent - scale)),
    ...(gap.interior && { interior: true }),
  };
}

/** Geometry reads the point grid only when witnesses are requested. */
const NO_WITNESSES: bigint[] = [];
