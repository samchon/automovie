import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieEffectParticle,
  IAutoMovieEffectRecipe,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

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

  const discs: {
    readonly across: IAutoMovieVector3;
    readonly along: IAutoMovieVector3;
    readonly normal: IAutoMovieVector3;
    readonly center: IAutoMovieVector3;
    readonly opacity: number;
    readonly height: number;
    readonly boundRadiusSq: number;
  }[] = [];

  if (profile.length > 0) {
    for (const particle of particles) {
      if (particle.opacity === 0) continue;
      const matrix: number[] = [];
      place(particle, matrix);
      const ax: number = matrix[0]!;
      const ay: number = matrix[1]!;
      const az: number = matrix[2]!;
      const bx: number = matrix[4]!;
      const by: number = matrix[5]!;
      const bz: number = matrix[6]!;
      const aSq: number = ax * ax + ay * ay + az * az;
      const bSq: number = bx * bx + by * by + bz * bz;
      const across: IAutoMovieVector3 = { x: ax / aSq, y: ay / aSq, z: az / aSq };
      const along: IAutoMovieVector3 = { x: bx / bSq, y: by / bSq, z: bz / bSq };
      const normal: IAutoMovieVector3 = share(matrix, 8);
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
  return (point) => {
    if (discs.length === 0) return 1;
    const sightX: number = point.x - camera.position.x;
    const sightY: number = point.y - camera.position.y;
    const sightZ: number = point.z - camera.position.z;
    let passed: number = 1;
    for (let i: number = 0; i < discs.length; ++i) {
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
      passed *= 1 - opacity * cover;
      if (passed === 0) return 0;
    }
    return passed;
  };
}

/** A column over its squared length: its dot product reads the share along it. */
function share(matrix: readonly number[], offset: number): IAutoMovieVector3 {
  const [x, y, z] = matrix.slice(
    offset,
    offset + 3,
  ) as [number, number, number];
  const squared: number = x * x + y * y + z * z;
  return { x: x / squared, y: y / squared, z: z / squared };
}
