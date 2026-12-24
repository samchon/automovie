import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieStagingMeeting,
  IAutoMovieStagingMeetingLaw,
  IAutoMovieStagingNumber,
  IAutoMovieStagingStiffness,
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
   * Speed of the end against the target. `null` where a wish on what is struck states how
   * it leaves; the engine then finds this one.
   */
  readonly speed: IAutoMovieMotionImpact.ISpeed | null;

  /** How firm the end stands. Absent, strength and mass decide. */
  readonly stiffness?: IAutoMovieStagingStiffness;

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
    /** Unit direction of the movement in the axes of the target. */
    readonly along: IAutoMovieVector3;

    /** Metres per second along it. */
    readonly value: IAutoMovieStagingNumber;

    /**
     * Greatest error, metres per second.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance: number;
  }
}
