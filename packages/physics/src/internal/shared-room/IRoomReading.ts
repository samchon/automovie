import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { IRoomPlace } from "./IRoomPlace";

/** What is measured at a place in both bodies. */
export interface IRoomReading extends IRoomPlace {
  /** The nearest place of the nearer surface. */
  readonly near: AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint;

  /** Metres to each surface at the most. */
  readonly reaches: readonly number[];

  /** Whether its labels are asked. */
  readonly counts: boolean;

  /** Whether it lies deeper than is admitted there, after all errors. */
  readonly beyond: boolean;
}
