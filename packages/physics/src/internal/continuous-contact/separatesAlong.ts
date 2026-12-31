import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Whether one fixed direction keeps two moving sets of corners more than
 * `separation` metres apart all the time.
 *
 * Each corner goes straight from its place in `begin` to the one in `end`. Along
 * a fixed direction the gap between both sets is a minimum of affine functions of
 * the time. It is concave, so its least value stands at an end.
 *
 * @param split How many of the corners belong to the first set.
 * @param size Greatest absolute coordinate of all corners.
 */
export function separatesAlong(
  begin: readonly IAutoMovieVector3[],
  end: readonly IAutoMovieVector3[],
  split: number,
  size: number,
  separation: number,
  nx: number,
  ny: number,
  nz: number,
): boolean {
  const nMax: number = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz));
  if (nMax === 0 || nMax === Infinity) return false;
  const dx: number = nx / nMax;
  const dy: number = ny / nMax;
  const dz: number = nz / nMax;
  const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const l1: number = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
  // Outward rounding bound covering dot products, subtraction, norm, and separation scaling.
  const threshold: number = separation * length +
    ROUNDING_FACTOR * (l1 * size + separation * length) +
    16 * Number.MIN_VALUE;
  if (threshold === Infinity) return false;

  let aMin0: number = Infinity;
  let aMax0: number = -Infinity;
  let bMin0: number = Infinity;
  let bMax0: number = -Infinity;
  let aMin1: number = Infinity;
  let aMax1: number = -Infinity;
  let bMin1: number = Infinity;
  let bMax1: number = -Infinity;
  for (let i: number = 0; i < begin.length; ++i) {
    const p0: IAutoMovieVector3 = begin[i]!;
    const p1: IAutoMovieVector3 = end[i]!;
    const d0: number = dx * p0.x + dy * p0.y + dz * p0.z;
    const d1: number = dx * p1.x + dy * p1.y + dz * p1.z;
    if (i < split) {
      if (d0 < aMin0) aMin0 = d0;
      if (d0 > aMax0) aMax0 = d0;
      if (d1 < aMin1) aMin1 = d1;
      if (d1 > aMax1) aMax1 = d1;
    } else {
      if (d0 < bMin0) bMin0 = d0;
      if (d0 > bMax0) bMax0 = d0;
      if (d1 < bMin1) bMin1 = d1;
      if (d1 > bMax1) bMax1 = d1;
    }
  }
  return (
    (aMin0 - bMax0 > threshold && aMin1 - bMax1 > threshold) ||
    (bMin0 - aMax0 > threshold && bMin1 - aMax1 > threshold)
  );
}

/** Outward floating-point error multiplier (`16 * Number.EPSILON`) for fixed-direction dot/norm bounds. */
const ROUNDING_FACTOR: number = 16 * Number.EPSILON;
