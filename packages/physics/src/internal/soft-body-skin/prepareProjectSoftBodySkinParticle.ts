import type { IAutoMovieSoftSkin } from "@automovie/interface";

import type { ISoftBodyPreparedSkinParticle } from "./ISoftBodyPreparedSkinParticle";
import type { ISoftBodySkinBackStop } from "./ISoftBodySkinBackStop";
import type { ISoftBodySkinParticleProjection } from "./ISoftBodySkinParticleProjection";

/**
 * Prepare one free skinned particle's projection against its skin, in place: within
 * `maxDistance` of its skinned position, then out of its back-stop sphere, or
 * onto the skinned position when `maxDistance` is zero. `index` is the
 * particle's place in the skin, which indexes `target` and `normal`.
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties.cpp`,
 * `ApplySkinConstraints`; `prepareProjectSoftBodySkin` gives the departures. The
 * back stop runs last, so the particle always leaves outside its sphere. Its
 * posed centre is placed once for the integration's current step.
 */
export function prepareProjectSoftBodySkinParticle(
  entry: IAutoMovieSoftSkin.IParticle,
  index: number,
): ISoftBodyPreparedSkinParticle {
  const x: number = entry.particle * 3;
  const y: number = x + 1;
  const z: number = x + 2;
  const sxAt: number = index * 3;
  const syAt: number = sxAt + 1;
  const szAt: number = sxAt + 2;
  if (entry.maxDistance === 0)
    return {
      backStop: false,
      open: (): ISoftBodySkinParticleProjection => ({
        project: (
          predicted: Float64Array<ArrayBufferLike>,
          target: Float64Array<ArrayBufferLike>,
        ): void => {
          predicted[x] = target[sxAt];
          predicted[y] = target[syAt];
          predicted[z] = target[szAt];
        },
      }),
    };
  // An unbounded `maxDistance` squares to infinity, which no offset exceeds,
  // so only the back stop acts.
  const limit: number = entry.maxDistance * entry.maxDistance;
  const declared: IAutoMovieSoftSkin.IBackStop | null = entry.backStop ?? null;
  const backStop: ISoftBodySkinBackStop | null =
    declared === null || declared.distance >= entry.maxDistance
      ? null
      : {
          radius: declared.radius,
          reach: declared.distance + declared.radius,
          squared: declared.radius * declared.radius,
        };
  function clamp(
    predicted: Float64Array<ArrayBufferLike>,
    target: Float64Array<ArrayBufferLike>,
  ): void {
    const sx: number = target[sxAt];
    const sy: number = target[syAt];
    const sz: number = target[szAt];
    const ox: number = predicted[x] - sx;
    const oy: number = predicted[y] - sy;
    const oz: number = predicted[z] - sz;
    const offset: number = ox * ox + oy * oy + oz * oz;
    if (offset > limit) {
      const scale: number = Math.sqrt(limit / offset);
      predicted[x] = sx + ox * scale;
      predicted[y] = sy + oy * scale;
      predicted[z] = sz + oz * scale;
    }
  }

  if (backStop === null)
    return {
      backStop: false,
      open: (): ISoftBodySkinParticleProjection => ({ project: clamp }),
    };
  const { reach, radius, squared: radiusSquared }: ISoftBodySkinBackStop =
    backStop;
  return { backStop: true, open: openBackStop };

  function openBackStop(): ISoftBodySkinParticleProjection {
    let active: boolean = false;
    let nx: number = 0;
    let ny: number = 0;
    let nz: number = 0;
    let cx: number = 0;
    let cy: number = 0;
    let cz: number = 0;
    return {
      placeBackStop: (
        target: Float64Array<ArrayBufferLike>,
        normal: Float64Array<ArrayBufferLike>,
      ): void => {
        nx = normal[sxAt];
        ny = normal[syAt];
        nz = normal[szAt];
        active = nx !== 0 || ny !== 0 || nz !== 0;
        if (!active) return;
        cx = target[sxAt] - nx * reach;
        cy = target[syAt] - ny * reach;
        cz = target[szAt] - nz * reach;
      },
      project: (
        predicted: Float64Array<ArrayBufferLike>,
        target: Float64Array<ArrayBufferLike>,
      ): void => {
        clamp(predicted, target);
        if (!active) return;
        const dx: number = predicted[x] - cx;
        const dy: number = predicted[y] - cy;
        const dz: number = predicted[z] - cz;
        const squared: number = dx * dx + dy * dy + dz * dz;
        if (squared >= radiusSquared) return;
        const length: number = Math.sqrt(squared);
        const scale: number = length > 0 ? radius / length : 0;
        predicted[x] = cx + (length > 0 ? dx * scale : nx * radius);
        predicted[y] = cy + (length > 0 ? dy * scale : ny * radius);
        predicted[z] = cz + (length > 0 ? dz * scale : nz * radius);
      },
    };
  }
}
