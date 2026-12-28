import type { IGarmentFaceLimit } from "./IGarmentFaceLimit";

/**
 * Shorten the material directions of a face that are longer than its limit,
 * about the middle of the face.
 *
 * @reference H. Wang et al., Multi-resolution isotropic strain limiting, ACM
 *   Trans. Graph. 29(6), 2010: the singular values of a face's deformation are
 *   cut at the limit and its corners moved to match. The faces are taken one
 *   after another, and `prepareGarmentPatches` is the coarse resolution.
 */
export function limitGarmentFace(
  positions: Float64Array,
  face: IGarmentFaceLimit,
): void {
  const { corners, inverse, flat, limit } = face;
  const a: number = 3 * corners[0];
  const b: number = 3 * corners[1];
  const c: number = 3 * corners[2];
  const ux: number = positions[b]! - positions[a]!;
  const uy: number = positions[b + 1]! - positions[a + 1]!;
  const uz: number = positions[b + 2]! - positions[a + 2]!;
  const vx: number = positions[c]! - positions[a]!;
  const vy: number = positions[c + 1]! - positions[a + 1]!;
  const vz: number = positions[c + 2]! - positions[a + 2]!;
  const inv0: number = inverse[0];
  const inv1: number = inverse[1];
  const inv2: number = inverse[2];
  const inv3: number = inverse[3];
  const px: number = ux * inv0 + vx * inv2;
  const py: number = uy * inv0 + vy * inv2;
  const pz: number = uz * inv0 + vz * inv2;
  const qx: number = ux * inv1 + vx * inv3;
  const qy: number = uy * inv1 + vy * inv3;
  const qz: number = uz * inv1 + vz * inv3;
  const xx: number = px * px + py * py + pz * pz;
  const yy: number = qx * qx + qy * qy + qz * qz;
  const xy: number = px * qx + py * qy + pz * qz;
  const mean: number = (xx + yy) * 0.5;
  const off: number = (xx - yy) * 0.5;
  const disc: number = off * off + xy * xy;
  const limit2: number = limit * limit;
  // Exact eigenvalue test: mean + sqrt(disc) <= limit^2 iff mean <= limit^2 and disc <= (limit^2 - mean)^2.
  if (mean <= limit2) {
    const slack: number = limit2 - mean;
    if (disc <= slack * slack) return;
  }
  const half: number = Math.sqrt(disc);
  const most: number = Math.sqrt(mean + half);
  if (most <= limit) return;
  const minEig: number = mean - half;
  // The products of the longest direction on the pattern, by the double angle. A face that is drawn out alike has none.
  const own: number = half > 0 ? (1 + off / half) * 0.5 : 1;
  const both: number = half > 0 ? xy / (2 * half) : 0;
  // What each of the two directions gives back, on the axes of the pattern.
  const first: number = 1 - limit / most;
  const second: number = minEig > limit2 ? 1 - limit / Math.sqrt(minEig) : 0;
  const backX: number = first * own + second * (1 - own);
  const backXY: number = (first - second) * both;
  const backY: number = first * (1 - own) + second * own;
  const f0: number = flat[0];
  const f1: number = flat[1];
  const f2: number = flat[2];
  const f3: number = flat[3];

  const dux: number = px * backX + qx * backXY;
  const dvx: number = px * backXY + qx * backY;
  const toBx: number = dux * f0 + dvx * f2;
  const toCx: number = dux * f1 + dvx * f3;
  const midX: number = (toBx + toCx) / 3;
  positions[a]! += midX;
  positions[b]! += midX - toBx;
  positions[c]! += midX - toCx;

  const duy: number = py * backX + qy * backXY;
  const dvy: number = py * backXY + qy * backY;
  const toBy: number = duy * f0 + dvy * f2;
  const toCy: number = duy * f1 + dvy * f3;
  const midY: number = (toBy + toCy) / 3;
  positions[a + 1]! += midY;
  positions[b + 1]! += midY - toBy;
  positions[c + 1]! += midY - toCy;

  const duz: number = pz * backX + qz * backXY;
  const dvz: number = pz * backXY + qz * backY;
  const toBz: number = duz * f0 + dvz * f2;
  const toCz: number = duz * f1 + dvz * f3;
  const midZ: number = (toBz + toCz) / 3;
  positions[a + 2]! += midZ;
  positions[b + 2]! += midZ - toBz;
  positions[c + 2]! += midZ - toCz;
}
