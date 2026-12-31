import type { IAutoMovieVector3 } from "@automovie/interface";

/** A straight way beside a part of a movement, in the frame of a solid. */
export interface IFlightChord {
  /** Centre of mass at the begin of the part. */
  readonly from: IAutoMovieVector3;

  /** Centre of mass at its end. */
  readonly to: IAutoMovieVector3;

  /** Metres that the centre is away from the straight way at most, rounded up. Infinity where nothing bounds it. */
  readonly off: number;
}
