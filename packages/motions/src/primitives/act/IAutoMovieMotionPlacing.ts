import type {
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

/** Where a frame of a body is while the act meets its target. It gives way to that. */
export interface IAutoMovieMotionPlacing {
  /** The frame. */
  readonly frame: IAutoMovieFrameReference;

  /** The frame it is stated in, such as the middle between the footholds. */
  readonly in: IAutoMovieFrameReference;

  /** Its place, metres or shares of a length. An absent axis is open, and so is an absent place. */
  readonly place?: IAutoMovieFrameOffset.IShift;

  /** Its turn about `+Y` of `in`, degrees. Absent, open. */
  readonly facing?: IAutoMovieStagingNumber;

  /** How far it may lie from both. */
  readonly spread: IAutoMovieMotionPlacing.ISpread;
}
export namespace IAutoMovieMotionPlacing {
  /** Distance and angle that count as met. */
  export interface ISpread {
    /**
     * Metres.
     *
     * @exclusiveMinimum 0
     */
    readonly distance: number;

    /**
     * Degrees.
     *
     * @exclusiveMinimum 0
     */
    readonly angle: number;
  }
}
