import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The sitting law's unchanged entry, target and descent geometry.
 */
export interface IProps {
  /**
   * The body whose socket and planted legs are read.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * Initial heading, degrees about world +Y.
   */
  yaw: number;

  /**
   * The sitting law's admitted heading change, degrees.
   */
  turn: number;

  /**
   * Seconds the descent takes, when the back has settled.
   */
  descent: number;

  /**
   * Time when the seat starts bearing, seconds; the back settles from it to
   * `descent`.
   */
  contact: number;

  /**
   * Seconds over which the socket travels back and the heading turns.
   */
  across: number;

  /**
   * Time when the socket starts down, seconds; it reaches the seat at
   * `contact`.
   */
  down: number;

  /**
   * Time when the trunk reaches its peak flexion, seconds.
   */
  flexed: number;

  /**
   * Peak trunk inclination, degrees.
   */
  peak: number;

  /**
   * Initial seat-socket point, world metres.
   */
  start: IAutoMovieVector3;

  /**
   * Direct standing angles before the final-back additions.
   */
  joints: IAutoMovieMotionHumanPosture["joints"];

  /**
   * Both original planted ankle points used by the pelvis limit, world metres.
   */
  feet: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * Actual current leg goals, including the sitting law's crossed-foot trajectory.
   */
  legs(
    root: IAutoMovieVector3,
    yaw: number,
    t: number,
  ): IAutoMovieMotionHumanPosture["limbs"];
}
