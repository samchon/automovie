import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The racket face at contact and the grip-preserving goal on a wrist path.
 */
export interface IRacketWrist {
  /**
   * World displacement from the wrist to the face at the contact orientation.
   */
  readonly faceOffset: IAutoMovieVector3;
  /**
   * Fit the strike approach and carry the entry wrist with the moving chest
   * during recovery.
   */
  readonly goal: (
    posture: IAutoMovieMotionHumanPosture,
    wrist: IAutoMovieVector3,
    alignment: number,
    recovery: number,
  ) => IAutoMovieHumanLimbGoal;
}
