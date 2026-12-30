import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieStagingMeeting,
  IAutoMovieStagingMeetingLaw,
  IAutoMovieStagingNumber,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieMotionStance } from "./IAutoMovieMotionStance";
import type { IAutoMovieMotionWindup } from "./IAutoMovieMotionWindup";

/** An end that meets something with speed. What happens there is the author's choice. Its joints stand in `windup`. */
export interface IAutoMovieMotionImpact extends Omit<
  IAutoMovieMotionStance,
  "joints"
> {
  /** What meets. */
  readonly end: IAutoMovieFrameReference;

  /**
   * What is met: a frame of the thing, its `base` frame where an evasion shall not lead the
   * blow, or a place beside it for a planned miss.
   */
  readonly target: IAutoMovieFrameReference;

  /** Attitude of the end to the target. Absent, open. */
  readonly hold?: IAutoMovieDirections;

  /**
   * Speed of the end against the target. `null`, the windup and further statements decide it,
   * and an end that comes from a turning place to its target rests there. How the struck thing
   * leaves changes nothing about it.
   */
  readonly speed: IAutoMovieMotionImpact.ISpeed | null;

  /** Turning point and movement through the contact. */
  readonly windup: IAutoMovieMotionWindup;

  /**
   * Which solids may meet: the whole striking limb with what it holds, and the whole other
   * body, so that whatever comes in between stops the blow.
   */
  readonly between: Pick<IAutoMovieStagingMeeting, "a" | "b">;

  /** What they do to each other. `solid` alone lets masses and materials decide. */
  readonly law: IAutoMovieStagingMeetingLaw;
}
export namespace IAutoMovieMotionImpact {
  /** A speed along one line. */
  export interface ISpeed {
    /** Direction of the movement in the axes of the target. Its length does not matter, but it is not 0. */
    readonly along: IAutoMovieVector3;

    /** Negate this component of the direction, for a blow stated for the other side of a body. Absent, none. */
    readonly reflect?: "x" | "y" | "z";

    /** Metres per second along it. */
    readonly value: IAutoMovieStagingNumber;

    /**
     * Greatest error, metres per second.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance: IAutoMovieStagingNumber;
  }
}
