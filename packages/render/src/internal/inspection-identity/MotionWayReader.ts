import type {
  AutoMoviePhysicsSurfaceCrossing,
  AutoMoviePhysicsSurfaceGap,
} from "@automovie/physics";

/** Gives the way of a surface between two of its places, the same one to every pair that asks. */
export type MotionWayReader = (
  from: AutoMoviePhysicsSurfaceCrossing.ISurface,
  to: AutoMoviePhysicsSurfaceCrossing.ISurface,
) => AutoMoviePhysicsSurfaceGap.IWay;
