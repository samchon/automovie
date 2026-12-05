import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanStrikingRoll,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What a ready pose is placed by.
 */
export interface IHumanFirearmReadyProps {
  /**
   * The held weapon.
   */
  tool: IAutoMovieMotionHumanStrikingHeld.ITool;

  /**
   * The arm's length, metres.
   */
  arm: number;

  /**
   * The chest joint, world metres.
   */
  chest: IAutoMovieVector3;

  /**
   * The holding arm's shoulder joint, world metres.
   */
  shoulder: IAutoMovieVector3;

  /**
   * The level unit direction toward the target.
   */
  line: IAutoMovieVector3;

  /**
   * Whether the carriage is the low ready; the high ready when false.
   */
  low: boolean;

  /**
   * The body as it stands at the decisive instant.
   */
  posture: IAutoMovieMotionHumanStrikingRoll.IChoice["posture"];
}
