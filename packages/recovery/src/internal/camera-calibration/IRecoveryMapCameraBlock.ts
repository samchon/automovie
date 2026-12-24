import type { AutoMovieRecoveryMapCameraFreedom } from "@automovie/interface";

/** Place of one camera among the unknowns of a map. */
export interface IRecoveryMapCameraBlock {
  /** What of the camera is unknown. */
  readonly freedom: AutoMovieRecoveryMapCameraFreedom;

  /** Column of its first unknown. */
  readonly offset: number;

  /** Number of its unknowns. */
  readonly size: number;
}
