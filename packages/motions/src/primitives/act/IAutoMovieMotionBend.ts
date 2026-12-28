import type {
  AutoMovieStagingRank,
  IAutoMovieCoordinateReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

/** A wanted value of one coordinate. */
export interface IAutoMovieMotionBend {
  /** The coordinate. */
  readonly coordinate: IAutoMovieCoordinateReference;

  /** Its value, degrees or metres. */
  readonly value: IAutoMovieStagingNumber;

  /**
   * How far it may lie from that value, degrees or metres. Absent, the tolerance of the
   * staging.
   *
   * @exclusiveMinimum 0
   */
  readonly spread?: IAutoMovieStagingNumber;

  /** Its rank among the wishes. Absent, that of a goal. */
  readonly rank?: AutoMovieStagingRank;
}
