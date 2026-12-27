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
  const discs = particles.map((particle) => {
    const matrix: number[] = [];
    place(particle, matrix);
    const across: IAutoMovieVector3 = share(matrix, 0);
    const along: IAutoMovieVector3 = share(matrix, 4);
    const normal: IAutoMovieVector3 = share(matrix, 8);
    const center: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      particle.position,
      camera.position,
    );
    return {
      across,
      along,
      normal,
      center,
      opacity: particle.opacity,
      height: AutoMovieGeometryVector3.dot(normal, center),
    };
  });
  return (point) => {
    const sight: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      point,
      camera.position,
    );
    let passed: number = 1;
    for (const { across, along, normal, center, opacity, height } of discs) {
      const slope: number = AutoMovieGeometryVector3.dot(normal, sight);
      if (slope === 0) continue;
      const reach: number = height / slope;
      if (reach <= 0 || reach >= 1) continue;
      const met: IAutoMovieVector3 = {
        x: sight.x * reach - center.x,
        y: sight.y * reach - center.y,
        z: sight.z * reach - center.z,
      };
      const u: number = AutoMovieGeometryVector3.dot(met, across);
      const v: number = AutoMovieGeometryVector3.dot(met, along);
      passed *=
        1 - opacity * measureParticleCover(profile, Math.sqrt(u * u + v * v));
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
