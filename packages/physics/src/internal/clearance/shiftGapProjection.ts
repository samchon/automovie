import {
  AutoMovieGeometryBinary64Operations,
  type AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";

/** Subtract both terms of a distance on one exact grid, retaining the signed root. */
export function shiftGapProjection(
  gap: AutoMovieGeometrySeparationOperations.ISeparationGap,
  shift: number,
  correction: number = 0,
): AutoMovieGeometrySeparationOperations.ISeparationGap {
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
