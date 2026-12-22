import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBallisticProjectileKinematics } from "./IBallisticProjectileKinematics";

const addScaled = AutoMovieGeometryVector3.addScaled;

/**
 * Independent reads of a drag-free projectile's centre and velocity.
 *
 * The centre moves at the mean velocity, so a return to the launch height
 * cancels exactly whatever the origin. Follows Drake a09e1934,
 * multibody/benchmarks/free_body/free_body.cc:115-128 and
 * test/multibody_plant_free_body_test.cc:92-117.
 */
export function prepareBallisticProjectileKinematics(
  projectile: Pick<IAutoMovieProjectile, "origin" | "velocity" | "gravity">,
): IBallisticProjectileKinematics {
  function position(seconds: number): IAutoMovieVector3 {
    return addScaled(
      projectile.origin,
      addScaled(projectile.velocity, projectile.gravity, 0.5 * seconds),
      seconds,
    );
  }
  function velocity(seconds: number): IAutoMovieVector3 {
    return addScaled(projectile.velocity, projectile.gravity, seconds);
  }
  return {
    position,
    velocity,
    state: (seconds: number): IAutoMovieProjectileState => ({
      position: position(seconds),
      velocity: velocity(seconds),
    }),
  };
}
