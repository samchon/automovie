import type { IAutoMovieVector3 } from "@automovie/interface";

/** What a reading knows of a signed distance, in a record that is used again. */
export interface IClearanceReadout {
  /** The distance is at least this, metres. */
  near: number;
  /** And at most this. Both points and the direction belong to it. */
  far: number;
  /** Metres by which rounding may leave the true distance below `near`, zero for a directed bound. */
  under: number;
  /** The same above `far`. */
  over: number;
  /** Signed separation of the selected witnesses before rounding their world positions. */
  distance: number;
  /** World unit direction from A to B. Moving B along it adds to the distance. */
  readonly normal: IAutoMovieVector3;
  readonly pointA: IAutoMovieVector3;
  readonly pointB: IAutoMovieVector3;
  /** Whether a surface-distance bracket or refinement cap ended with `near < far`. */
  exhausted?: boolean;
}
