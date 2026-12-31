import type {
  IAutoMovieStagingBase,
  IAutoMovieStagingNumber,
  IAutoMovieStagingValue,
} from "@automovie/interface";

/**
 * Joints of one body on the way to a meeting and at it, from which the body departs as
 * little as it can.
 *
 * Many poses meet one target, and the solve begins at this one. An author who wants to keep
 * a solved pose when the target moves writes it back here. A joint that needs moments of
 * its own stands in a base of its own.
 */
export interface IAutoMovieMotionBase extends Pick<
  IAutoMovieStagingBase,
  "body" | "pace" | "symmetry" | "correction"
> {
  /**
   * The values in order of time. The last one is held until the meeting.
   *
   * @minItems 1
   */
  readonly keys: readonly [IAutoMovieMotionBase.IKey, ...IAutoMovieMotionBase.IKey[]];

  /**
   * How long the joints come from where they were to the first key: seconds from the begin of
   * the act, or the moment at which they are there. 0 only where they stand there already.
   *
   * @minimum 0
   */
  readonly ramp: NonNullable<IAutoMovieStagingBase["ramp"]>;
}
export namespace IAutoMovieMotionBase {
  /** Values at one moment. */
  export interface IKey {
    /**
     * Seconds before the meeting, 0 for the meeting itself.
     *
     * @minimum 0
     */
    readonly before: IAutoMovieStagingNumber;

    /**
     * The joints.
     *
     * @minItems 1
     */
    readonly values: readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]];
  }
}
