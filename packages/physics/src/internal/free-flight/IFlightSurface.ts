import type { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";

/** A solid of triangles over which the nearest place is followed along a way. */
export interface IFlightSurface {
  /** Its triangles in the frame of the solid. */
  readonly body: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody;

  /** Buffers for it alone. */
  readonly work: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapWorkspace;

  /** Whether it is a ground, which states metres of the world and does not move with the solid. */
  readonly isGround: boolean;
}
