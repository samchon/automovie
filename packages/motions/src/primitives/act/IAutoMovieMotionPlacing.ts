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

  /**
   * Coordinates in metres or shares of a length. `along` shifts the origin in
   * the axes of `in`. An absent coordinate stays open even with that shift.
   */
  readonly place?: IAutoMovieFrameOffset.IShift;

  /** Its turn about `+Y` of `in`, degrees. Absent, open. */
  readonly facing?: IAutoMovieStagingNumber;

  /** Its turn about `+X` of `in`, degrees: how far an upright frame leans to `+Z`. Absent, open. */
  readonly leans?: IAutoMovieStagingNumber;

  /** Its turn about `+Z` of `in`, degrees: how far an upright frame tips to `-X`. Absent, open. */
  readonly tips?: IAutoMovieStagingNumber;

  /** How far it may lie from all of them. */
  readonly spread: IAutoMovieMotionPlacing.ISpread;
}
export namespace IAutoMovieMotionPlacing {
  /** Distance and angle that count as met. */
  export interface ISpread {
    /**
     * Metres, or a share of a length of the body.
     *
     * @exclusiveMinimum 0
     */
    readonly distance: IAutoMovieStagingNumber;

    /**
     * Degrees.
     *
     * @exclusiveMinimum 0
     */
    readonly angle: IAutoMovieStagingNumber;
  }
}
