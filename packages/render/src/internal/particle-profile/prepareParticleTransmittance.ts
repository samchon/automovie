import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieEffectParticle,
  IAutoMovieEffectRecipe,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IPreparedParticleDisc,
  IPreparedParticleTransmittance,
} from "./IPreparedParticleTransmittance";
import { PARTICLE_PROFILE } from "./PARTICLE_PROFILE";
import { measureParticleCover } from "./measureParticleCover";
import { prepareParticlePlacement } from "./prepareParticlePlacement";

/**
 * Prepare the share of light that passes an effect's particles on the way from
 * a point to the camera, from zero through one.
 *
 * Each particle is a flat disc of its own size and opacity, turned and
 * stretched as it is drawn. Drawn one over the other, the discs a sight line
 * crosses let through the product of `1 - opacity`. The
 * order does not matter, and particles behind the point or the camera take
 * nothing.
 *
 * @reference [Porter and Duff (1984), "Compositing Digital Images"](https://doi.org/10.1145/800031.808606):
 *   multiplicative transmittance `1 - alpha` of over-composited layers
 * @reference [Akenine-Möller, Haines and Hoffman, "Real-Time Rendering"](https://www.realtimerendering.com/):
 *   billboarded particle discs intersected along the camera sight ray
 * @param profile Cover of a particle from its centre to its rim.
 * @param turn How the particles in the air are turned; absent, to the camera.
 * @returns A reader of world points in metres.
 */
export function prepareParticleTransmittance(
  camera: IAutoMovieResolvedCamera,
  particles: readonly IAutoMovieEffectParticle[],
  profile: readonly IAutoMovieEffectRecipe.IParticleCover[] = PARTICLE_PROFILE,
  turn?: IAutoMovieEffectRecipe.IParticle["turn"],
): (point: IAutoMovieVector3) => number {
  const state: IPreparedParticleTransmittance =
    prepareParticleTransmittanceState(camera, particles, profile, turn);
  return (point: IAutoMovieVector3): number =>
    evaluateParticleTransmittance(state, point);
}

/**
 * Prepare reusable disc geometry and conservative world-axis half-block masks
 * for one camera pose, discarding them with the returned state.
 */
export function prepareParticleTransmittanceState(
  camera: IAutoMovieResolvedCamera,
  particles: readonly IAutoMovieEffectParticle[],
  profile: readonly IAutoMovieEffectRecipe.IParticleCover[] = PARTICLE_PROFILE,
  turn?: IAutoMovieEffectRecipe.IParticle["turn"],
): IPreparedParticleTransmittance {
  const place: ReturnType<typeof prepareParticlePlacement> =
    prepareParticlePlacement(camera, turn);
  let maxProfileRadius: number = 0;
  for (const step of profile) {
    if (step.radius > maxProfileRadius) maxProfileRadius = step.radius;
  }
  const maxProfileRadiusSq: number = maxProfileRadius * maxProfileRadius;
  // Widen squared rejection bounds for binary64 rounding so points on or
  // within rounding uncertainty of the rim always evaluate the exact root.
  const safeMaxProfileRadiusSq: number =
    maxProfileRadiusSq * (1 + 8 * Number.EPSILON) + Number.MIN_VALUE;

  const discs: IPreparedParticleDisc[] = [];

  if (profile.length > 0) {
    let matrix: number[] | undefined;
    for (const particle of particles) {
      if (particle.opacity === 0) continue;
      if (matrix === undefined) matrix = [];
      place(particle, matrix);
      const ax: number = matrix[0]!;
      const ay: number = matrix[1]!;
      const az: number = matrix[2]!;
      const bx: number = matrix[4]!;
      const by: number = matrix[5]!;
      const bz: number = matrix[6]!;
      const nx: number = matrix[8]!;
      const ny: number = matrix[9]!;
      const nz: number = matrix[10]!;
      const aSq: number = ax * ax + ay * ay + az * az;
      const bSq: number = bx * bx + by * by + bz * bz;
      const nSq: number = nx * nx + ny * ny + nz * nz;
      const across: IAutoMovieVector3 = { x: ax / aSq, y: ay / aSq, z: az / aSq };
      const along: IAutoMovieVector3 = { x: bx / bSq, y: by / bSq, z: bz / bSq };
      const normal: IAutoMovieVector3 = { x: nx / nSq, y: ny / nSq, z: nz / nSq };
      const center: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        particle.position,
        camera.position,
      );
      // By Cauchy-Schwarz, |u*a + v*b|^2 <= (u^2 + v^2) * (|a|^2 + |b|^2);
      // widen for binary64 rounding so uncertain rims fall through to exact root.
      const boundRadiusSq: number =
        (aSq + bSq) * safeMaxProfileRadiusSq * (1 + 16 * Number.EPSILON) +
        Number.MIN_VALUE;
      discs.push({
        across,
        along,
        normal,
        center,
        opacity: particle.opacity,
        height: AutoMovieGeometryVector3.dot(normal, center),
        boundRadiusSq,
      });
    }
  }
  const mid: number = discs.length >= 2 ? discs.length >>> 1 : discs.length;
  const mask0: number =
    discs.length >= 2 ? classifySeparatingMask(discs, 0, mid) : 0;
  const mask1: number =
    discs.length >= 2 ? classifySeparatingMask(discs, mid, discs.length) : 0;
  return {
    cameraPosition: camera.position,
    profile,
    safeMaxProfileRadiusSq,
    discs,
    mid,
    mask0,
    mask1,
  };
}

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

/**
 * Classify which signed world-axis half-spaces strictly contain every disc
 * sphere in `[from, to)` relative to the eye:
 * bits 0..5 = `+x, -x, +y, -y, +z, -z`.
 *
 * When a bit stays set, every disc in the block has finite center and widened
 * `boundRadiusSq` with `c * c > boundRadiusSq` on that side; for any finite
 * sight pointing to the opposite side and any `reach > 0`, monotonic binary64
 * rounding keeps the squared residual strictly above `boundRadiusSq`.
 */
function classifySeparatingMask(
  discs: readonly IPreparedParticleDisc[],
  from: number,
  to: number,
): number {
  let mask: number = 63;
  for (let i: number = from; i < to; ++i) {
    const { center, boundRadiusSq } = discs[i]!;
    const cx: number = center.x;
    const cy: number = center.y;
    const cz: number = center.z;
    if (
      cx - cx !== 0 ||
      cy - cy !== 0 ||
      cz - cz !== 0 ||
      boundRadiusSq - boundRadiusSq !== 0
    )
      return 0;
    if ((mask & 1) !== 0 && !(cx > 0 && cx * cx > boundRadiusSq)) mask &= ~1;
    if ((mask & 2) !== 0 && !(cx < 0 && cx * cx > boundRadiusSq)) mask &= ~2;
    if ((mask & 4) !== 0 && !(cy > 0 && cy * cy > boundRadiusSq)) mask &= ~4;
    if ((mask & 8) !== 0 && !(cy < 0 && cy * cy > boundRadiusSq)) mask &= ~8;
    if ((mask & 16) !== 0 && !(cz > 0 && cz * cz > boundRadiusSq)) mask &= ~16;
    if ((mask & 32) !== 0 && !(cz < 0 && cz * cz > boundRadiusSq)) mask &= ~32;
    if (mask === 0) return 0;
  }
  return mask;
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
