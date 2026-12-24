import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The sampled slot state a written matrix encodes, and its culling reach. */
export interface ISlotExceptionPlacement {
  /** Authored offset x the matrix encodes. */
  x: number;

  /** Authored offset y the matrix encodes. */
  y: number;

  /** Authored offset z the matrix encodes. */
  z: number;

  /** Authored facing offset the matrix encodes, in degrees. */
  facingOffsetDeg: number;

  /** Authored tilt the matrix encodes. */
  tilt: IAutoMovieQuaternion | undefined;

  /** Whether the matrix is written at unit or zero scale. */
  present: boolean;

  /** Distance from the chunk center, or zero when absent. */
  radius: number;
}
