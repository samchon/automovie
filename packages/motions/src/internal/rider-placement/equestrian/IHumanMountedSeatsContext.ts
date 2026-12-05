import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What a seat is solved from.
 */
export interface IHumanMountedSeatsContext {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The entered seated posture, in the carrier frame.
   */
  entry: IAutoMovieMotionHumanPosture;

  /**
   * A carrier contact's point in the carrier frame, metres.
   */
  point(id: string): IAutoMovieVector3;

  /**
   * A carrier contact's declaration.
   */
  contact(id: string): IAutoMovieAffordance;

  /**
   * How far the carrier contact rises or falls along its own up from its
   * stride-averaged path, metres: what a leg out of the saddle must absorb; 0
   * without a stride.
   */
  slack: number;

  /**
   * How far a segment given in the carrier frame lies from the carrier's
   * colliders, metres, negative inside.
   */
  clear(a: IAutoMovieVector3, b: IAutoMovieVector3): number;
}
