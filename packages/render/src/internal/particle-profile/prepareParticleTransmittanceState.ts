import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieEffectParticle,
  IAutoMovieEffectRecipe,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedParticleDisc } from "./IPreparedParticleDisc";
import type { IPreparedParticleTransmittance } from "./IPreparedParticleTransmittance";
import { PARTICLE_PROFILE } from "./PARTICLE_PROFILE";
import { prepareParticlePlacement } from "./prepareParticlePlacement";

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
