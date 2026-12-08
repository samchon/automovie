import type {
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Bound as HumanPropSweepCollidersBound } from "./Bound";

/**
 * A collider read only where a cheap lower bound on its distance allows a
 * contact: farther than the projectile's radius by the bound, the bound
 * stands for the distance, as the person's root reject does.
 */
export function culled(
  collider: IAutoMovieProjectileFirstContact.ICollider,
  bound: HumanPropSweepCollidersBound,
  radius: number,
): IAutoMovieProjectileFirstContact.ICollider {
  return {
    ...collider,
    distance: (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      t: number,
    ): number => {
      const far: number = bound(a, b, t);
      return far > radius
        ? far
        : collider.distance === undefined
          ? collider.nearest(a, b, t).distance
          : collider.distance(a, b, t);
    },
    nearest: (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      t: number,
    ): IAutoMovieProjectileFirstContact.INearest => {
      const far: number = bound(a, b, t);
      return far > radius
        ? { distance: far, point: a, normal: { x: 0, y: 1, z: 0 } }
        : collider.nearest(a, b, t);
    },
  };
}
