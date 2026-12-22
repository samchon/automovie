import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A limit on everything that a set of contacts can give.
 *
 * Every total contact force `R`, newtons, and its moment `M` about the world
 * origin, newton metres, satisfy `dot(force, R) + dot(moment, M) <= bound`. A
 * body of mass `m` with its mass centre at `c` and a constant spin needs
 * `R = m (acceleration - gravity)` and `M = cross(c, R)`, whatever its
 * acceleration. The limit is proven for the round friction cones to the
 * accuracy, and up to the sum of contact forces, that its owner states.
 */
export interface ISupportLimit {
  /** Metres. */
  readonly force: IAutoMovieVector3;

  /** Without a unit. */
  readonly moment: IAutoMovieVector3;

  /** Newton metres, zero unless a contact has a finite pull. */
  readonly bound: number;
}
