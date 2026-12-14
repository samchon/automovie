import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionSiege } from "../../siege/AutoMovieMotionSiege";

/**
 * Derive outward dispersion velocities in world metres per second for each
 * fractured wall shard from the incoming projectile impact cue.
 *
 * Combines the incoming horizontal momentum direction with radial outward
 * separation from the impact point to each shard's world site position.
 *
 * @param frame Wall world placement captured at fracture.
 * @param sites Fracture partition sites in wall model metres.
 * @param impact Projectile impact cue (time, world position and incoming velocity).
 * @param scatterSpeed Outward dispersion speed scale in metres per second.
 * @returns One world velocity vector per site in site order.
 */
export function computeWallShardVelocities(
  frame: IAutoMovieRigidTransform,
  sites: readonly IAutoMovieVector3[],
  impact: AutoMovieMotionSiege.IImpactCue,
  scatterSpeed: number,
): IAutoMovieVector3[] {
  const horizImpact: IAutoMovieVector3 = {
    x: impact.velocity.x,
    y: 0,
    z: impact.velocity.z,
  };
  const impactHorizMag: number = Math.hypot(horizImpact.x, horizImpact.z);
  const forward: IAutoMovieVector3 =
    impactHorizMag > 1e-6
      ? {
          x: horizImpact.x / impactHorizMag,
          y: 0,
          z: horizImpact.z / impactHorizMag,
        }
      : { x: 0, y: 0, z: -1 };

  return sites.map((localSite: IAutoMovieVector3): IAutoMovieVector3 => {
    const worldSite: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, localSite),
    );
    const dx: number = worldSite.x - impact.position.x;
    const dz: number = worldSite.z - impact.position.z;
    const radialMag: number = Math.hypot(dx, dz);
    const rx: number = radialMag > 1e-6 ? dx / radialMag : 0;
    const rz: number = radialMag > 1e-6 ? dz / radialMag : 0;
    return {
      x: (forward.x * 0.7 + rx * 0.6) * scatterSpeed,
      y: 0,
      z: (forward.z * 0.7 + rz * 0.6) * scatterSpeed,
    };
  });
}
