import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What a cut's contact is placed by.
 */
export interface IHumanSwordLandingProps {
  /**
   * The held blade.
   */
  tool: IAutoMovieMotionHumanStrikingHeld.ITool;

  /**
   * How far behind the working point the landing part lies, metres.
   */
  back: number;

  /**
   * Where the landing part goes, world metres.
   */
  target: IAutoMovieVector3;

  /**
   * Where the blade's line comes from toward the target, world metres.
   */
  reach: IAutoMovieVector3;

  /**
   * The unit direction the edge travels.
   */
  travel: IAutoMovieVector3;

  /**
   * How far the blade's line may lean further from the line to the target,
   * degrees: a held thing leaves the hand at its own angle, so at its reach
   * the hand may stand off that line.
   */
  cone: number;

  /**
   * The body as it stands at the decisive instant.
   */
  posture: IAutoMovieMotionHumanPosture;
}
