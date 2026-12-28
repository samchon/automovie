import type { IPreparedRigidYield } from "./IPreparedRigidYield";

/** Evaluate directional inverse effective mass from a prepared rigid body's inverse inertia. */
export function yieldFromPrepared(
  prepared: IPreparedRigidYield,
  place: readonly number[],
  normal: readonly number[],
): number {
  const x: number = place[0]! - prepared.cx;
  const y: number = place[1]! - prepared.cy;
  const z: number = place[2]! - prepared.cz;
  const nx: number = normal[0]!;
  const ny: number = normal[1]!;
  const nz: number = normal[2]!;
  const u: number = y * nz - z * ny;
  const v: number = z * nx - x * nz;
  const w: number = x * ny - y * nx;
  const { invMass, a0, a1, a2, b1, b2, c2, whole } = prepared;
  return (
    invMass +
    (u * (a0 * u + a1 * v + a2 * w) +
      v * (a1 * u + b1 * v + b2 * w) +
      w * (a2 * u + b2 * v + c2 * w)) /
      whole
  );
}
