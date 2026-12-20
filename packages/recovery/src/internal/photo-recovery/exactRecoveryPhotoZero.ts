import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

/**
 * Decide exact cancellation when an interval dot product straddles zero.
 *
 * Accumulate the original binary64 factors on the product grid 2^-2148.
 * The smallest possible nonzero product is 2^-1074 squared. This fixed
 * grid covers overflow and underflow of intermediate products, following
 * Core's exact binary64 sum-of-products predicate.
 */
export function exactRecoveryPhotoZero(
  offset: number,
  left: readonly number[],
  right: (index: number) => number,
): boolean {
  const base: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(
    offset,
  );
  let total: bigint = base.significand << BigInt(base.exponent + 2148);
  for (const [i, value] of left.entries()) {
    if (value === 0) continue;
    const other: number = right(i);
    if (other === 0) continue;
    const a: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(
      value,
    );
    const b: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(
      other,
    );
    total +=
      (a.significand *
      b.significand) << BigInt(a.exponent + b.exponent + 2148);
  }
  return total === 0n;
}
