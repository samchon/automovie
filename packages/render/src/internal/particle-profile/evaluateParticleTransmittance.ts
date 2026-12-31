import type {
  IAutoMovieEffectRecipe,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedParticleDisc } from "./IPreparedParticleDisc";
import type { IPreparedParticleTransmittance } from "./IPreparedParticleTransmittance";
import { measureParticleCover } from "./measureParticleCover";

/**
 * Evaluate exact transmittance for one world point against a prepared state,
 * skipping any contiguous half proven separated from the sight line by a
 * world-axis plane through the eye.
 */
export function evaluateParticleTransmittance(
  state: IPreparedParticleTransmittance,
  point: IAutoMovieVector3,
): number {
  const {
    cameraPosition,
    profile,
    safeMaxProfileRadiusSq,
    discs,
    mid,
    mask0,
    mask1,
  } = state;
  const count: number = discs.length;
  if (count === 0) return 1;
  const sightX: number = point.x - cameraPosition.x;
  const sightY: number = point.y - cameraPosition.y;
  const sightZ: number = point.z - cameraPosition.z;
  let passed: number = 1;
  if (mask0 === 0 && mask1 === 0)
    return scanRange(
      discs,
      0,
      count,
      sightX,
      sightY,
      sightZ,
      profile,
      safeMaxProfileRadiusSq,
      passed,
    );
  const finiteSight: boolean =
    sightX - sightX === 0 && sightY - sightY === 0 && sightZ - sightZ === 0;
  const missMask: number = finiteSight
    ? (sightX <= 0 ? 1 : 0) |
      (sightX >= 0 ? 2 : 0) |
      (sightY <= 0 ? 4 : 0) |
      (sightY >= 0 ? 8 : 0) |
      (sightZ <= 0 ? 16 : 0) |
      (sightZ >= 0 ? 32 : 0)
    : 0;
  if ((mask0 & missMask) === 0) {
    passed = scanRange(
      discs,
      0,
      mid,
      sightX,
      sightY,
      sightZ,
      profile,
      safeMaxProfileRadiusSq,
      passed,
    );
    if (passed === 0) return 0;
  }
  if ((mask1 & missMask) === 0) {
    passed = scanRange(
      discs,
      mid,
      count,
      sightX,
      sightY,
      sightZ,
      profile,
      safeMaxProfileRadiusSq,
      passed,
    );
  }
  return passed;
}

function scanRange(
  discs: readonly IPreparedParticleDisc[],
  from: number,
  to: number,
  sightX: number,
  sightY: number,
  sightZ: number,
  profile: readonly IAutoMovieEffectRecipe.IParticleCover[],
  safeMaxProfileRadiusSq: number,
  passed: number,
): number {
  let current: number = passed;
  for (let i: number = from; i < to; ++i) {
    const { across, along, normal, center, opacity, height, boundRadiusSq } =
      discs[i]!;
    const slope: number =
      normal.x * sightX + normal.y * sightY + normal.z * sightZ;
    if (slope === 0) continue;
    const reach: number = height / slope;
    if (reach <= 0 || reach >= 1) continue;
    const mx: number = sightX * reach - center.x;
    const my: number = sightY * reach - center.y;
    const mz: number = sightZ * reach - center.z;
    if (mx * mx + my * my + mz * mz > boundRadiusSq) continue;
    const u: number = mx * across.x + my * across.y + mz * across.z;
    const v: number = mx * along.x + my * along.y + mz * along.z;
    const rSq: number = u * u + v * v;
    if (rSq > safeMaxProfileRadiusSq) continue;
    const cover: number = measureParticleCover(profile, Math.sqrt(rSq));
    if (cover === 0) continue;
    current *= 1 - opacity * cover;
    if (current === 0) return 0;
  }
  return current;
}
