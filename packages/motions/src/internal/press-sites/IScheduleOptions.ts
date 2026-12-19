import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieResult,
} from "@automovie/interface";

/** How a press schedule resolves its instants on the surrounding clock. */
export interface IScheduleOptions {
  /** Resolve an authored instant to seconds relative to the row's origin. */
  resolveInstant(
    value: IAutoMovieMotionHumanPartPressSites.ITime<string>,
    axis: string,
  ): IAutoMovieResult<number, IAutoMovieMotionError, null>;
  /** Film second at which a paced row measures its first target. */
  frameTime: number;
}
