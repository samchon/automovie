import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * One instant of a carry: the posture with every goal but the acting hand's
 * rotation, and that rotation at a yaw.
 */
export interface IHandoverUprightFrame {
  /**
   * The posture at the instant, every goal but the acting hand's.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The acting hand's goal without its rotation.
   */
  goal: Omit<IAutoMovieHumanLimbGoal, "rotation">;

  /**
   * The acting hand's world rotation at a turn about the world's up.
   */
  rotation: (yaw: number) => IAutoMovieQuaternion;
}
