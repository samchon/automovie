import type {
  AutoMoviePhysicsSurfaceCrossing,
  AutoMoviePhysicsSurfaceGap,
} from "@automovie/physics";

/**
 * Gives the way of a surface between two of its places, the same one to every pair that asks.
 *
 * With an infinite straying the way is one even turn. A proof from it is about that motion
 * alone, so it says where to look and clears nothing.
 */
export type MotionWayReader = (
  from: AutoMoviePhysicsSurfaceCrossing.ISurface,
  to: AutoMoviePhysicsSurfaceCrossing.ISurface,
  straying: number,
) => AutoMoviePhysicsSurfaceGap.IWay;
