import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * The original posture and the exact carrier frame that placed it.
 */
export interface IWorkingSeatRidePlanWritten {
  /**
   * The current original authoring.
   */
  posture: IAutoMovieMotionHumanPosture;
  /**
   * The carrier read used to produce that authoring.
   */
  frame: IAutoMovieRigidTransform;
}
