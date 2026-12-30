import type {
  IAutoMovieCoordinateReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

/** The one movement with which a joint goes through a contact. */
export interface IAutoMovieMotionJointWay {
  /** The coordinate. */
  readonly coordinate: IAutoMovieCoordinateReference;

  /**
   * Seconds before the contact at which it begins, at most those from the begin of the
   * act to the contact.
   *
   * @exclusiveMinimum 0
   */
  readonly begins: IAutoMovieStagingNumber;

  /** Where it turns, degrees or metres. */
  readonly turn: IAutoMovieStagingNumber;

  /** Where it is at the contact, degrees or metres. */
  readonly at: IAutoMovieStagingNumber;

  /** Share of its movement that is done at the contact, 1 for a joint that comes to rest there. */
  readonly share: IAutoMovieStagingNumber;

  /**
   * Share of its movement at which it is fastest, from one third to two thirds. Absent, half
   * way.
   */
  readonly peak?: IAutoMovieStagingNumber;
}
