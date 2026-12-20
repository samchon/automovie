import type { IAutoMovieSoftSkin } from "@automovie/interface";

import type { ISoftBodyPreparedSkin } from "./ISoftBodyPreparedSkin";
import type { ISoftBodyPreparedSkinParticle } from "./ISoftBodyPreparedSkinParticle";
import type { ISoftBodySkinOpenParticle } from "./ISoftBodySkinOpenParticle";
import type { ISoftBodySkinParticleOpener } from "./ISoftBodySkinParticleOpener";
import type { ISoftBodySkinPlacedBackStop } from "./ISoftBodySkinPlacedBackStop";
import type { ISoftBodySkinProjection } from "./ISoftBodySkinProjection";
import { prepareProjectSoftBodySkinParticle } from "./prepareProjectSoftBodySkinParticle";

/**
 * Prepare the projection of every skinned particle against its skin, in place,
 * in skin order: within `maxDistance` of its skinned position, then out of its
 * back-stop sphere, or onto the skinned position when `maxDistance` is zero
 * (`prepareProjectSoftBodySkinParticle`).
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties.cpp`,
 * `ApplySkinConstraints`. The back stop's centre is the skinned position moved
 * `distance + radius` against the normal; a particle inside the sphere is moved
 * radially onto it, or along the normal when it sits at the centre. A back stop
 * not nearer than `maxDistance` is disabled, as in Jolt, since the distance
 * limit already keeps the particle in front of it. Three deliberate
 * departures. Jolt pushes out of the back stop before it clamps the distance,
 * and the clamp's chord toward the skinned position, which lies on the
 * sphere's surface when `distance` is zero, re-enters the sphere by up to its
 * sagitta; clamping first leaves no penetration. Jolt interpolates the
 * skinned position from the previous to the current pose across its
 * iterations because each of them is a substep, while every sweep here solves
 * the same step's end, so each uses that step's skinned position. A zero
 * normal (no skinned triangle, or one that collapsed) leaves the back stop
 * out, where Jolt would centre the sphere on the skinned position itself. A
 * held particle keeps its anchor's target.
 * @returns An independent integration's per-particle and whole-skin projections.
 */
export function prepareProjectSoftBodySkin(
  skin: IAutoMovieSoftSkin,
): ISoftBodyPreparedSkin {
  const normalSlots: number[] = [];
  const prepareParticles: ISoftBodySkinParticleOpener[] = skin.particles.map(
    (
      entry: IAutoMovieSoftSkin.IParticle,
      index: number,
    ): ISoftBodySkinParticleOpener => {
    const { backStop, open }: ISoftBodyPreparedSkinParticle =
      prepareProjectSoftBodySkinParticle(entry, index);
    if (backStop) normalSlots.push(index);
    return { particle: entry.particle, open };
  });
  return { normalSlots, open };

  function open(): ISoftBodySkinProjection {
    const particles: ISoftBodySkinOpenParticle[] = prepareParticles.map(
      (
        { particle, open }: ISoftBodySkinParticleOpener,
      ): ISoftBodySkinOpenParticle => ({
        particle,
        ...open(),
      }),
    );
    const backStops: ISoftBodySkinPlacedBackStop[] = particles.flatMap(
      (
        { particle, placeBackStop }: ISoftBodySkinOpenParticle,
      ): ISoftBodySkinPlacedBackStop[] =>
        placeBackStop === undefined ? [] : [{ particle, placeBackStop }],
    );
    return {
      particles,
      placeBackStops: (
        inverseMass: Float64Array<ArrayBufferLike>,
        target: Float64Array<ArrayBufferLike>,
        normal: Float64Array<ArrayBufferLike>,
      ): void => {
        for (const { particle, placeBackStop } of backStops)
          if (inverseMass[particle] !== 0) placeBackStop(target, normal);
      },
      project: (
        predicted: Float64Array<ArrayBufferLike>,
        inverseMass: Float64Array<ArrayBufferLike>,
        target: Float64Array<ArrayBufferLike>,
      ): void => {
        for (const { particle, project } of particles)
          if (inverseMass[particle] !== 0) project(predicted, target);
      },
    };
  }
}
