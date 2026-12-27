import type { IGarmentFaceLimit } from "./IGarmentFaceLimit";

/**
 * Measure how far a face is drawn out over its flat pattern.
 *
 * @returns The greatest and the least length of a material direction over its flat length, and the
 *   terms they come from: where the two axes `p` and `q` of the pattern lie, their product `xy`,
 *   half the difference `off` of their squares and half that of the squares of `most` and `least`.
 */
export function measureGarmentStretch(
  positions: ArrayLike<number>,
  { corners, inverse }: Pick<IGarmentFaceLimit, "corners" | "inverse">,
): Record<"most" | "least" | "off" | "half" | "xy" | "px" | "py" | "pz" | "qx" | "qy" | "qz", number> {
  const a: number = 3 * corners[0];
  const b: number = 3 * corners[1];
  const c: number = 3 * corners[2];
  const ux: number = positions[b]! - positions[a]!;
  const uy: number = positions[b + 1]! - positions[a + 1]!;
  const uz: number = positions[b + 2]! - positions[a + 2]!;
  const vx: number = positions[c]! - positions[a]!;
  const vy: number = positions[c + 1]! - positions[a + 1]!;
  const vz: number = positions[c + 2]! - positions[a + 2]!;
  const px: number = ux * inverse[0] + vx * inverse[2];
  const py: number = uy * inverse[0] + vy * inverse[2];
  const pz: number = uz * inverse[0] + vz * inverse[2];
  const qx: number = ux * inverse[1] + vx * inverse[3];
  const qy: number = uy * inverse[1] + vy * inverse[3];
  const qz: number = uz * inverse[1] + vz * inverse[3];
  const xx: number = px * px + py * py + pz * pz;
  const yy: number = qx * qx + qy * qy + qz * qz;
  const xy: number = px * qx + py * qy + pz * qz;
  const mean: number = (xx + yy) / 2;
  const off: number = (xx - yy) / 2;
  const half: number = Math.sqrt(off * off + xy * xy);
  return {
    most: Math.sqrt(mean + half),
    least: Math.sqrt(Math.max(0, mean - half)),
    off,
    half,
    xy,
    px,
    py,
    pz,
    qx,
    qy,
    qz,
  };
}
