import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prove that two linearly moving convex features stay strictly separated by more than `separation`
 * over `[0, 1]` using a single fixed separating direction.
 *
 * Along any fixed direction `n`, the signed gap `min_{p in A} n.p(t) - max_{q in B} n.q(t)` is a
 * minimum of affine functions of `t`, which is concave on `[0, 1]` and attains its minimum at an
 * endpoint. A certified outward-rounded gap above `separation * |n|` at both `t = 0` and `t = 1`
 * proves separation without box subdivision.
 *
 * @param begin Four corners at `t = 0` (1 + 3 for vertex-face when `triangle`, 2 + 2 for edge-edge).
 * @param end The same four corners at `t = 1`.
 * @param triangle `true` for vertex-face (`[p, a, b, c]`), `false` for edge-edge (`[a, b, c, d]`).
 * @param separation Minimum separation distance in metres.
 */
export function isSeparatedAlongDirection(
  begin: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
  end: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
  triangle: boolean,
  separation: number,
): boolean {
  const [b0, b1, b2, b3] = begin;
  const [e0, e1, e2, e3] = end;
  let maxCoord: number = 0;
  for (let i: number = 0; i < 4; ++i) {
    const p: IAutoMovieVector3 = begin[i]!;
    const q: IAutoMovieVector3 = end[i]!;
    maxCoord = Math.max(
      maxCoord,
      Math.abs(p.x),
      Math.abs(p.y),
      Math.abs(p.z),
      Math.abs(q.x),
      Math.abs(q.y),
      Math.abs(q.z),
    );
  }
  const split: number = triangle ? 1 : 2;

  function testAxis(nx: number, ny: number, nz: number): boolean {
    const nMax: number = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz));
    if (!(nMax > 0 && nMax < Infinity)) return false;
    const dx: number = nx / nMax;
    const dy: number = ny / nMax;
    const dz: number = nz / nMax;
    const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const l1: number = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
    // Outward rounding bound covering dot products, subtraction, norm, and separation scaling.
    const threshold: number = separation * length +
      ROUNDING_FACTOR * (l1 * maxCoord + separation * length) +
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
    for (let i: number = 0; i < 4; ++i) {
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

  // Coordinate axes first (cheapest).
  if (testAxis(1, 0, 0) || testAxis(0, 1, 0) || testAxis(0, 0, 1)) return true;

  if (triangle) {
    // Face normals at t = 0 and t = 1.
    const ab0x: number = b2.x - b1.x;
    const ab0y: number = b2.y - b1.y;
    const ab0z: number = b2.z - b1.z;
    const ac0x: number = b3.x - b1.x;
    const ac0y: number = b3.y - b1.y;
    const ac0z: number = b3.z - b1.z;
    const n0x: number = ab0y * ac0z - ab0z * ac0y;
    const n0y: number = ab0z * ac0x - ab0x * ac0z;
    const n0z: number = ab0x * ac0y - ab0y * ac0x;
    if (testAxis(n0x, n0y, n0z)) return true;

    const ab1x: number = e2.x - e1.x;
    const ab1y: number = e2.y - e1.y;
    const ab1z: number = e2.z - e1.z;
    const ac1x: number = e3.x - e1.x;
    const ac1y: number = e3.y - e1.y;
    const ac1z: number = e3.z - e1.z;
    const n1x: number = ab1y * ac1z - ab1z * ac1y;
    const n1y: number = ab1z * ac1x - ab1x * ac1z;
    const n1z: number = ab1x * ac1y - ab1y * ac1x;
    if (testAxis(n1x, n1y, n1z)) return true;

    // Triangle edge outward directions in face plane at t = 0 and t = 1.
    const bc0x: number = b3.x - b2.x;
    const bc0y: number = b3.y - b2.y;
    const bc0z: number = b3.z - b2.z;
    if (
      testAxis(n0y * ab0z - n0z * ab0y, n0z * ab0x - n0x * ab0z, n0x * ab0y - n0y * ab0x) ||
      testAxis(n0y * bc0z - n0z * bc0y, n0z * bc0x - n0x * bc0z, n0x * bc0y - n0y * bc0x) ||
      testAxis(n0y * ac0z - n0z * ac0y, n0z * ac0x - n0x * ac0z, n0x * ac0y - n0y * ac0x)
    )
      return true;

    const bc1x: number = e3.x - e2.x;
    const bc1y: number = e3.y - e2.y;
    const bc1z: number = e3.z - e2.z;
    if (
      testAxis(n1y * ab1z - n1z * ab1y, n1z * ab1x - n1x * ab1z, n1x * ab1y - n1y * ab1x) ||
      testAxis(n1y * bc1z - n1z * bc1y, n1z * bc1x - n1x * bc1z, n1x * bc1y - n1y * bc1x) ||
      testAxis(n1y * ac1z - n1z * ac1y, n1z * ac1x - n1x * ac1z, n1x * ac1y - n1y * ac1x)
    )
      return true;

    // Centroid-to-vertex directions at t = 0 and t = 1.
    return (
      testAxis(
        3 * b0.x - b1.x - b2.x - b3.x,
        3 * b0.y - b1.y - b2.y - b3.y,
        3 * b0.z - b1.z - b2.z - b3.z,
      ) ||
      testAxis(
        3 * e0.x - e1.x - e2.x - e3.x,
        3 * e0.y - e1.y - e2.y - e3.y,
        3 * e0.z - e1.z - e2.z - e3.z,
      )
    );
  }

  // Edge-edge: cross products of the two edges at t = 0 and t = 1.
  const u0x: number = b1.x - b0.x;
  const u0y: number = b1.y - b0.y;
  const u0z: number = b1.z - b0.z;
  const v0x: number = b3.x - b2.x;
  const v0y: number = b3.y - b2.y;
  const v0z: number = b3.z - b2.z;
  if (testAxis(u0y * v0z - u0z * v0y, u0z * v0x - u0x * v0z, u0x * v0y - u0y * v0x))
    return true;

  const u1x: number = e1.x - e0.x;
  const u1y: number = e1.y - e0.y;
  const u1z: number = e1.z - e0.z;
  const v1x: number = e3.x - e2.x;
  const v1y: number = e3.y - e2.y;
  const v1z: number = e3.z - e2.z;
  if (testAxis(u1y * v1z - u1z * v1y, u1z * v1x - u1x * v1z, u1x * v1y - u1y * v1x))
    return true;

  // Midpoint-to-midpoint directions at t = 0 and t = 1.
  const m0x: number = b0.x + b1.x - b2.x - b3.x;
  const m0y: number = b0.y + b1.y - b2.y - b3.y;
  const m0z: number = b0.z + b1.z - b2.z - b3.z;
  const m1x: number = e0.x + e1.x - e2.x - e3.x;
  const m1y: number = e0.y + e1.y - e2.y - e3.y;
  const m1z: number = e0.z + e1.z - e2.z - e3.z;
  return testAxis(m0x, m0y, m0z) || testAxis(m1x, m1y, m1z);
}

/** Outward floating-point error multiplier (`16 * Number.EPSILON`) for fixed-direction dot/norm bounds. */
const ROUNDING_FACTOR: number = 16 * Number.EPSILON;
