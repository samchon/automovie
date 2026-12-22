import type { IGarmentBodyMesh } from "./IGarmentBodyMesh";

/**
 * Largest share of its size at which a convex body stands clear of a cloth, about its
 * own centre. A body and a triangle are apart as soon as one face plane of the body
 * separates them, so the share is safe and not always the largest possible one.
 *
 * @param xyz Body vertices in the cloth's frame, `from` onwards.
 * @param margin Metres that stay between the two.
 * @returns At most one. Zero or less when the centre itself lies too close.
 */
export function shrinkGarmentBody(props: {
  mesh: IGarmentBodyMesh;
  xyz: Float64Array;
  from: number;
  centre: readonly [number, number, number];
  cloth: Float64Array;
  indices: readonly number[];
  margin: number;
}): number {
  const { mesh, xyz, from, centre, cloth, indices, margin } = props;
  const [cx, cy, cz] = centre;
  const count: number = cloth.length / 3;
  /** Largest share that each cloth triangle leaves by the faces read so far. */
  const shares: Float64Array = new Float64Array(indices.length / 3).fill(-Infinity);
  const heights: Float64Array = new Float64Array(count);
  for (let f: number = 0; f < mesh.indices.length; f += 3) {
    const a: number = 3 * (from + mesh.indices[f]!);
    const b: number = 3 * (from + mesh.indices[f + 1]!);
    const c: number = 3 * (from + mesh.indices[f + 2]!);
    const ux: number = xyz[b]! - xyz[a]!;
    const uy: number = xyz[b + 1]! - xyz[a + 1]!;
    const uz: number = xyz[b + 2]! - xyz[a + 2]!;
    const vx: number = xyz[c]! - xyz[a]!;
    const vy: number = xyz[c + 1]! - xyz[a + 1]!;
    const vz: number = xyz[c + 2]! - xyz[a + 2]!;
    const x: number = uy * vz - uz * vy;
    const y: number = uz * vx - ux * vz;
    const z: number = ux * vy - uy * vx;
    const norm: number = Math.sqrt(x * x + y * y + z * z);
    const depth: number = (x * (xyz[a]! - cx) + y * (xyz[a + 1]! - cy) + z * (xyz[a + 2]! - cz)) / norm;
    // A triangle without area has no plane, and its neighbours have one.
    if (!(depth > 0)) continue;
    for (let i: number = 0; i < count; ++i)
      heights[i] = ((x * (cloth[3 * i]! - cx) + y * (cloth[3 * i + 1]! - cy) + z * (cloth[3 * i + 2]! - cz)) / norm -
        margin) / depth;
    for (let t: number = 0; t < shares.length; ++t) {
      const least: number = Math.min(
        heights[indices[3 * t]!]!, heights[indices[3 * t + 1]!]!, heights[indices[3 * t + 2]!]!);
      if (least > shares[t]!) shares[t] = least;
    }
  }
  let share: number = 1;
  for (const one of shares) if (one < share) share = one;
  return share;
}
